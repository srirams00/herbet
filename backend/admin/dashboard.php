<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');
rs_require_admin();

$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

$today = rs_today_ymd();

// Equipment stats & availability summary
$eqRows = $pdo->query(
    "SELECT e.id, e.category_id, e.total_quantity, e.status, c.name AS category_name
     FROM equipment e
     INNER JOIN categories c ON c.id = e.category_id
     WHERE e.status != 'Inactive' AND c.status = 'Active'"
)->fetchAll();

$totalEquipmentItems = count($eqRows);
$totalEquipmentUnits = 0;
$availableEquipmentUnits = 0;
$catTotals = [];

$allCats = $pdo->query("SELECT id, name FROM categories WHERE status = 'Active' ORDER BY id ASC")->fetchAll();
foreach ($allCats as $c) {
    $catTotals[(int) $c['id']] = ['name' => $c['name'], 'total' => 0, 'available' => 0];
}

foreach ($eqRows as $eq) {
    $qty = (int) $eq['total_quantity'];
    $avail = $eq['status'] === 'Available'
        ? rs_calculate_period_availability($pdo, (int) $eq['id'], $qty, $today, $today)['available_units']
        : 0;
    $totalEquipmentUnits += $qty;
    $availableEquipmentUnits += $avail;
    $cid = (int) $eq['category_id'];
    if (isset($catTotals[$cid])) {
        $catTotals[$cid]['total'] += $qty;
        $catTotals[$cid]['available'] += $avail;
    }
}

// Booking status counts
$statusStmt = $pdo->query('SELECT booking_status, COUNT(*) AS cnt FROM bookings GROUP BY booking_status');
$statusDist = [
    'Pending'   => 0,
    'Approved'  => 0,
    'Rejected'  => 0,
    'Active'    => 0,
    'Returned'  => 0,
    'Overdue'   => 0,
    'Cancelled' => 0,
];
foreach ($statusStmt->fetchAll() as $sr) {
    $statusDist[$sr['booking_status']] = (int) $sr['cnt'];
}

$registeredCustomers = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();

// Actual Rental Revenue (exclude refundable security deposits)
$revRows = $pdo->query(
    "SELECT p.amount, p.payment_type, p.payment_date, b.rental_amount
     FROM payments p
     INNER JOIN bookings b ON b.id = p.booking_id
     WHERE p.payment_status = 'Paid' AND p.payment_type NOT IN ('Security Deposit', 'Refund')"
)->fetchAll();

$totalRevenue = 0.0;
$monthlyMap = [];
foreach ($revRows as $rr) {
    $amt = (float) $rr['amount'];
    $rentalAmt = (float) $rr['rental_amount'];
    $earned = $rr['payment_type'] === 'Combined' ? min($amt, $rentalAmt) : $amt;
    $totalRevenue += $earned;
    $ym = substr((string) $rr['payment_date'], 0, 7);
    $monthlyMap[$ym] = ($monthlyMap[$ym] ?? 0.0) + $earned;
}

ksort($monthlyMap);
$monthlyRevenue = [];
foreach (array_slice($monthlyMap, -6, 6, true) as $month => $amount) {
    $monthlyRevenue[] = ['month' => $month, 'amount' => round($amount, 2)];
}

// Recent bookings
$recStmt = $pdo->query(
    "SELECT b.*, u.full_name AS customer_name, e.asset_code AS equipment_asset_code,
            e.name AS equipment_name, r.outstanding_due
     FROM bookings b
     INNER JOIN users u ON u.id = b.user_id
     INNER JOIN equipment e ON e.id = b.equipment_id
     LEFT JOIN returns r ON r.booking_id = b.id
     ORDER BY b.created_at DESC, b.id DESC
     LIMIT 6"
);
$recentBookings = array_map(static function ($row) use ($pdo) {
    return rs_format_booking($pdo, $row);
}, $recStmt->fetchAll());

rs_json_success([
    'stats' => [
        'totalEquipmentItems'     => $totalEquipmentItems,
        'totalEquipmentUnits'     => $totalEquipmentUnits,
        'availableEquipmentUnits' => $availableEquipmentUnits,
        'activeRentals'           => $statusDist['Active'],
        'pendingRequests'         => $statusDist['Pending'],
        'approvedBookings'        => $statusDist['Approved'],
        'registeredCustomers'     => $registeredCustomers,
        'overdueRentals'          => $statusDist['Overdue'],
        'totalRevenue'            => round($totalRevenue, 2),
    ],
    'bookingStatusDistribution' => $statusDist,
    'monthlyRevenue'            => $monthlyRevenue,
    'categoryAvailability'      => array_values($catTotals),
    'recentBookings'            => $recentBookings,
], 'Admin dashboard summary retrieved.');
