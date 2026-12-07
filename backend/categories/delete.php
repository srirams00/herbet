<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST', 'DELETE');
rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();
$id = rs_parse_positive_int($data['id'] ?? null);
$mode = rs_clean_str($data['mode'] ?? 'delete', 20);

if (!$id) {
    rs_json_error('Valid category ID is required.', 422);
}

$pdo = rs_db();
$catStmt = $pdo->prepare('SELECT * FROM categories WHERE id = :id LIMIT 1');
$catStmt->execute([':id' => $id]);
$cat = $catStmt->fetch();
if (!$cat) {
    rs_json_error('Category not found.', 404);
}

if ($mode === 'deactivate') {
    $newStatus = $cat['status'] === 'Active' ? 'Inactive' : 'Active';
    $upd = $pdo->prepare('UPDATE categories SET status = :st WHERE id = :id');
    $upd->execute([':st' => $newStatus, ':id' => $id]);
    rs_json_success(['id' => $id, 'status' => $newStatus], "Category marked as {$newStatus}.");
}

$inUseStmt = $pdo->prepare('SELECT COUNT(*) FROM equipment WHERE category_id = :id');
$inUseStmt->execute([':id' => $id]);
if ((int) $inUseStmt->fetchColumn() > 0) {
    rs_json_error('Cannot delete category while equipment items are assigned to it. Reassign equipment or deactivate the category instead.', 409);
}

$del = $pdo->prepare('DELETE FROM categories WHERE id = :id');
$del->execute([':id' => $id]);

rs_json_success(true, 'Category deleted.');
