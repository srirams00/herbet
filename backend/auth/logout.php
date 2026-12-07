<?php
require_once dirname(__DIR__) . '/config/app.php';

rs_bootstrap_api();
rs_require_method('POST');

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires'  => time() - 42000,
        'path'     => $params['path'],
        'domain'   => $params['domain'],
        'secure'   => rs_is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}
session_destroy();

rs_json_success(['authenticated' => false], 'Signed out successfully.');
