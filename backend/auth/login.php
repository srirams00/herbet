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
    rs_json_error('Valid email and password are required.', 422);
}

$pdo = rs_db();
rs_check_login_throttle($pdo, $email, 'customer');

$stmt = $pdo->prepare(
    'SELECT id, full_name, email, phone, city, password_hash, account_status
     FROM users WHERE email = :email LIMIT 1'
);
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    rs_record_failed_login($pdo, $email, 'customer');
    rs_json_error('Invalid email address or password.', 401);
}

if ($user['account_status'] !== 'Active') {
    rs_json_error('Your account is currently deactivated. Please contact RentSphere support.', 403);
}

rs_clear_login_attempts($pdo, $email, 'customer');
session_regenerate_id(true);
$_SESSION['role']    = 'customer';
$_SESSION['user_id'] = (int) $user['id'];
unset($_SESSION['admin_id']);
$csrfToken = rs_rotate_csrf_token();

rs_json_success([
    'authenticated' => true,
    'role'          => 'customer',
    'id'            => (int) $user['id'],
    'name'          => $user['full_name'],
    'email'         => $user['email'],
    'phone'         => $user['phone'],
    'city'          => $user['city'],
    'csrfToken'     => $csrfToken,
], 'Signed in successfully.');
