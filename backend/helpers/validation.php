<?php
/**
 * RentSphere - Server-Side Input Validation Helpers
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

function rs_get_request_data(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($contentType, 'application/json') !== false) {
        $raw = file_get_contents('php://input');
        if ($raw === '' || $raw === false) {
            return [];
        }
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            rs_json_error('Invalid JSON request payload.', 400);
        }
        return $decoded;
    }
    return $_POST;
}

function rs_clean_str($val, int $maxLen = 255): string
{
    $str = trim((string) ($val ?? ''));
    if ($maxLen > 0 && mb_strlen($str, 'UTF-8') > $maxLen) {
        $str = mb_substr($str, 0, $maxLen, 'UTF-8');
    }
    return $str;
}

function rs_is_valid_email(string $email): bool
{
    return $email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function rs_is_valid_phone(string $phone): bool
{
    $digits = preg_replace('/\D+/', '', $phone);
    $len = strlen($digits);
    return $len >= 10 && $len <= 15;
}

function rs_is_valid_date(string $ymd): bool
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $ymd)) {
        return false;
    }
    [$y, $m, $d] = array_map('intval', explode('-', $ymd));
    return checkdate($m, $d, $y);
}

function rs_today_ymd(): string
{
    return (new DateTimeImmutable('today'))->format('Y-m-d');
}

function rs_parse_positive_int($val): ?int
{
    if ($val === null || $val === '' || is_bool($val)) {
        return null;
    }
    if (is_int($val)) {
        return $val > 0 ? $val : null;
    }
    if (is_string($val) && ctype_digit($val)) {
        $n = (int) $val;
        return $n > 0 ? $n : null;
    }
    if (is_float($val) && floor($val) === $val && $val > 0) {
        return (int) $val;
    }
    return null;
}

function rs_parse_non_negative_decimal($val): ?float
{
    if ($val === null || $val === '' || is_bool($val) || !is_numeric($val)) {
        return null;
    }
    $num = round((float) $val, 2);
    return $num >= 0 ? $num : null;
}
