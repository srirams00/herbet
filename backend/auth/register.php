<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/auth.php';

rs_bootstrap_api();
rs_require_method('POST');

$data = rs_get_request_data();

$name     = rs_clean_str($data['name'] ?? $data['full_name'] ?? '', 120);
$email    = strtolower(rs_clean_str($data['email'] ?? '', 160));
$phone    = rs_clean_str($data['phone'] ?? '', 25);
$address  = rs_clean_str($data['address'] ?? '', 255);
$city     = rs_clean_str($data['city'] ?? '', 100);
$password = (string) ($data['password'] ?? '');
$confirm  = (string) ($data['confirmPassword'] ?? $data['confirm_password'] ?? $password);

$errors = [];
if (mb_strlen($name, 'UTF-8') < 2) {
    $errors['name'] = 'Full name must be at least 2 characters.';
}
if (!rs_is_valid_email($email)) {
    $errors['email'] = 'Please enter a valid email address.';
}
if (!rs_is_valid_phone($phone)) {
    $errors['phone'] = 'Please enter a valid phone number (10 to 15 digits).';
}
if (mb_strlen($address, 'UTF-8') < 5) {
    $errors['address'] = 'Please enter your street address.';
}
if (mb_strlen($city, 'UTF-8') < 2) {
    $errors['city'] = 'Please enter your city.';
}
if (strlen($password) < 8) {
    $errors['password'] = 'Password must be at least 8 characters long.';
}
if ($confirm !== $password) {
    $errors['confirmPassword'] = 'Passwords do not match.';
}

if ($errors) {
    rs_json_error('Please fix the validation errors.', 422, $errors);
}

$pdo = rs_db();
$dup = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
$dup->execute([':email' => $email]);
if ($dup->fetch()) {
    rs_json_error('An account with this email address already exists.', 409, ['email' => 'Email already registered.']);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = $pdo->prepare(
    "INSERT INTO users (full_name, email, phone, address, city, password_hash, account_status)
     VALUES (:name, :email, :phone, :address, :city, :hash, 'Active')"
);
$stmt->execute([
    ':name'    => $name,
    ':email'   => $email,
    ':phone'   => $phone,
    ':address' => $address,
    ':city'    => $city,
    ':hash'    => $hash,
]);

$userId = (int) $pdo->lastInsertId();

session_regenerate_id(true);
$_SESSION['role']    = 'customer';
$_SESSION['user_id'] = $userId;
unset($_SESSION['admin_id']);
$csrfToken = rs_rotate_csrf_token();

$sessionData = [
    'authenticated' => true,
    'role'          => 'customer',
    'id'            => $userId,
    'name'          => $name,
    'email'         => $email,
    'csrfToken'     => $csrfToken,
];

rs_json_success([
    'session'  => $sessionData,
    'customer' => [
        'id'               => $userId,
        'name'             => $name,
        'email'            => $email,
        'phone'            => $phone,
        'address'          => $address,
        'city'             => $city,
        'status'           => 'Active',
        'registrationDate' => rs_today_ymd(),
    ],
], 'Registration successful! Welcome to RentSphere.', 201);
