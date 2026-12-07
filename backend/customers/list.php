<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';

rs_bootstrap_api();
rs_require_method('GET');
rs_require_admin();

$search = rs_clean_str($_GET['search'] ?? '', 120);
$status = rs_clean_str($_GET['status'] ?? 'all', 20);

$pdo = rs_db();
$sql = "SELECT u.id, u.full_name, u.email, u.phone, u.address, u.city, u.account_status, u.created_at,
               COUNT(DISTINCT b.id) AS booking_count,
               COALESCE(SUM(CASE WHEN p.payment_status = 'Paid' AND p.payment_type != 'Refund' THEN p.amount ELSE 0 END), 0) AS total_paid
        FROM users u
        LEFT JOIN bookings b ON b.user_id = u.id
        LEFT JOIN payments p ON p.booking_id = b.id
        WHERE 1=1";
$params = [];

if ($status !== '' && $status !== 'all') {
    $sql .= ' AND u.account_status = :st';
    $params[':st'] = $status;
}
if ($search !== '') {
    $sql .= ' AND (u.full_name LIKE :q1 OR u.email LIKE :q2 OR u.city LIKE :q3 OR CAST(u.id AS CHAR) LIKE :q4)';
    $like = '%' . $search . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
    $params[':q4'] = $like;
}

$sql .= ' GROUP BY u.id ORDER BY u.id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$items = array_map(static function ($r) {
    return [
        'id'               => (int) $r['id'],
        'name'             => $r['full_name'],
        'email'            => $r['email'],
        'phone'            => $r['phone'],
        'address'          => $r['address'],
        'city'             => $r['city'],
        'status'           => $r['account_status'],
        'registrationDate' => substr((string) $r['created_at'], 0, 10),
        'bookingCount'     => (int) $r['booking_count'],
        'totalSpent'       => (float) $r['total_paid'],
    ];
}, $rows);

rs_json_success($items, 'Customers retrieved.');
