<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('GET');

$pdo = rs_db();
$search = rs_clean_str($_GET['search'] ?? '', 120);
$includeInactive = !empty($_GET['includeInactive']) && rs_current_admin() !== null;

$sql = "SELECT c.id, c.name, c.slug, c.icon, c.description, c.image, c.status,
               COUNT(CASE WHEN e.status != 'Inactive' THEN 1 END) AS equipment_count
        FROM categories c
        LEFT JOIN equipment e ON e.category_id = c.id
        WHERE 1=1";
$params = [];

if (!$includeInactive) {
    $sql .= " AND c.status = 'Active'";
}
if ($search !== '') {
    $sql .= ' AND (c.name LIKE :q1 OR c.description LIKE :q2)';
    $params[':q1'] = '%' . $search . '%';
    $params[':q2'] = '%' . $search . '%';
}

$sql .= ' GROUP BY c.id ORDER BY c.id ASC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$items = array_map(static function ($r) {
    return [
        'id'             => (int) $r['id'],
        'name'           => $r['name'],
        'slug'           => $r['slug'],
        'icon'           => $r['icon'],
        'description'    => $r['description'],
        'image'          => $r['image'],
        'status'         => $r['status'],
        'equipmentCount' => (int) $r['equipment_count'],
    ];
}, $rows);

rs_json_success($items, 'Categories retrieved.');
