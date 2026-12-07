<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/auth.php';

rs_bootstrap_api();
rs_require_method('POST');

$data     = rs_get_request_data();
$email    = strtolower(rs_clean_str($data['email'] ?? '', 160));
$password = (string) ($data['password'] ?? '');

if (!rs_is_valid_email($email) || $password === '') {
    rs_json_error('Valid administrator email and password are required.', 422);
}

$pdo = rs_db();
rs_check_login_throttle($pdo, $email, 'admin');

$stmt = $pdo->prepare(
    'SELECT id, name, email, password_hash, account_status
     FROM admins WHERE email = :email LIMIT 1'
);
$stmt->execute([':email' => $email]);
$admin = $stmt->fetch();

if (!$admin || !password_verify($password, $admin['password_hash'])) {
    rs_record_failed_login($pdo, $email, 'admin');
    rs_json_error('Invalid administrator email or password.', 401);
}

if ($admin['account_status'] !== 'Active') {
    rs_json_error('This administrator account is currently inactive.', 403);
}

rs_clear_login_attempts($pdo, $email, 'admin');
session_regenerate_id(true);
$_SESSION['role']     = 'admin';
$_SESSION['admin_id'] = (int) $admin['id'];
unset($_SESSION['user_id']);
$csrfToken = rs_rotate_csrf_token();

rs_json_success([
    'authenticated' => true,
    'role'          => 'admin',
    'id'            => (int) $admin['id'],
    'name'          => $admin['name'],
    'email'         => $admin['email'],
    'csrfToken'     => $csrfToken,
], 'Administrator signed in successfully.');
