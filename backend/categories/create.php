<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST');
rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();
$name        = rs_clean_str($data['name'] ?? '', 120);
$icon        = rs_clean_str($data['icon'] ?? 'icon-powertool', 60);
$description = rs_clean_str($data['description'] ?? '', 1000);
$status      = in_array($data['status'] ?? 'Active', ['Active', 'Inactive'], true) ? $data['status'] : 'Active';

if (mb_strlen($name, 'UTF-8') < 2) {
    rs_json_error('Category name must be at least 2 characters.', 422, ['name' => 'Category name is required.']);
}

$slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($name)), '-');
if ($slug === '') {
    $slug = 'cat-' . time();
}

$pdo = rs_db();
$dup = $pdo->prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(:name) OR slug = :slug LIMIT 1');
$dup->execute([':name' => $name, ':slug' => $slug]);
if ($dup->fetch()) {
    rs_json_error('A category with this name already exists.', 409);
}

$stmt = $pdo->prepare(
    'INSERT INTO categories (name, slug, icon, description, status) VALUES (:name, :slug, :icon, :description, :status)'
);
$stmt->execute([
    ':name'        => $name,
    ':slug'        => $slug,
    ':icon'        => $icon !== '' ? $icon : 'icon-powertool',
    ':description' => $description,
    ':status'      => $status,
]);

$id = (int) $pdo->lastInsertId();
rs_json_success([
    'id'             => $id,
    'name'           => $name,
    'slug'           => $slug,
    'icon'           => $icon,
    'description'    => $description,
    'status'         => $status,
    'equipmentCount' => 0,
], 'Category created successfully.', 201);
