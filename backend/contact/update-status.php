<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST', 'PATCH');
rs_require_admin();
rs_require_csrf();

$data   = rs_get_request_data();
$id     = rs_parse_positive_int($data['id'] ?? null);
$status = rs_clean_str($data['status'] ?? 'Resolved', 30);
$notes  = rs_clean_str($data['adminNotes'] ?? '', 1000);

if (!$id || !in_array($status, ['New', 'In Progress', 'Resolved'], true)) {
    rs_json_error('Valid enquiry ID and status are required.', 422);
}

$pdo = rs_db();
$upd = $pdo->prepare('UPDATE contact_messages SET status = :st, admin_notes = :notes WHERE id = :id');
$upd->execute([':st' => $status, ':notes' => $notes, ':id' => $id]);

if ($upd->rowCount() === 0) {
    $chk = $pdo->prepare('SELECT id FROM contact_messages WHERE id = :id');
    $chk->execute([':id' => $id]);
    if (!$chk->fetch()) {
        rs_json_error('Enquiry not found.', 404);
    }
}

rs_json_success(['id' => $id, 'status' => $status], "Enquiry #{$id} marked as {$status}.");
