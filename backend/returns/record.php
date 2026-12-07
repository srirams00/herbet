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
$bookingParam = rs_clean_str($data['bookingId'] ?? $data['booking_id'] ?? '', 40);
$actualDate   = rs_clean_str($data['actualReturnDate'] ?? $data['actual_return_date'] ?? rs_today_ymd(), 10);
$condition    = rs_clean_str($data['condition'] ?? $data['equipment_condition'] ?? 'Good', 30);
$damageCharge = rs_parse_non_negative_decimal($data['damageCharge'] ?? $data['damage_fee'] ?? 0);
$notes        = rs_clean_str($data['notes'] ?? $data['remarks'] ?? '', 1000);

if ($bookingParam === '') {
    rs_json_error('Booking ID is required.', 422);
}
if (!rs_is_valid_date($actualDate)) {
    rs_json_error('Valid actual return date (YYYY-MM-DD) is required.', 422);
}
if (!in_array($condition, ['Excellent', 'Good', 'Fair', 'Damaged'], true)) {
    rs_json_error('Invalid equipment condition value.', 422);
}
if ($damageCharge === null) {
    rs_json_error('Damage charge must be zero or greater.', 422);
}

$pdo = rs_db();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare(
        "SELECT b.*, u.full_name AS customer_name, e.asset_code AS equipment_asset_code,
                e.name AS equipment_name, e.status AS equipment_status
         FROM bookings b
         INNER JOIN users u ON u.id = b.user_id
         INNER JOIN equipment e ON e.id = b.equipment_id
         WHERE b.booking_reference = :ref OR b.id = :num_id
         LIMIT 1 FOR UPDATE"
    );
    $stmt->execute([
        ':ref'    => $bookingParam,
        ':num_id' => ctype_digit($bookingParam) ? (int) $bookingParam : 0,
    ]);
    $booking = $stmt->fetch();

    if (!$booking) {
        $pdo->rollBack();
        rs_json_error('Booking not found.', 404);
    }

    $bookingDbId = (int) $booking['id'];

    // Prevent duplicate return processing
    $dupRet = $pdo->prepare('SELECT id FROM returns WHERE booking_id = :bid LIMIT 1');
    $dupRet->execute([':bid' => $bookingDbId]);
    if ($dupRet->fetch()) {
        $pdo->rollBack();
        rs_json_error("Return has already been processed for booking {$booking['booking_reference']}.", 409);
    }

    if (!in_array($booking['booking_status'], ['Active', 'Overdue'], true)) {
        $pdo->rollBack();
        rs_json_error("Only Active or Overdue rentals can be returned. Current status: {$booking['booking_status']}.", 409);
    }

    $returnedQty = isset($data['returnedQuantity']) ? rs_parse_positive_int($data['returnedQuantity']) : (int) $booking['quantity'];
    if ($returnedQty !== (int) $booking['quantity']) {
        $pdo->rollBack();
        rs_json_error('Partial returns are not supported; returned quantity must match the full issued quantity (' . (int) $booking['quantity'] . ').', 422);
    }

    // Derive actually collected security deposit from paid payments
    $paySummary = rs_get_booking_payment_summary($pdo, $bookingDbId, (float) $booking['total_amount']);
    $paidNonDep = max(0.0, $paySummary['paid_amount'] - $paySummary['paid_deposit']);
    $collectedDeposit = min(
        (float) $booking['security_deposit'],
        $paySummary['paid_deposit'] + max(0.0, $paidNonDep - (float) $booking['rental_amount'])
    );

    $settlement = rs_calculate_return_settlement(
        $booking['end_date'],
        $actualDate,
        (float) $booking['rental_price_per_day'],
        (int) $booking['quantity'],
        $collectedDeposit,
        $damageCharge
    );

    $retRef = rs_generate_reference($pdo, 'returns', 'return_reference', RS_RETURN_REF_PREFIX, 6);

    $ins = $pdo->prepare(
        'INSERT INTO returns
         (return_reference, booking_id, actual_return_date, returned_quantity, equipment_condition,
          late_days, late_fee, damage_fee, refundable_deposit, outstanding_due, refund_status, remarks, processed_by)
         VALUES
         (:rref, :bid, :rdate, :qty, :cond, :ldays, :lfee, :dfee, :refdep, :outdue, :rstatus, :remarks, :admin_id)'
    );
    $ins->execute([
        ':rref'     => $retRef,
        ':bid'      => $bookingDbId,
        ':rdate'    => $actualDate,
        ':qty'      => $returnedQty,
        ':cond'     => $condition,
        ':ldays'    => $settlement['late_days'],
        ':lfee'     => $settlement['late_fee'],
        ':dfee'     => $settlement['damage_fee'],
        ':refdep'   => $settlement['refundable_deposit'],
        ':outdue'   => $settlement['outstanding_due'],
        ':rstatus'  => $settlement['refund_status'],
        ':remarks'  => $notes,
        ':admin_id' => (int) $admin['id'],
    ]);

    // Update booking status to Returned
    $updBk = $pdo->prepare("UPDATE bookings SET booking_status = 'Returned', returned_at = NOW() WHERE id = :id");
    $updBk->execute([':id' => $bookingDbId]);

    // Update equipment condition & keep/restore Available unless Inactive
    $eqCond = $condition === 'Damaged' ? 'Needs Inspection' : $condition;
    $eqStatus = $booking['equipment_status'] === 'Inactive' ? 'Inactive' : ($condition === 'Damaged' ? 'Maintenance' : 'Available');
    $updEq = $pdo->prepare('UPDATE equipment SET equipment_condition = :cond, status = :st WHERE id = :eid');
    $updEq->execute([':cond' => $eqCond, ':st' => $eqStatus, ':eid' => (int) $booking['equipment_id']]);

    $pdo->commit();

    rs_json_success([
        'id'                 => $retRef,
        'bookingId'          => $booking['booking_reference'],
        'equipmentId'        => $booking['equipment_asset_code'],
        'equipmentName'      => $booking['equipment_name'],
        'customerName'       => $booking['customer_name'],
        'expectedReturnDate' => $booking['end_date'],
        'actualReturnDate'   => $actualDate,
        'returnedQuantity'   => $returnedQty,
        'condition'          => $condition,
        'lateDays'           => $settlement['late_days'],
        'lateCharge'         => $settlement['late_fee'],
        'damageCharge'       => $settlement['damage_fee'],
        'securityDeposit'    => (float) $booking['security_deposit'],
        'collectedDeposit'   => $collectedDeposit,
        'refundableDeposit'  => $settlement['refundable_deposit'],
        'outstandingDue'     => $settlement['outstanding_due'],
        'refundStatus'       => $settlement['refund_status'],
        'notes'              => $notes,
    ], "Return {$retRef} processed and equipment availability restored.", 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $e;
}
