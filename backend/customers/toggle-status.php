<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST');
rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();
$targetId = rs_parse_positive_int($data['id'] ?? null);
if (!$targetId) {
    rs_json_error('Valid customer ID is required.', 422);
}

$pdo = rs_db();
$stmt = $pdo->prepare('SELECT id, full_name, account_status FROM users WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $targetId]);
$user = $stmt->fetch();
if (!$user) {
    rs_json_error('Customer not found.', 404);
}

$nextStatus = $user['account_status'] === 'Active' ? 'Inactive' : 'Active';
$upd = $pdo->prepare('UPDATE users SET account_status = :st WHERE id = :id');
$upd->execute([':st' => $nextStatus, ':id' => $targetId]);

rs_json_success([
    'id'     => $targetId,
    'status' => $nextStatus,
], 'Customer account ' . ($nextStatus === 'Active' ? 'activated.' : 'deactivated.'));
