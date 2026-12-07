<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');
rs_require_admin();

$search    = rs_clean_str($_GET['search'] ?? '', 120);
$status    = rs_clean_str($_GET['status'] ?? 'all', 30);
$bookingId = rs_clean_str($_GET['bookingId'] ?? '', 40);

$pdo = rs_db();
$sql = "SELECT p.*, b.booking_reference, b.rental_amount, b.security_deposit, b.total_amount AS booking_total,
               u.id AS customer_id, u.full_name AS customer_name
        FROM payments p
        INNER JOIN bookings b ON b.id = p.booking_id
        INNER JOIN users u ON u.id = b.user_id
        WHERE 1=1";
$params = [];

if ($status !== '' && $status !== 'all') {
    $sql .= ' AND p.payment_status = :st';
    $params[':st'] = $status;
}
if ($bookingId !== '') {
    $sql .= ' AND (b.booking_reference = :bref OR b.id = :bid)';
    $params[':bref'] = $bookingId;
    $params[':bid']  = ctype_digit($bookingId) ? (int) $bookingId : 0;
}
if ($search !== '') {
    $sql .= ' AND (p.payment_reference LIKE :q1 OR b.booking_reference LIKE :q2 OR u.full_name LIKE :q3 OR p.transaction_reference LIKE :q4)';
    $like = '%' . $search . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
    $params[':q4'] = $like;
}

$sql .= ' ORDER BY p.payment_date DESC, p.id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$items = array_map(static function ($r) use ($pdo) {
    $summary = rs_get_booking_payment_summary($pdo, (int) $r['booking_id'], (float) $r['booking_total']);
    return [
        'db_id'           => (int) $r['id'],
        'id'              => $r['payment_reference'],
        'bookingId'       => $r['booking_reference'],
        'customerId'      => (int) $r['customer_id'],
        'customerName'    => $r['customer_name'],
        'amount'          => (float) $r['amount'],
        'rentalAmount'    => (float) $r['rental_amount'],
        'securityDeposit' => (float) $r['security_deposit'],
        'totalAmount'     => (float) $r['booking_total'],
        'balanceDue'      => $summary['balance_due'],
        'method'          => $r['payment_method'],
        'type'            => $r['payment_type'],
        'status'          => $r['payment_status'],
        'paymentDate'     => $r['payment_date'],
        'reference'       => $r['transaction_reference'] ?? '',
        'notes'           => $r['notes'] ?? '',
    ];
}, $rows);

rs_json_success($items, 'Payments retrieved.');
