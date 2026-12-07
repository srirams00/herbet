<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');

$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

$includeInactive = !empty($_GET['includeInactive']) && rs_current_admin() !== null;
$search       = rs_clean_str($_GET['search'] ?? '', 160);
$categoryId   = rs_clean_str($_GET['categoryId'] ?? 'all', 30);
$minPrice     = isset($_GET['minPrice']) && $_GET['minPrice'] !== '' ? rs_parse_non_negative_decimal($_GET['minPrice']) : null;
$maxPrice     = isset($_GET['maxPrice']) && $_GET['maxPrice'] !== '' ? rs_parse_non_negative_decimal($_GET['maxPrice']) : null;
$availability = rs_clean_str($_GET['availability'] ?? 'all', 30);
$sort         = rs_clean_str($_GET['sort'] ?? 'featured', 30);
$featuredOnly = !empty($_GET['featuredOnly']);

$sql = "SELECT e.*, c.name AS category_name, c.status AS category_status
        FROM equipment e
        INNER JOIN categories c ON c.id = e.category_id
        WHERE 1=1";
$params = [];

if (!$includeInactive) {
    $sql .= " AND e.status != 'Inactive' AND c.status = 'Active'";
}
if ($search !== '') {
    $sql .= ' AND (e.name LIKE :q1 OR e.asset_code LIKE :q2 OR e.short_description LIKE :q3 OR c.name LIKE :q4)';
    $like = '%' . $search . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
    $params[':q4'] = $like;
}
if ($categoryId !== '' && $categoryId !== 'all') {
    $catInt = rs_parse_positive_int($categoryId);
    if ($catInt !== null) {
        $sql .= ' AND e.category_id = :cat_id';
        $params[':cat_id'] = $catInt;
    }
}
if ($minPrice !== null) {
    $sql .= ' AND e.rental_price_per_day >= :min_p';
    $params[':min_p'] = $minPrice;
}
if ($maxPrice !== null) {
    $sql .= ' AND e.rental_price_per_day <= :max_p';
    $params[':max_p'] = $maxPrice;
}
if ($featuredOnly) {
    $sql .= ' AND e.featured = 1';
}

switch ($sort) {
    case 'price-asc':
        $sql .= ' ORDER BY e.rental_price_per_day ASC, e.id ASC';
        break;
    case 'price-desc':
        $sql .= ' ORDER BY e.rental_price_per_day DESC, e.id ASC';
        break;
    case 'name-asc':
        $sql .= ' ORDER BY e.name ASC';
        break;
    default:
        $sql .= ' ORDER BY e.featured DESC, e.id ASC';
}

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$today = rs_today_ymd();
$items = [];

foreach ($rows as $row) {
    $eqDbId = (int) $row['id'];
    $totalQty = (int) $row['total_quantity'];
    if ($row['status'] !== 'Available') {
        $availToday = 0;
    } else {
        $availData = rs_calculate_period_availability($pdo, $eqDbId, $totalQty, $today, $today);
        $availToday = $availData['available_units'];
    }

    if ($availability === 'available' && ($row['status'] !== 'Available' || $availToday <= 0)) {
        continue;
    } elseif ($availability === 'unavailable' && $row['status'] === 'Available' && $availToday > 0) {
        continue;
    } elseif (!in_array($availability, ['all', '', 'available', 'unavailable'], true) && $row['status'] !== $availability) {
        continue;
    }

    $specs = json_decode((string) ($row['specifications'] ?? ''), true);
    if (!is_array($specs)) {
        $specs = [];
    }

    $items[] = [
        'db_id'              => $eqDbId,
        'id'                 => $row['asset_code'],
        'assetCode'          => $row['asset_code'],
        'name'               => $row['name'],
        'categoryId'         => (int) $row['category_id'],
        'categoryName'       => $row['category_name'],
        'pricePerDay'        => (float) $row['rental_price_per_day'],
        'securityDeposit'    => (float) $row['security_deposit'],
        'totalQuantity'      => $totalQty,
        'availableToday'     => $availToday,
        'condition'          => $row['equipment_condition'],
        'availabilityStatus' => $row['status'],
        'featured'           => (bool) $row['featured'],
        'image'              => $row['image'],
        'shortDescription'   => $row['short_description'],
        'description'        => $row['description'],
        'specs'              => $specs,
        'terms'              => $row['terms'] ?? '',
    ];
}

rs_json_success($items, 'Equipment list retrieved.');
