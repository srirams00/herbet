<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('POST', 'PUT', 'PATCH');
rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();
$id = rs_parse_positive_int($data['id'] ?? null);
if (!$id) {
    rs_json_error('Valid category ID is required.', 422);
}

$pdo = rs_db();
$existingStmt = $pdo->prepare('SELECT * FROM categories WHERE id = :id LIMIT 1');
$existingStmt->execute([':id' => $id]);
$existing = $existingStmt->fetch();
if (!$existing) {
    rs_json_error('Category not found.', 404);
}

$name        = rs_clean_str($data['name'] ?? $existing['name'], 120);
$icon        = rs_clean_str($data['icon'] ?? $existing['icon'], 60);
$description = rs_clean_str($data['description'] ?? $existing['description'], 1000);
$status      = in_array($data['status'] ?? $existing['status'], ['Active', 'Inactive'], true)
    ? ($data['status'] ?? $existing['status'])
    : $existing['status'];

if (mb_strlen($name, 'UTF-8') < 2) {
    rs_json_error('Category name must be at least 2 characters.', 422);
}

$slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($name)), '-');
if ($slug === '') {
    $slug = $existing['slug'];
}

$dup = $pdo->prepare('SELECT id FROM categories WHERE (LOWER(name) = LOWER(:name) OR slug = :slug) AND id != :id LIMIT 1');
$dup->execute([':name' => $name, ':slug' => $slug, ':id' => $id]);
if ($dup->fetch()) {
    rs_json_error('Another category with this name already exists.', 409);
}

$stmt = $pdo->prepare(
    'UPDATE categories SET name = :name, slug = :slug, icon = :icon, description = :description, status = :status WHERE id = :id'
);
$stmt->execute([
    ':name'        => $name,
    ':slug'        => $slug,
    ':icon'        => $icon,
    ':description' => $description,
    ':status'      => $status,
    ':id'          => $id,
]);

rs_json_success([
    'id'          => $id,
    'name'        => $name,
    'slug'        => $slug,
    'icon'        => $icon,
    'description' => $description,
    'status'      => $status,
], 'Category updated successfully.');
