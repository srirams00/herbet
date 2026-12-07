<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/auth.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('POST');
$customer = rs_require_customer();
rs_require_csrf();

$data = rs_get_request_data();
$eqParam   = rs_clean_str($data['equipmentId'] ?? $data['equipment_id'] ?? '', 40);
$startDate = rs_clean_str($data['startDate'] ?? $data['start_date'] ?? '', 10);
$endDate   = rs_clean_str($data['endDate'] ?? $data['end_date'] ?? '', 10);
$qty       = rs_parse_positive_int($data['quantity'] ?? null);
$purpose   = rs_clean_str($data['purpose'] ?? $data['rental_purpose'] ?? '', 1000);

$errors = [];
if ($eqParam === '') {
    $errors['equipmentId'] = 'Please select an equipment item.';
}
if (!rs_is_valid_date($startDate)) {
    $errors['startDate'] = 'Valid start date is required.';
}
if (!rs_is_valid_date($endDate)) {
    $errors['endDate'] = 'Valid end date is required.';
}
if (!$qty) {
    $errors['quantity'] = 'Quantity must be a positive integer.';
}
if (mb_strlen($purpose, 'UTF-8') < 5) {
    $errors['purpose'] = 'Please describe your rental purpose (at least 5 characters).';
}
if ($errors) {
    rs_json_error('Please fix the booking validation errors.', 422, $errors);
}

$pdo = rs_db();
$pdo->beginTransaction();

try {
    rs_sync_overdue_bookings($pdo);

    // Verify customer is still active inside transaction
    $userStmt = $pdo->prepare('SELECT id, full_name, account_status FROM users WHERE id = :uid FOR UPDATE');
    $userStmt->execute([':uid' => (int) $customer['id']]);
    $userRow = $userStmt->fetch();
    if (!$userRow || $userRow['account_status'] !== 'Active') {
        $pdo->rollBack();
        rs_json_error('Deactivated accounts cannot create new bookings.', 403);
    }

    // Lock equipment row to prevent concurrent overbooking
    $eqStmt = $pdo->prepare(
        "SELECT e.*, c.status AS category_status
         FROM equipment e
         INNER JOIN categories c ON c.id = e.category_id
         WHERE e.asset_code = :code OR e.id = :num_id
         LIMIT 1 FOR UPDATE"
    );
    $eqStmt->execute([
        ':code'   => $eqParam,
        ':num_id' => ctype_digit($eqParam) ? (int) $eqParam : 0,
    ]);
    $eq = $eqStmt->fetch();
    if (!$eq) {
        $pdo->rollBack();
        rs_json_error('Selected equipment not found.', 404);
    }
    if ($eq['status'] !== 'Available' || $eq['category_status'] !== 'Active') {
        $pdo->rollBack();
        rs_json_error('Selected equipment is currently unavailable for booking.', 409);
    }

    // Server-side billing calculation (never trust frontend amounts)
    $quote = rs_calculate_rental_quote(
        (float) $eq['rental_price_per_day'],
        (float) $eq['security_deposit'],
        $startDate,
        $endDate,
        $qty,
        false
    );
    if (!$quote['valid']) {
        $pdo->rollBack();
        rs_json_error($quote['error'], 422);
    }

    // Day-by-day availability check
    $avail = rs_calculate_period_availability($pdo, (int) $eq['id'], (int) $eq['total_quantity'], $startDate, $endDate);
    if ($avail['available_units'] < $qty) {
        $pdo->rollBack();
        rs_json_error(
            "Requested quantity ({$qty}) exceeds available stock ({$avail['available_units']} unit(s)) for {$startDate} to {$endDate}.",
            409
        );
    }

    $bookingRef = rs_generate_reference($pdo, 'bookings', 'booking_reference', RS_BOOKING_REF_PREFIX, 6);

    $ins = $pdo->prepare(
        "INSERT INTO bookings
         (booking_reference, user_id, equipment_id, start_date, end_date, quantity, rental_days,
          rental_price_per_day, rental_amount, security_deposit, total_amount, rental_purpose, booking_status)
         VALUES
         (:ref, :uid, :eid, :sdate, :edate, :qty, :days,
          :rate, :ramt, :dep, :total, :purpose, 'Pending')"
    );
    $ins->execute([
        ':ref'     => $bookingRef,
        ':uid'     => (int) $customer['id'],
        ':eid'     => (int) $eq['id'],
        ':sdate'   => $startDate,
        ':edate'   => $endDate,
        ':qty'     => $qty,
        ':days'    => $quote['rental_days'],
        ':rate'    => $quote['price_per_day'],
        ':ramt'    => $quote['rental_amount'],
        ':dep'     => $quote['security_deposit'],
        ':total'   => $quote['total_amount'],
        ':purpose' => $purpose,
    ]);

    $bookingDbId = (int) $pdo->lastInsertId();
    $pdo->commit();

    rs_json_success([
        'db_id'            => $bookingDbId,
        'id'               => $bookingRef,
        'bookingReference' => $bookingRef,
        'customerId'       => (int) $customer['id'],
        'customerName'     => $customer['full_name'],
        'equipmentId'      => $eq['asset_code'],
        'equipmentName'    => $eq['name'],
        'startDate'        => $startDate,
        'endDate'          => $endDate,
        'rentalDays'       => $quote['rental_days'],
        'quantity'         => $qty,
        'pricePerDay'      => $quote['price_per_day'],
        'rentalAmount'     => $quote['rental_amount'],
        'securityDeposit'  => $quote['security_deposit'],
        'totalAmount'      => $quote['total_amount'],
        'purpose'          => $purpose,
        'status'           => 'Pending',
        'paymentStatus'    => 'Unpaid',
        'createdAt'        => rs_today_ymd(),
    ], "Booking request {$bookingRef} submitted and awaiting administrator approval.", 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $e;
}
