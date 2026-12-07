<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');
rs_require_admin();

$search = rs_clean_str($_GET['search'] ?? '', 120);
$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

$sql = "SELECT r.*, b.booking_reference, b.end_date AS expected_return_date, b.security_deposit,
               u.full_name AS customer_name, e.asset_code AS equipment_asset_code, e.name AS equipment_name
        FROM returns r
        INNER JOIN bookings b ON b.id = r.booking_id
        INNER JOIN users u ON u.id = b.user_id
        INNER JOIN equipment e ON e.id = b.equipment_id
        WHERE 1=1";
$params = [];

if ($search !== '') {
    $sql .= ' AND (r.return_reference LIKE :q1 OR b.booking_reference LIKE :q2 OR u.full_name LIKE :q3 OR e.name LIKE :q4)';
    $like = '%' . $search . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
    $params[':q4'] = $like;
}

$sql .= ' ORDER BY r.actual_return_date DESC, r.id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$items = array_map(static function ($r) {
    return [
        'db_id'              => (int) $r['id'],
        'id'                 => $r['return_reference'],
        'bookingId'          => $r['booking_reference'],
        'equipmentId'        => $r['equipment_asset_code'],
        'equipmentName'      => $r['equipment_name'],
        'customerName'       => $r['customer_name'],
        'expectedReturnDate' => $r['expected_return_date'],
        'actualReturnDate'   => $r['actual_return_date'],
        'returnedQuantity'   => (int) $r['returned_quantity'],
        'condition'          => $r['equipment_condition'],
        'lateDays'           => (int) $r['late_days'],
        'lateCharge'         => (float) $r['late_fee'],
        'damageCharge'       => (float) $r['damage_fee'],
        'securityDeposit'    => (float) $r['security_deposit'],
        'refundableDeposit'  => (float) $r['refundable_deposit'],
        'outstandingDue'     => (float) $r['outstanding_due'],
        'refundStatus'       => $r['refund_status'],
        'notes'              => $r['remarks'] ?? '',
    ];
}, $rows);

rs_json_success($items, 'Returns retrieved.');
