<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST', 'DELETE');
rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();
$idParam = rs_clean_str($data['id'] ?? '', 40);
$mode = rs_clean_str($data['mode'] ?? 'deactivate', 20);

if ($idParam === '') {
    rs_json_error('Equipment ID is required.', 422);
}

$pdo = rs_db();
$eqStmt = $pdo->prepare('SELECT * FROM equipment WHERE asset_code = :code OR id = :num_id LIMIT 1');
$eqStmt->execute([
    ':code'   => $idParam,
    ':num_id' => ctype_digit($idParam) ? (int) $idParam : 0,
]);
$existing = $eqStmt->fetch();
if (!$existing) {
    rs_json_error('Equipment not found.', 404);
}

$eqDbId = (int) $existing['id'];

if ($mode === 'delete') {
    $bkStmt = $pdo->prepare('SELECT COUNT(*) FROM bookings WHERE equipment_id = :eid');
    $bkStmt->execute([':eid' => $eqDbId]);
    if ((int) $bkStmt->fetchColumn() > 0) {
        rs_json_error('Cannot permanently delete equipment with booking history. Deactivate it instead to preserve rental records.', 409);
    }
    $del = $pdo->prepare('DELETE FROM equipment WHERE id = :id');
    $del->execute([':id' => $eqDbId]);
    rs_json_success(true, 'Equipment permanently deleted.');
}

// Toggle Inactive / Available (prevent deactivation only if open rentals? Allow deactivation to stop new bookings while preserving existing ones!)
$nextStatus = $existing['status'] === 'Inactive' ? 'Available' : 'Inactive';
$upd = $pdo->prepare('UPDATE equipment SET status = :st WHERE id = :id');
$upd->execute([':st' => $nextStatus, ':id' => $eqDbId]);

rs_json_success([
    'id'                 => $existing['asset_code'],
    'availabilityStatus' => $nextStatus,
], "Equipment marked as {$nextStatus}.");
