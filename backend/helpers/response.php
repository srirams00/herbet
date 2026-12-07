<?php
/**
 * RentSphere - Consistent JSON Response & Safe Output Helpers
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

function rs_json_success($data = null, string $message = 'Success', int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function rs_json_error(string $message = 'Request failed', int $statusCode = 400, array $errors = [], $data = null): void
{
    http_response_code($statusCode);
    $payload = [
        'success' => false,
        'message' => $message,
        'errors'  => (object) $errors,
    ];
    if ($data !== null) {
        $payload['data'] = $data;
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function rs_require_method(string ...$allowed): string
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (!in_array($method, $allowed, true)) {
        rs_json_error('Unsupported request method.', 405);
    }
    return $method;
}

/**
 * Mitigate CSV / spreadsheet formula injection when exporting user-supplied text.
 */
function rs_csv_safe_cell($value): string
{
    $str = (string) ($value ?? '');
    if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str)) {
        return "'" . $str;
    }
    return $str;
}
