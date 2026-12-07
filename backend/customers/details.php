<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/auth.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');

$admin = rs_current_admin();
$customer = $admin ? null : rs_current_customer();
if (!$admin && !$customer) {
    rs_json_error('Authentication required.', 401);
}

$targetId = rs_parse_positive_int($_GET['id'] ?? ($customer ? $customer['id'] : null));
if (!$targetId) {
    rs_json_error('Valid customer ID is required.', 422);
}

if (!$admin && (int) $customer['id'] !== $targetId) {
    rs_json_error('Access denied. You can only view your own profile.', 403);
}

$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

$stmt = $pdo->prepare(
    'SELECT id, full_name, email, phone, address, city, account_status, created_at
     FROM users WHERE id = :id LIMIT 1'
);
$stmt->execute([':id' => $targetId]);
$user = $stmt->fetch();
if (!$user) {
    rs_json_error('Customer not found.', 404);
}

$bkStmt = $pdo->prepare(
    "SELECT b.*, u.full_name AS customer_name, e.asset_code AS equipment_asset_code,
            e.name AS equipment_name, r.outstanding_due
     FROM bookings b
     INNER JOIN users u ON u.id = b.user_id
     INNER JOIN equipment e ON e.id = b.equipment_id
     LEFT JOIN returns r ON r.booking_id = b.id
     WHERE b.user_id = :uid
     ORDER BY b.created_at DESC, b.id DESC"
);
$bkStmt->execute([':uid' => $targetId]);
$bookings = array_map(static function ($row) use ($pdo) {
    return rs_format_booking($pdo, $row);
}, $bkStmt->fetchAll());

rs_json_success([
    'customer' => [
        'id'               => (int) $user['id'],
        'name'             => $user['full_name'],
        'email'            => $user['email'],
        'phone'            => $user['phone'],
        'address'          => $user['address'],
        'city'             => $user['city'],
        'status'           => $user['account_status'],
        'registrationDate' => substr((string) $user['created_at'], 0, 10),
    ],
    'bookings' => $bookings,
], 'Customer profile retrieved.');
