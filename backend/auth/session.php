<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/auth.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('GET');

$csrfToken = rs_get_csrf_token();

$admin = rs_current_admin();
if ($admin) {
    rs_json_success([
        'authenticated' => true,
        'role'          => 'admin',
        'id'            => (int) $admin['id'],
        'name'          => $admin['name'],
        'email'         => $admin['email'],
        'csrfToken'     => $csrfToken,
    ], 'Active administrator session.');
}

$customer = rs_current_customer();
if ($customer) {
    rs_json_success([
        'authenticated' => true,
        'role'          => 'customer',
        'id'            => (int) $customer['id'],
        'name'          => $customer['full_name'],
        'email'         => $customer['email'],
        'phone'         => $customer['phone'],
        'city'          => $customer['city'],
        'csrfToken'     => $csrfToken,
    ], 'Active customer session.');
}

rs_json_success([
    'authenticated' => false,
    'role'          => null,
    'csrfToken'     => $csrfToken,
], 'No active session.');
