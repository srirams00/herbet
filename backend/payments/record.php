<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('POST');
$admin = rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();
$paymentIdParam = rs_clean_str($data['paymentId'] ?? '', 40);
$bookingParam   = rs_clean_str($data['bookingId'] ?? $data['booking_id'] ?? '', 40);
$method         = rs_clean_str($data['method'] ?? $data['payment_method'] ?? 'UPI', 30);
$type           = rs_clean_str($data['type'] ?? $data['payment_type'] ?? 'Combined', 30);
$status         = rs_clean_str($data['status'] ?? $data['payment_status'] ?? 'Paid', 30);
$paymentDate    = rs_clean_str($data['paymentDate'] ?? $data['payment_date'] ?? rs_today_ymd(), 10);
$txRef          = rs_clean_str($data['reference'] ?? $data['transaction_reference'] ?? '', 100);
$notes          = rs_clean_str($data['notes'] ?? '', 255);
$rawAmount      = $data['amount'] ?? null;

if (!in_array($method, ['Cash', 'UPI', 'Bank transfer'], true)) {
    rs_json_error('Invalid payment method. Supported: Cash, UPI, Bank transfer.', 422);
}
if (!in_array($type, ['Rental', 'Security Deposit', 'Combined', 'Additional Charge', 'Refund'], true)) {
    rs_json_error('Invalid payment type.', 422);
}
if (!in_array($status, ['Pending', 'Partially paid', 'Paid', 'Refunded'], true)) {
    rs_json_error('Invalid payment status.', 422);
}
if (!rs_is_valid_date($paymentDate)) {
    rs_json_error('Valid payment date (YYYY-MM-DD) is required.', 422);
}

$pdo = rs_db();
$pdo->beginTransaction();

