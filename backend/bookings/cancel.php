<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/auth.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('POST');
rs_require_csrf();

$admin = rs_current_admin();
$customer = $admin ? null : rs_current_customer();
if (!$admin && !$customer) {
    rs_json_error('Authentication required.', 401);
}

$data = rs_get_request_data();
$idParam = rs_clean_str($data['id'] ?? '', 40);
if ($idParam === '') {
    rs_json_error('Booking ID is required.', 422);
}

$pdo = rs_db();
$stmt = $pdo->prepare(
    "SELECT b.*, u.full_name AS customer_name, e.asset_code AS equipment_asset_code, e.name AS equipment_name
     FROM bookings b
     INNER JOIN users u ON u.id = b.user_id
     INNER JOIN equipment e ON e.id = b.equipment_id
     WHERE b.booking_reference = :ref OR b.id = :num_id
     LIMIT 1"
);
$stmt->execute([
    ':ref'    => $idParam,
    ':num_id' => ctype_digit($idParam) ? (int) $idParam : 0,
]);
$booking = $stmt->fetch();

if (!$booking) {
    rs_json_error('Booking not found.', 404);
}

if (!$admin && (int) $booking['user_id'] !== (int) $customer['id']) {
    rs_json_error('Access denied. You can only cancel your own bookings.', 403);
}

if (!$admin && $booking['booking_status'] !== 'Pending') {
    rs_json_error('Customers can only cancel Pending booking requests.', 409);
}

if ($admin && !in_array($booking['booking_status'], ['Pending', 'Approved'], true)) {
    rs_json_error('Only Pending or Approved bookings can be cancelled.', 409);
}

$upd = $pdo->prepare("UPDATE bookings SET booking_status = 'Cancelled', cancelled_at = NOW() WHERE id = :id");
$upd->execute([':id' => (int) $booking['id']]);

$booking['booking_status'] = 'Cancelled';
rs_json_success(rs_format_booking($pdo, $booking), "Booking {$booking['booking_reference']} has been cancelled.");
