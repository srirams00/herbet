<?php
/**
 * RentSphere - Customer Session Authentication & Login Throttling Middleware
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

function rs_get_client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'), 0, 45);
}

function rs_check_login_throttle(PDO $pdo, string $email, string $role): void
{
    $ip = rs_get_client_ip();
    $cutoff = (new DateTimeImmutable('-' . RS_LOGIN_LOCKOUT_MINUTES . ' minutes'))->format('Y-m-d H:i:s');

    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM login_attempts
         WHERE email = :email AND ip_address = :ip AND role = :role AND attempted_at >= :cutoff'
    );
    $stmt->execute([
        ':email'  => $email,
        ':ip'     => $ip,
        ':role'   => $role,
        ':cutoff' => $cutoff,
    ]);

    $count = (int) $stmt->fetchColumn();
    if ($count >= RS_LOGIN_MAX_ATTEMPTS) {
        rs_json_error(
            'Too many failed login attempts. Please wait ' . RS_LOGIN_LOCKOUT_MINUTES . ' minutes before trying again.',
            429
        );
    }
}

function rs_record_failed_login(PDO $pdo, string $email, string $role): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO login_attempts (email, ip_address, role, attempted_at) VALUES (:email, :ip, :role, NOW())'
    );
    $stmt->execute([
        ':email' => $email,
        ':ip'    => rs_get_client_ip(),
        ':role'  => $role,
    ]);
}

function rs_clear_login_attempts(PDO $pdo, string $email, string $role): void
{
    $stmt = $pdo->prepare(
        'DELETE FROM login_attempts WHERE email = :email AND ip_address = :ip AND role = :role'
    );
    $stmt->execute([
        ':email' => $email,
        ':ip'    => rs_get_client_ip(),
        ':role'  => $role,
    ]);
}

function rs_current_customer(): ?array
{
    rs_start_session();
    if (empty($_SESSION['role']) || $_SESSION['role'] !== 'customer' || empty($_SESSION['user_id'])) {
        return null;
    }

    $pdo = rs_db();
    $stmt = $pdo->prepare(
        'SELECT id, full_name, email, phone, address, city, account_status, created_at
         FROM users WHERE id = :id LIMIT 1'
    );
    $stmt->execute([':id' => (int) $_SESSION['user_id']]);
    $user = $stmt->fetch();

    if (!$user || $user['account_status'] !== 'Active') {
        unset($_SESSION['user_id'], $_SESSION['role']);
        return null;
    }

    return $user;
}

function rs_require_customer(): array
{
    $customer = rs_current_customer();
    if (!$customer) {
        rs_json_error('Customer authentication is required.', 401);
    }
    return $customer;
}
