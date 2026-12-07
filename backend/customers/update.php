<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/auth.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST', 'PUT', 'PATCH');
rs_require_csrf();

$admin = rs_current_admin();
$customer = $admin ? null : rs_current_customer();
if (!$admin && !$customer) {
    rs_json_error('Authentication required.', 401);
}

$data = rs_get_request_data();
$targetId = rs_parse_positive_int($data['id'] ?? ($customer ? $customer['id'] : null));
if (!$targetId) {
    rs_json_error('Valid customer ID is required.', 422);
}

if (!$admin && (int) $customer['id'] !== $targetId) {
    rs_json_error('Access denied. You can only update your own profile.', 403);
}

$name    = rs_clean_str($data['name'] ?? $data['full_name'] ?? '', 120);
$phone   = rs_clean_str($data['phone'] ?? '', 25);
$address = rs_clean_str($data['address'] ?? '', 255);
$city    = rs_clean_str($data['city'] ?? '', 100);

$errors = [];
if (mb_strlen($name, 'UTF-8') < 2) {
    $errors['name'] = 'Full name must be at least 2 characters.';
}
if (!rs_is_valid_phone($phone)) {
    $errors['phone'] = 'Valid phone number is required.';
}
if (mb_strlen($address, 'UTF-8') < 5) {
    $errors['address'] = 'Street address is required.';
}
if (mb_strlen($city, 'UTF-8') < 2) {
    $errors['city'] = 'City is required.';
}
if ($errors) {
    rs_json_error('Please fix profile validation errors.', 422, $errors);
}

$pdo = rs_db();
$upd = $pdo->prepare(
    'UPDATE users SET full_name = :name, phone = :phone, address = :address, city = :city WHERE id = :id'
);
$upd->execute([
    ':name'    => $name,
    ':phone'   => $phone,
    ':address' => $address,
    ':city'    => $city,
    ':id'      => $targetId,
]);

$stmt = $pdo->prepare('SELECT id, full_name, email, phone, address, city, account_status, created_at FROM users WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $targetId]);
$u = $stmt->fetch();
if (!$u) {
    rs_json_error('Customer not found.', 404);
}

rs_json_success([
    'id'               => (int) $u['id'],
    'name'             => $u['full_name'],
    'email'            => $u['email'],
    'phone'            => $u['phone'],
    'address'          => $u['address'],
    'city'             => $u['city'],
    'status'           => $u['account_status'],
    'registrationDate' => substr((string) $u['created_at'], 0, 10),
], 'Profile updated successfully.');
