<?php
/**
 * RentSphere - Application Bootstrap & Security Configuration
 */

if (!defined('RENTSPHERE_APP')) {
    define('RENTSPHERE_APP', true);
}

date_default_timezone_set('Asia/Kolkata');

// Prevent HTML error leakage in JSON APIs
ini_set('display_errors', '0');
error_reporting(E_ALL);

define('RS_ROOT_DIR', dirname(__DIR__, 2));
define('RS_UPLOAD_DIR', RS_ROOT_DIR . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'equipment');
define('RS_UPLOAD_REL_PREFIX', 'uploads/equipment/');

// Configurable Business Policies
define('RS_LATE_FEE_MULTIPLIER', 1.0); // 1.0x daily rental rate per overdue day per unit
define('RS_BOOKING_REF_PREFIX', 'RS');
define('RS_PAYMENT_REF_PREFIX', 'PAY');
define('RS_RETURN_REF_PREFIX', 'RET');
define('RS_MAX_UPLOAD_BYTES', 5 * 1024 * 1024); // 5 MB

// Login Throttling Policy
define('RS_LOGIN_MAX_ATTEMPTS', 5);
define('RS_LOGIN_LOCKOUT_MINUTES', 15);

require_once __DIR__ . '/database.php';
require_once dirname(__DIR__) . '/helpers/response.php';
require_once dirname(__DIR__) . '/helpers/validation.php';

function rs_is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower($_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    return isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443;
}

function rs_start_session(): void
{
    if (php_sapi_name() === 'cli') {
        return;
    }
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $cookieParams = session_get_cookie_params();
    session_name('RENTSPHERE_SESSID');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => $cookieParams['domain'] ?? '',
        'secure'   => rs_is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();
}

function rs_set_api_headers(): void
{
    if (php_sapi_name() === 'cli') {
        return;
    }
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: same-origin');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
}

function rs_bootstrap_api(): void
{
    rs_set_api_headers();
    rs_start_session();

    set_exception_handler(function (Throwable $e) {
        // Log internally without leaking SQL/stack traces to clients
        error_log('[RentSphere API Error] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
        rs_json_error('An internal server error occurred. Please try again later.', 500);
    });
}
