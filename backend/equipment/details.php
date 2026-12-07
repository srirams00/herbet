<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');

$idParam = rs_clean_str($_GET['id'] ?? '', 40);
if ($idParam === '') {
    rs_json_error('Equipment ID is required.', 400);
}

$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

$stmt = $pdo->prepare(
    "SELECT e.*, c.name AS category_name
     FROM equipment e
     INNER JOIN categories c ON c.id = e.category_id
     WHERE e.asset_code = :code OR e.id = :num_id
     LIMIT 1"
);
$stmt->execute([
    ':code'   => $idParam,
    ':num_id' => ctype_digit($idParam) ? (int) $idParam : 0,
]);
$row = $stmt->fetch();

if (!$row) {
    rs_json_error('Equipment item not found.', 404);
}

$eqDbId = (int) $row['id'];
$today = rs_today_ymd();
$availToday = $row['status'] === 'Available'
    ? rs_calculate_period_availability($pdo, $eqDbId, (int) $row['total_quantity'], $today, $today)['available_units']
    : 0;

$imgStmt = $pdo->prepare('SELECT image_url FROM equipment_images WHERE equipment_id = :eid ORDER BY sort_order ASC, id ASC');
$imgStmt->execute([':eid' => $eqDbId]);
$gallery = $imgStmt->fetchAll(PDO::FETCH_COLUMN);
if (!$gallery) {
    $gallery = [$row['image']];
}

$specs = json_decode((string) ($row['specifications'] ?? ''), true);
if (!is_array($specs)) {
    $specs = [];
}

$equipment = [
    'db_id'              => $eqDbId,
    'id'                 => $row['asset_code'],
    'assetCode'          => $row['asset_code'],
    'name'               => $row['name'],
    'categoryId'         => (int) $row['category_id'],
    'categoryName'       => $row['category_name'],
    'pricePerDay'        => (float) $row['rental_price_per_day'],
    'securityDeposit'    => (float) $row['security_deposit'],
    'totalQuantity'      => (int) $row['total_quantity'],
    'availableToday'     => $availToday,
    'condition'          => $row['equipment_condition'],
    'availabilityStatus' => $row['status'],
    'featured'           => (bool) $row['featured'],
    'image'              => $row['image'],
    'gallery'            => $gallery,
    'shortDescription'   => $row['short_description'],
    'description'        => $row['description'],
    'specs'              => $specs,
    'terms'              => $row['terms'] ?? '',
];

$relStmt = $pdo->prepare(
    "SELECT e.*, c.name AS category_name
     FROM equipment e
     INNER JOIN categories c ON c.id = e.category_id
     WHERE e.id != :eid AND e.status != 'Inactive'
     ORDER BY (e.category_id = :cid) DESC, e.featured DESC, e.id ASC
     LIMIT 3"
);
$relStmt->execute([':eid' => $eqDbId, ':cid' => (int) $row['category_id']]);
$relatedRows = $relStmt->fetchAll();

$related = array_map(static function ($r) use ($pdo, $today) {
    $rAvail = $r['status'] === 'Available'
        ? rs_calculate_period_availability($pdo, (int) $r['id'], (int) $r['total_quantity'], $today, $today)['available_units']
        : 0;
    return [
        'db_id'              => (int) $r['id'],
        'id'                 => $r['asset_code'],
        'name'               => $r['name'],
        'categoryId'         => (int) $r['category_id'],
        'categoryName'       => $r['category_name'],
        'pricePerDay'        => (float) $r['rental_price_per_day'],
        'securityDeposit'    => (float) $r['security_deposit'],
        'totalQuantity'      => (int) $r['total_quantity'],
        'availableToday'     => $rAvail,
        'condition'          => $r['equipment_condition'],
        'availabilityStatus' => $r['status'],
        'image'              => $r['image'],
        'shortDescription'   => $r['short_description'],
        'description'        => $r['description'],
    ];
}, $relatedRows);

rs_json_success(['equipment' => $equipment, 'related' => $related], 'Equipment details retrieved.');
