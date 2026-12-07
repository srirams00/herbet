<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/helpers/upload.php';
require_once dirname(__DIR__) . '/services/availability.php';

rs_bootstrap_api();
rs_require_method('POST', 'PUT', 'PATCH');
rs_require_admin();
rs_require_csrf();

$data = rs_get_request_data();
$idParam = rs_clean_str($data['id'] ?? '', 40);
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
$name        = rs_clean_str($data['name'] ?? $existing['name'], 180);
$categoryId  = rs_parse_positive_int($data['categoryId'] ?? $data['category_id'] ?? $existing['category_id']);
$price       = isset($data['pricePerDay']) ? rs_parse_non_negative_decimal($data['pricePerDay']) : (float) $existing['rental_price_per_day'];
$deposit     = isset($data['securityDeposit']) ? rs_parse_non_negative_decimal($data['securityDeposit']) : (float) $existing['security_deposit'];
$qty         = isset($data['totalQuantity']) ? (int) $data['totalQuantity'] : (int) $existing['total_quantity'];
$condition   = rs_clean_str($data['condition'] ?? $existing['equipment_condition'], 40);
$status      = rs_clean_str($data['availabilityStatus'] ?? $existing['status'], 40);
$description = rs_clean_str($data['description'] ?? $existing['description'], 4000);

if (mb_strlen($name, 'UTF-8') < 2 || !$categoryId || $price === null || $price <= 0 || $deposit === null || $qty < 0) {
    rs_json_error('Invalid equipment update fields.', 422);
}

// Prevent reducing stock below committed active/approved/overdue bookings
$peakCommitted = rs_get_peak_committed_units($pdo, $eqDbId);
if ($qty < $peakCommitted) {
    rs_json_error(
        "Cannot reduce total stock to {$qty} unit(s): {$peakCommitted} unit(s) are currently committed to approved, active, or overdue rentals.",
        409
    );
}

if (!in_array($condition, ['Excellent', 'Good', 'Fair', 'Needs Inspection'], true)) {
    $condition = $existing['equipment_condition'];
}
if (!in_array($status, ['Available', 'Unavailable', 'Maintenance', 'Inactive'], true)) {
    $status = $existing['status'];
}

$imagePath = $existing['image'];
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

$specsJson = $existing['specifications'];
if (isset($data['specs'])) {
    $specsRaw = $data['specs'];
    if (is_string($specsRaw)) {
        $decoded = json_decode($specsRaw, true);
        $specsRaw = is_array($decoded) ? $decoded : [];
    }
    if (is_array($specsRaw)) {
        $specsJson = json_encode($specsRaw, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}

$shortDesc = mb_substr($description, 0, 140, 'UTF-8');

$upd = $pdo->prepare(
    'UPDATE equipment
     SET category_id = :cat_id, name = :name, short_description = :short_desc, description = :desc,
         specifications = :specs, rental_price_per_day = :price, security_deposit = :deposit,
         total_quantity = :qty, equipment_condition = :cond, image = :img, status = :status
     WHERE id = :id'
);
$upd->execute([
    ':cat_id'     => $categoryId,
    ':name'       => $name,
    ':short_desc' => $shortDesc,
    ':desc'       => $description,
    ':specs'      => $specsJson,
    ':price'      => $price,
    ':deposit'    => $deposit,
    ':qty'        => $qty,
    ':cond'       => $condition,
    ':img'        => $imagePath,
    ':status'     => $status,
    ':id'         => $eqDbId,
]);

if ($imagePath !== $existing['image']) {
    $imgChk = $pdo->prepare('SELECT id FROM equipment_images WHERE equipment_id = :eid AND image_url = :url LIMIT 1');
    $imgChk->execute([':eid' => $eqDbId, ':url' => $imagePath]);
    if (!$imgChk->fetch()) {
        $imgIns = $pdo->prepare('INSERT INTO equipment_images (equipment_id, image_url, sort_order) VALUES (:eid, :url, 0)');
        $imgIns->execute([':eid' => $eqDbId, ':url' => $imagePath]);
    }
}

rs_json_success([
    'db_id'              => $eqDbId,
    'id'                 => $existing['asset_code'],
    'name'               => $name,
    'categoryId'         => $categoryId,
    'pricePerDay'        => $price,
    'securityDeposit'    => $deposit,
    'totalQuantity'      => $qty,
    'condition'          => $condition,
    'availabilityStatus' => $status,
    'image'              => $imagePath,
], 'Equipment updated successfully.');
