<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('GET');
rs_require_admin();

$status = rs_clean_str($_GET['status'] ?? 'all', 30);
$pdo = rs_db();

$sql = 'SELECT * FROM contact_messages WHERE 1=1';
$params = [];
if ($status !== '' && $status !== 'all') {
    $sql .= ' AND status = :st';
    $params[':st'] = $status;
}
$sql .= ' ORDER BY created_at DESC, id DESC';

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$items = array_map(static function ($r) {
    return [
        'id'         => (int) $r['id'],
        'name'       => $r['name'],
        'email'      => $r['email'],
        'phone'      => $r['phone'],
        'subject'    => $r['subject'],
        'message'    => $r['message'],
        'status'     => $r['status'],
        'adminNotes' => $r['admin_notes'] ?? '',
        'createdAt'  => substr((string) $r['created_at'], 0, 10),
    ];
}, $rows);

rs_json_success($items, 'Contact enquiries retrieved.');
