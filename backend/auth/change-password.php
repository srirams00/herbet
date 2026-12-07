<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/auth.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST');
rs_require_csrf();

$admin = rs_current_admin();
$customer = $admin ? null : rs_current_customer();

if (!$admin && !$customer) {
    rs_json_error('Authentication required.', 401);
}

$data = rs_get_request_data();
$currentPassword = (string) ($data['currentPassword'] ?? '');
$newPassword     = (string) ($data['newPassword'] ?? '');

if ($currentPassword === '' || strlen($newPassword) < 8) {
    rs_json_error('Current password is required and new password must be at least 8 characters.', 422);
}

$pdo = rs_db();

if ($admin) {
    $stmt = $pdo->prepare('SELECT password_hash FROM admins WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => (int) $admin['id']]);
    $hash = $stmt->fetchColumn();
    if (!$hash || !password_verify($currentPassword, $hash)) {
        rs_json_error('Current password is incorrect.', 400);
    }
    $upd = $pdo->prepare('UPDATE admins SET password_hash = :hash WHERE id = :id');
    $upd->execute([':hash' => password_hash($newPassword, PASSWORD_DEFAULT), ':id' => (int) $admin['id']]);
    rs_json_success(true, 'Administrator password updated successfully.');
}

$stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = :id LIMIT 1');
$stmt->execute([':id' => (int) $customer['id']]);
$hash = $stmt->fetchColumn();
if (!$hash || !password_verify($currentPassword, $hash)) {
    rs_json_error('Current password is incorrect.', 400);
}
$upd = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE id = :id');
$upd->execute([':hash' => password_hash($newPassword, PASSWORD_DEFAULT), ':id' => (int) $customer['id']]);

rs_json_success(true, 'Password updated successfully.');
