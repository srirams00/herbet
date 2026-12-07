<?php
/**
 * RentSphere - Administrator Session Authorization Middleware
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

function rs_current_admin(): ?array
{
    rs_start_session();
    if (empty($_SESSION['role']) || $_SESSION['role'] !== 'admin' || empty($_SESSION['admin_id'])) {
        return null;
    }

    $pdo = rs_db();
    $stmt = $pdo->prepare(
        'SELECT id, name, email, account_status, created_at
         FROM admins WHERE id = :id LIMIT 1'
    );
    $stmt->execute([':id' => (int) $_SESSION['admin_id']]);
    $admin = $stmt->fetch();

    if (!$admin || $admin['account_status'] !== 'Active') {
        unset($_SESSION['admin_id'], $_SESSION['role']);
        return null;
    }

    return $admin;
}

function rs_require_admin(): array
{
    $admin = rs_current_admin();
    if (!$admin) {
        rs_json_error('Administrator authentication is required.', 401);
    }
    return $admin;
}
