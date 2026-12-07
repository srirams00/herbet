<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/helpers/upload.php';

rs_bootstrap_api();
rs_require_method('POST');
rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();

$name        = rs_clean_str($data['name'] ?? '', 180);
$categoryId  = rs_parse_positive_int($data['categoryId'] ?? $data['category_id'] ?? null);
$price       = rs_parse_non_negative_decimal($data['pricePerDay'] ?? $data['rental_price_per_day'] ?? null);
$deposit     = rs_parse_non_negative_decimal($data['securityDeposit'] ?? $data['security_deposit'] ?? 0);
$qty         = rs_parse_positive_int($data['totalQuantity'] ?? $data['total_quantity'] ?? null);
$condition   = rs_clean_str($data['condition'] ?? $data['equipment_condition'] ?? 'Excellent', 40);
$status      = rs_clean_str($data['availabilityStatus'] ?? $data['status'] ?? 'Available', 40);
$description = rs_clean_str($data['description'] ?? '', 4000);
$terms       = rs_clean_str($data['terms'] ?? 'Standard RentSphere equipment rental terms apply. Valid ID required at pickup.', 2000);
$featured    = !empty($data['featured']) ? 1 : 0;

$errors = [];
if (mb_strlen($name, 'UTF-8') < 2) {
    $errors['name'] = 'Equipment name is required.';
}
if (!$categoryId) {
    $errors['categoryId'] = 'Valid category is required.';
}
if ($price === null || $price <= 0) {
    $errors['pricePerDay'] = 'Daily rental price must be greater than zero.';
}
if ($deposit === null) {
    $errors['securityDeposit'] = 'Security deposit must be zero or greater.';
}
if (!$qty) {
    $errors['totalQuantity'] = 'Total quantity must be a positive integer.';
}
if (mb_strlen($description, 'UTF-8') < 5) {
    $errors['description'] = 'Please provide an equipment description.';
}
if (!in_array($condition, ['Excellent', 'Good', 'Fair', 'Needs Inspection'], true)) {
    $condition = 'Excellent';
}
if (!in_array($status, ['Available', 'Unavailable', 'Maintenance', 'Inactive'], true)) {
    $status = 'Available';
}

if ($errors) {
    rs_json_error('Please fix equipment validation errors.', 422, $errors);
}

$pdo = rs_db();
$catStmt = $pdo->prepare('SELECT id, name FROM categories WHERE id = :id LIMIT 1');
$catStmt->execute([':id' => $categoryId]);
$cat = $catStmt->fetch();
if (!$cat) {
    rs_json_error('Selected category does not exist.', 422);
}

// Handle optional multipart image upload
$imagePath = 'assets/images/eq-makita-drill.svg';
if (!empty($_FILES['imageFile'])) {
    $up = rs_handle_equipment_image_upload($_FILES['imageFile']);
    if (!$up['success']) {
        rs_json_error($up['message'], 422);
    }
    if ($up['path'] !== null) {
        $imagePath = $up['path'];
    }
} elseif (!empty($data['image']) && rs_is_safe_image_path((string) $data['image'])) {
    $imagePath = trim((string) $data['image']);
}

$specsRaw = $data['specs'] ?? [];
if (is_string($specsRaw)) {
    $decoded = json_decode($specsRaw, true);
    $specsRaw = is_array($decoded) ? $decoded : [];
}
$specsJson = json_encode(is_array($specsRaw) ? $specsRaw : [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

// Generate next asset code EQ-XXX
$maxStmt = $pdo->query("SELECT asset_code FROM equipment WHERE asset_code LIKE 'EQ-%' ORDER BY id DESC LIMIT 1");
$lastCode = $maxStmt->fetchColumn();
$nextNum = 101;
if ($lastCode && preg_match('/(\d+)$/', (string) $lastCode, $m)) {
    $nextNum = max(101, (int) $m[1] + 1);
}
$assetCode = 'EQ-' . $nextNum;

$shortDesc = mb_substr($description, 0, 140, 'UTF-8');

$ins = $pdo->prepare(
    'INSERT INTO equipment
     (asset_code, category_id, name, short_description, description, specifications, terms,
      rental_price_per_day, security_deposit, total_quantity, equipment_condition, image, featured, status)
     VALUES
     (:code, :cat_id, :name, :short_desc, :desc, :specs, :terms,
      :price, :deposit, :qty, :cond, :img, :featured, :status)'
);
$ins->execute([
    ':code'       => $assetCode,
    ':cat_id'     => $categoryId,
    ':name'       => $name,
    ':short_desc' => $shortDesc,
    ':desc'       => $description,
    ':specs'      => $specsJson,
    ':terms'      => $terms,
    ':price'      => $price,
    ':deposit'    => $deposit,
    ':qty'        => $qty,
    ':cond'       => $condition,
    ':img'        => $imagePath,
    ':featured'   => $featured,
    ':status'     => $status,
]);

$eqDbId = (int) $pdo->lastInsertId();
$imgIns = $pdo->prepare('INSERT INTO equipment_images (equipment_id, image_url, sort_order) VALUES (:eid, :url, 1)');
$imgIns->execute([':eid' => $eqDbId, ':url' => $imagePath]);

rs_json_success([
    'db_id'              => $eqDbId,
    'id'                 => $assetCode,
    'name'               => $name,
    'categoryId'         => $categoryId,
    'categoryName'       => $cat['name'],
    'pricePerDay'        => $price,
    'securityDeposit'    => $deposit,
    'totalQuantity'      => $qty,
    'availableToday'     => $status === 'Available' ? $qty : 0,
    'condition'          => $condition,
    'availabilityStatus' => $status,
    'image'              => $imagePath,
], 'Equipment added to catalog.', 201);
