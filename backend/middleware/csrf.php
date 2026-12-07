<?php
/**
 * RentSphere - CSRF Protection Middleware
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

function rs_get_csrf_token(): string
{
    rs_start_session();
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function rs_rotate_csrf_token(): string
{
    rs_start_session();
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf_token'];
}

function rs_require_csrf(): void
{
    rs_start_session();
    $sessionToken = $_SESSION['csrf_token'] ?? '';
    $headerToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $postToken = $_POST['_csrf'] ?? '';
    $provided = $headerToken !== '' ? $headerToken : $postToken;

    if ($sessionToken === '' || $provided === '' || !hash_equals($sessionToken, $provided)) {
        rs_json_error('Invalid or missing CSRF security token. Please refresh the page and try again.', 403);
    }
}
