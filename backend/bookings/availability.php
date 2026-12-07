<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
$method = rs_require_method('GET', 'POST');

$data = $method === 'POST' ? rs_get_request_data() : $_GET;

$eqParam    = rs_clean_str($data['equipmentId'] ?? $data['equipment_id'] ?? '', 40);
$startDate  = rs_clean_str($data['startDate'] ?? $data['start_date'] ?? '', 10);
$endDate    = rs_clean_str($data['endDate'] ?? $data['end_date'] ?? '', 10);
$qty        = rs_parse_positive_int($data['quantity'] ?? 1);
$excludeRaw = rs_clean_str($data['excludeBookingId'] ?? '', 40);
$allowPast  = !empty($data['allowPastStart']);

if ($eqParam === '') {
    rs_json_error('Equipment ID is required.', 422);
}
if (!rs_is_valid_date($startDate) || !rs_is_valid_date($endDate)) {
    rs_json_error('Please choose valid rental start and end dates.', 422);
}
if (!$qty) {
    rs_json_error('Requested quantity must be greater than zero.', 422);
}
if (!$allowPast && $startDate < rs_today_ymd()) {
    rs_json_error('Start date cannot be in the past.', 422);
}
if ($endDate < $startDate) {
    rs_json_error('End date cannot be before start date.', 422);
}

$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

$eqStmt = $pdo->prepare(
    'SELECT e.*, c.status AS category_status
     FROM equipment e
     INNER JOIN categories c ON c.id = e.category_id
     WHERE e.asset_code = :code OR e.id = :num_id
     LIMIT 1'
);
$eqStmt->execute([
    ':code'   => $eqParam,
    ':num_id' => ctype_digit($eqParam) ? (int) $eqParam : 0,
]);
$eq = $eqStmt->fetch();
if (!$eq) {
    rs_json_error('Equipment not found.', 404);
}

if ($eq['status'] !== 'Available' || $eq['category_status'] !== 'Active') {
    rs_json_success([
        'available'      => false,
        'availableUnits' => 0,
        'totalStock'     => (int) $eq['total_quantity'],
        'reservedUnits'  => (int) $eq['total_quantity'],
        'pendingUnits'   => 0,
        'quote'          => null,
        'reason'         => 'Equipment is currently marked as "' . $eq['status'] . '".',
    ], 'Availability checked.');
}

$excludeDbId = null;
if ($excludeRaw !== '') {
    $exStmt = $pdo->prepare('SELECT id FROM bookings WHERE booking_reference = :ref OR id = :num_id LIMIT 1');
    $exStmt->execute([':ref' => $excludeRaw, ':num_id' => ctype_digit($excludeRaw) ? (int) $excludeRaw : 0]);
    $foundEx = $exStmt->fetchColumn();
    if ($foundEx) {
        $excludeDbId = (int) $foundEx;
    }
}

$avail = rs_calculate_period_availability($pdo, (int) $eq['id'], (int) $eq['total_quantity'], $startDate, $endDate, $excludeDbId);
$quote = rs_calculate_rental_quote(
    (float) $eq['rental_price_per_day'],
    (float) $eq['security_deposit'],
    $startDate,
    $endDate,
    $qty,
    $allowPast
);

if (!$quote['valid']) {
    rs_json_error($quote['error'], 422);
}

$isAvailable = $avail['available_units'] >= $qty;
$reason = $isAvailable
    ? "{$avail['available_units']} of {$avail['total_stock']} unit(s) available for the selected dates."
    : "Only {$avail['available_units']} unit(s) available for {$startDate} to {$endDate} (peak {$avail['reserved_units']} unit(s) reserved in overlapping bookings).";

rs_json_success([
    'available'      => $isAvailable,
    'availableUnits' => $avail['available_units'],
    'totalStock'     => $avail['total_stock'],
    'reservedUnits'  => $avail['reserved_units'],
    'pendingUnits'   => $avail['pending_units'],
    'quote'          => [
        'valid'           => true,
        'rentalDays'      => $quote['rental_days'],
        'quantity'        => $quote['quantity'],
        'pricePerDay'     => $quote['price_per_day'],
        'rentalAmount'    => $quote['rental_amount'],
        'securityDeposit' => $quote['security_deposit'],
        'totalAmount'     => $quote['total_amount'],
    ],
    'reason'         => $reason,
], 'Availability checked.');
