<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/auth.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');

$admin = rs_current_admin();
$customer = $admin ? null : rs_current_customer();
if (!$admin && !$customer) {
    rs_json_error('Authentication required to view bookings.', 401);
}

$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

// Single booking lookup mode (?id=RS-2026-000001)
$idParam = rs_clean_str($_GET['id'] ?? '', 40);
if ($idParam !== '') {
    $stmt = $pdo->prepare(
        "SELECT b.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
                u.address AS customer_address, u.city AS customer_city, u.account_status AS customer_status,
                e.asset_code AS equipment_asset_code, e.name AS equipment_name, e.image AS equipment_image,
                e.rental_price_per_day AS current_price, e.total_quantity AS equipment_total_qty,
                r.id AS return_db_id, r.return_reference, r.actual_return_date, r.returned_quantity,
                r.equipment_condition AS returned_condition, r.late_days, r.late_fee, r.damage_fee,
                r.refundable_deposit, r.outstanding_due, r.refund_status, r.remarks AS return_remarks
         FROM bookings b
         INNER JOIN users u ON u.id = b.user_id
         INNER JOIN equipment e ON e.id = b.equipment_id
         LEFT JOIN returns r ON r.booking_id = b.id
         WHERE b.booking_reference = :ref OR b.id = :num_id
         LIMIT 1"
    );
    $stmt->execute([
        ':ref'    => $idParam,
        ':num_id' => ctype_digit($idParam) ? (int) $idParam : 0,
    ]);
    $row = $stmt->fetch();
    if (!$row) {
        rs_json_error('Booking record not found.', 404);
    }

    // Ownership verification: customers can only read their own bookings
    if (!$admin && (int) $row['user_id'] !== (int) $customer['id']) {
        rs_json_error('Access denied. You can only view your own bookings.', 403);
    }

    $formattedBooking = rs_format_booking($pdo, $row);
    $paySummary = rs_get_booking_payment_summary($pdo, (int) $row['id'], (float) $row['total_amount'], (float) ($row['outstanding_due'] ?? 0));

    $latestPayment = null;
    if (!empty($paySummary['records'])) {
        $p0 = $paySummary['records'][0];
        $latestPayment = [
            'id'          => $p0['payment_reference'],
            'method'      => $p0['payment_method'],
            'type'        => $p0['payment_type'],
            'amount'      => (float) $p0['amount'],
            'status'      => $p0['payment_status'],
            'paymentDate' => $p0['payment_date'],
            'reference'   => $p0['transaction_reference'] ?? '',
        ];
    }

    $returnRecord = null;
    if (!empty($row['return_db_id'])) {
        $returnRecord = [
            'id'                => $row['return_reference'],
            'actualReturnDate'  => $row['actual_return_date'],
            'returnedQuantity'  => (int) $row['returned_quantity'],
            'condition'         => $row['returned_condition'],
            'lateDays'          => (int) $row['late_days'],
            'lateCharge'        => (float) $row['late_fee'],
            'damageCharge'      => (float) $row['damage_fee'],
            'refundableDeposit' => (float) $row['refundable_deposit'],
            'outstandingDue'    => (float) $row['outstanding_due'],
            'refundStatus'      => $row['refund_status'],
            'notes'             => $row['return_remarks'] ?? '',
        ];
    }

    rs_json_success([
        'booking'      => $formattedBooking,
        'equipment'    => [
            'id'    => $row['equipment_asset_code'],
            'name'  => $row['equipment_name'],
            'image' => $row['equipment_image'],
        ],
        'customer'     => [
            'id'     => (int) $row['user_id'],
            'name'   => $row['customer_name'],
            'email'  => $row['customer_email'],
            'phone'  => $row['customer_phone'],
            'city'   => $row['customer_city'],
            'status' => $row['customer_status'],
        ],
        'payment'      => $latestPayment,
        'payments'     => array_map(static function ($p) {
            return [
                'id'          => $p['payment_reference'],
                'amount'      => (float) $p['amount'],
                'method'      => $p['payment_method'],
                'type'        => $p['payment_type'],
                'status'      => $p['payment_status'],
                'paymentDate' => $p['payment_date'],
                'reference'   => $p['transaction_reference'] ?? '',
            ];
        }, $paySummary['records']),
        'returnRecord' => $returnRecord,
    ], 'Booking details retrieved.');
}

// List mode
$status = rs_clean_str($_GET['status'] ?? 'all', 30);
$search = rs_clean_str($_GET['search'] ?? '', 120);

$sql = "SELECT b.*, u.full_name AS customer_name, e.asset_code AS equipment_asset_code,
               e.name AS equipment_name, r.outstanding_due
        FROM bookings b
        INNER JOIN users u ON u.id = b.user_id
        INNER JOIN equipment e ON e.id = b.equipment_id
        LEFT JOIN returns r ON r.booking_id = b.id
        WHERE 1=1";
$params = [];

if (!$admin) {
    $sql .= ' AND b.user_id = :uid';
    $params[':uid'] = (int) $customer['id'];
} elseif (!empty($_GET['customerId'])) {
    $cid = rs_parse_positive_int($_GET['customerId']);
    if ($cid) {
        $sql .= ' AND b.user_id = :uid';
        $params[':uid'] = $cid;
    }
}

if ($status !== '' && $status !== 'all') {
    $sql .= ' AND b.booking_status = :st';
    $params[':st'] = $status;
}

if ($search !== '') {
    $sql .= ' AND (b.booking_reference LIKE :q1 OR u.full_name LIKE :q2 OR e.name LIKE :q3)';
    $like = '%' . $search . '%';
    $params[':q1'] = $like;
    $params[':q2'] = $like;
    $params[':q3'] = $like;
}

$sql .= ' ORDER BY b.created_at DESC, b.id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$items = array_map(static function ($row) use ($pdo) {
    return rs_format_booking($pdo, $row);
}, $rows);

rs_json_success($items, 'Bookings retrieved.');
