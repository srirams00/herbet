<?php
require_once dirname(__DIR__) . '/config/app.php';

rs_bootstrap_api();
rs_require_method('POST');

$data    = rs_get_request_data();
$name    = rs_clean_str($data['name'] ?? '', 120);
$email   = strtolower(rs_clean_str($data['email'] ?? '', 160));
$phone   = rs_clean_str($data['phone'] ?? '', 25);
$subject = rs_clean_str($data['subject'] ?? '', 200);
$message = rs_clean_str($data['message'] ?? '', 4000);

$errors = [];
if (mb_strlen($name, 'UTF-8') < 2) {
    $errors['name'] = 'Please enter your full name.';
}
if (!rs_is_valid_email($email)) {
    $errors['email'] = 'Please enter a valid email address.';
}
if (!rs_is_valid_phone($phone)) {
    $errors['phone'] = 'Please enter a valid phone number.';
}
if (mb_strlen($subject, 'UTF-8') < 3) {
    $errors['subject'] = 'Please enter a subject.';
}
if (mb_strlen($message, 'UTF-8') < 10) {
    $errors['message'] = 'Message must be at least 10 characters.';
}

if ($errors) {
    rs_json_error('Please fix the contact form validation errors.', 422, $errors);
}

$pdo = rs_db();
$stmt = $pdo->prepare(
    "INSERT INTO contact_messages (name, email, phone, subject, message, status)
     VALUES (:name, :email, :phone, :subject, :message, 'New')"
);
$stmt->execute([
    ':name'    => $name,
    ':email'   => $email,
    ':phone'   => $phone,
    ':subject' => $subject,
    ':message' => $message,
]);

$id = (int) $pdo->lastInsertId();
rs_json_success([
    'id'          => $id,
    'name'        => $name,
    'email'       => $email,
    'subject'     => $subject,
    'status'      => 'New',
    'submittedAt' => rs_today_ymd(),
], 'Thank you! Your inquiry has been received and saved.', 201);