try {
    // Update existing payment status if paymentId is specified
    if ($paymentIdParam !== '') {
        $pStmt = $pdo->prepare(
            'SELECT p.*, b.booking_reference, b.total_amount AS booking_total, u.full_name AS customer_name
             FROM payments p
             INNER JOIN bookings b ON b.id = p.booking_id
             INNER JOIN users u ON u.id = b.user_id
             WHERE p.payment_reference = :ref OR p.id = :num_id
             LIMIT 1 FOR UPDATE'
        );
        $pStmt->execute([
            ':ref'    => $paymentIdParam,
            ':num_id' => ctype_digit($paymentIdParam) ? (int) $paymentIdParam : 0,
        ]);
        $existing = $pStmt->fetch();
        if (!$existing) {
            $pdo->rollBack();
            rs_json_error('Payment record not found.', 404);
        }

        $upd = $pdo->prepare(
            'UPDATE payments
             SET payment_method = :method, payment_status = :status, payment_date = :pdate,
                 transaction_reference = :tx, notes = :notes, recorded_by = :admin_id
             WHERE id = :id'
        );
        $upd->execute([
            ':method'   => $method,
            ':status'   => $status,
            ':pdate'    => $paymentDate,
            ':tx'       => $txRef !== '' ? $txRef : $existing['transaction_reference'],
            ':notes'    => $notes !== '' ? $notes : $existing['notes'],
            ':admin_id' => (int) $admin['id'],
            ':id'       => (int) $existing['id'],
        ]);
        $pdo->commit();

        rs_json_success([
            'id'          => $existing['payment_reference'],
            'bookingId'   => $existing['booking_reference'],
            'customerName'=> $existing['customer_name'],
            'amount'      => (float) $existing['amount'],
            'method'      => $method,
            'type'        => $existing['payment_type'],
            'status'      => $status,
            'paymentDate' => $paymentDate,
        ], "Payment {$existing['payment_reference']} updated to \"{$status}\".");
    }

    if ($bookingParam === '') {
        $pdo->rollBack();
        rs_json_error('Booking ID is required.', 422);
    }

    $bkStmt = $pdo->prepare(
        "SELECT b.*, u.full_name AS customer_name, r.outstanding_due
         FROM bookings b
         INNER JOIN users u ON u.id = b.user_id
         LEFT JOIN returns r ON r.booking_id = b.id
         WHERE b.booking_reference = :ref OR b.id = :num_id
         LIMIT 1 FOR UPDATE"
    );
    $bkStmt->execute([
        ':ref'    => $bookingParam,
        ':num_id' => ctype_digit($bookingParam) ? (int) $bookingParam : 0,
    ]);
    $booking = $bkStmt->fetch();

    if (!$booking) {
        $pdo->rollBack();
        rs_json_error('Booking not found.', 404);
    }
    if (in_array($booking['booking_status'], ['Rejected', 'Cancelled'], true)) {
        $pdo->rollBack();
        rs_json_error('Cannot record payment for a rejected or cancelled booking.', 409);
    }

    $bookingDbId = (int) $booking['id'];
    $summary = rs_get_booking_payment_summary($pdo, $bookingDbId, (float) $booking['total_amount'], (float) ($booking['outstanding_due'] ?? 0));

    $amount = $rawAmount !== null && $rawAmount !== ''
        ? rs_parse_non_negative_decimal($rawAmount)
        : ($summary['balance_due'] > 0 ? $summary['balance_due'] : (float) $booking['total_amount']);

    if ($amount === null || $amount <= 0) {
        $pdo->rollBack();
        rs_json_error('Payment amount must be greater than zero.', 422);
    }

    // Prevent accidental duplicate full payment on standard booking charges
    if (in_array($type, ['Rental', 'Security Deposit', 'Combined'], true) && $status === 'Paid' && $summary['balance_due'] <= 0) {
        $pdo->rollBack();
        rs_json_error("Booking {$booking['booking_reference']} already has no remaining balance due.", 409);
    }

    if ($txRef !== '') {
        $dupTx = $pdo->prepare('SELECT id FROM payments WHERE booking_id = :bid AND transaction_reference = :tx LIMIT 1');
        $dupTx->execute([':bid' => $bookingDbId, ':tx' => $txRef]);
        if ($dupTx->fetch()) {
            $pdo->rollBack();
            rs_json_error('Duplicate transaction reference detected for this booking.', 409);
        }
    } else {
        $txRef = strtoupper(str_replace(' ', '', $method)) . '-' . date('Ymd') . '-' . random_int(1000, 9999);
    }

    $payRef = rs_generate_reference($pdo, 'payments', 'payment_reference', RS_PAYMENT_REF_PREFIX, 6);

    $ins = $pdo->prepare(
        'INSERT INTO payments
         (payment_reference, booking_id, amount, payment_method, payment_type, transaction_reference,
          payment_status, payment_date, recorded_by, notes)
         VALUES
         (:pref, :bid, :amt, :method, :ptype, :tx, :status, :pdate, :admin_id, :notes)'
    );
    $ins->execute([
        ':pref'     => $payRef,
        ':bid'      => $bookingDbId,
        ':amt'      => $amount,
        ':method'   => $method,
        ':ptype'    => $type,
        ':tx'       => $txRef,
        ':status'   => $status,
        ':pdate'    => $paymentDate,
        ':admin_id' => (int) $admin['id'],
        ':notes'    => $notes,
    ]);

    $pdo->commit();

    rs_json_success([
        'id'              => $payRef,
        'bookingId'       => $booking['booking_reference'],
        'customerName'    => $booking['customer_name'],
        'amount'          => $amount,
        'rentalAmount'    => (float) $booking['rental_amount'],
        'securityDeposit' => (float) $booking['security_deposit'],
        'totalAmount'     => (float) $booking['total_amount'],
        'method'          => $method,
        'type'            => $type,
        'status'          => $status,
        'paymentDate'     => $paymentDate,
        'reference'       => $txRef,
    ], "Payment {$payRef} recorded ({$method} • {$status}).", 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $e;
}
