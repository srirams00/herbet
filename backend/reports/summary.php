<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('GET');
rs_require_admin();

$type       = rs_clean_str($_GET['type'] ?? 'bookings', 30);
$startDate  = rs_clean_str($_GET['startDate'] ?? '', 10);
$endDate    = rs_clean_str($_GET['endDate'] ?? '', 10);
$categoryId = rs_parse_positive_int($_GET['categoryId'] ?? null);
$format     = strtolower(rs_clean_str($_GET['format'] ?? 'json', 10));

$pdo = rs_db();
rs_sync_overdue_bookings($pdo);

$rows = [];

if ($type === 'daily') {
    $sql = "SELECT DATE(b.created_at) AS date_col,
                   COUNT(*) AS bookings,
                   SUM(b.quantity) AS units,
                   SUM(CASE WHEN b.booking_status NOT IN ('Rejected','Cancelled') THEN b.rental_amount ELSE 0 END) AS rental_revenue
            FROM bookings b
            INNER JOIN equipment e ON e.id = b.equipment_id
            WHERE 1=1";
    $params = [];
    if ($startDate !== '' && rs_is_valid_date($startDate)) {
        $sql .= ' AND DATE(b.created_at) >= :sdate';
        $params[':sdate'] = $startDate;
    }
    if ($endDate !== '' && rs_is_valid_date($endDate)) {
        $sql .= ' AND DATE(b.created_at) <= :edate';
        $params[':edate'] = $endDate;
    }
    if ($categoryId) {
        $sql .= ' AND e.category_id = :cid';
        $params[':cid'] = $categoryId;
    }
    $sql .= ' GROUP BY DATE(b.created_at) ORDER BY date_col DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $r) {
        $rows[] = [
            'date'          => $r['date_col'],
            'bookings'      => (int) $r['bookings'],
            'units'         => (int) $r['units'],
            'rentalRevenue' => (float) $r['rental_revenue'],
        ];
    }
} elseif ($type === 'monthly') {
    $sql = "SELECT DATE_FORMAT(b.start_date, '%Y-%m') AS month_col,
                   COUNT(*) AS total_bookings,
                   SUM(CASE WHEN b.booking_status = 'Returned' THEN 1 ELSE 0 END) AS completed,
                   SUM(CASE WHEN b.booking_status IN ('Active','Overdue') THEN 1 ELSE 0 END) AS active_or_overdue,
                   SUM(CASE WHEN b.booking_status NOT IN ('Rejected','Cancelled') THEN b.rental_amount ELSE 0 END) AS rental_value
            FROM bookings b
            INNER JOIN equipment e ON e.id = b.equipment_id
            WHERE 1=1";
    $params = [];
    if ($startDate !== '' && rs_is_valid_date($startDate)) {
        $sql .= ' AND b.start_date >= :sdate';
        $params[':sdate'] = $startDate;
    }
    if ($endDate !== '' && rs_is_valid_date($endDate)) {
        $sql .= ' AND b.start_date <= :edate';
        $params[':edate'] = $endDate;
    }
    if ($categoryId) {
        $sql .= ' AND e.category_id = :cid';
        $params[':cid'] = $categoryId;
    }
    $sql .= ' GROUP BY month_col ORDER BY month_col DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $r) {
        $rows[] = [
            'month'           => $r['month_col'],
            'totalBookings'   => (int) $r['total_bookings'],
            'completed'       => (int) $r['completed'],
            'activeOrOverdue' => (int) $r['active_or_overdue'],
            'rentalValue'     => (float) $r['rental_value'],
        ];
    }
} elseif ($type === 'usage') {
    $sql = "SELECT e.asset_code, e.name, c.name AS category_name, e.total_quantity,
                   COUNT(b.id) AS booking_count,
                   COALESCE(SUM(b.rental_days * b.quantity), 0) AS total_unit_days,
                   COALESCE(SUM(b.rental_amount), 0) AS revenue
            FROM equipment e
            INNER JOIN categories c ON c.id = e.category_id
            LEFT JOIN bookings b ON b.equipment_id = e.id
              AND b.booking_status NOT IN ('Rejected','Cancelled')";
    $params = [];
    if ($startDate !== '' && rs_is_valid_date($startDate)) {
        $sql .= ' AND b.start_date >= :sdate';
        $params[':sdate'] = $startDate;
    }
    if ($endDate !== '' && rs_is_valid_date($endDate)) {
        $sql .= ' AND b.start_date <= :edate';
        $params[':edate'] = $endDate;
    }
    $sql .= ' WHERE 1=1';
    if ($categoryId) {
        $sql .= ' AND e.category_id = :cid';
        $params[':cid'] = $categoryId;
    }
    $sql .= ' GROUP BY e.id ORDER BY revenue DESC, booking_count DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $r) {
        $rows[] = [
            'equipmentId'   => $r['asset_code'],
            'equipmentName' => $r['name'],
            'category'      => $r['category_name'],
            'totalStock'    => (int) $r['total_quantity'],
            'bookingCount'  => (int) $r['booking_count'],
            'totalUnitDays' => (int) $r['total_unit_days'],
            'revenue'       => (float) $r['revenue'],
        ];
    }
} elseif ($type === 'revenue' || $type === 'payments') {
    $sql = "SELECT p.*, b.booking_reference, b.rental_amount, b.security_deposit, u.full_name AS customer_name
            FROM payments p
            INNER JOIN bookings b ON b.id = p.booking_id
            INNER JOIN users u ON u.id = b.user_id
            INNER JOIN equipment e ON e.id = b.equipment_id
            WHERE 1=1";
    $params = [];
    if ($startDate !== '' && rs_is_valid_date($startDate)) {
        $sql .= ' AND p.payment_date >= :sdate';
        $params[':sdate'] = $startDate;
    }
    if ($endDate !== '' && rs_is_valid_date($endDate)) {
        $sql .= ' AND p.payment_date <= :edate';
        $params[':edate'] = $endDate;
    }
    if ($categoryId) {
        $sql .= ' AND e.category_id = :cid';
        $params[':cid'] = $categoryId;
    }
    $sql .= ' ORDER BY p.payment_date DESC, p.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $r) {
        $rows[] = [
            'paymentId'       => $r['payment_reference'],
            'bookingId'       => $r['booking_reference'],
            'customerName'    => $r['customer_name'],
            'paymentDate'     => $r['payment_date'],
            'method'          => $r['payment_method'],
            'type'            => $r['payment_type'],
            'rentalAmount'    => (float) $r['rental_amount'],
            'securityDeposit' => (float) $r['security_deposit'],
            'totalCollected'  => (float) $r['amount'],
            'status'          => $r['payment_status'],
        ];
    }
} elseif ($type === 'overdue') {
    $today = rs_today_ymd();
    $sql = "SELECT b.*, u.full_name AS customer_name, e.name AS equipment_name
            FROM bookings b
            INNER JOIN users u ON u.id = b.user_id
            INNER JOIN equipment e ON e.id = b.equipment_id
            WHERE (b.booking_status = 'Overdue' OR (b.booking_status = 'Active' AND b.end_date < :today))";
    $params = [':today' => $today];
    if ($startDate !== '' && rs_is_valid_date($startDate)) {
        $sql .= ' AND b.end_date >= :sdate';
        $params[':sdate'] = $startDate;
    }
    if ($endDate !== '' && rs_is_valid_date($endDate)) {
        $sql .= ' AND b.end_date <= :edate';
        $params[':edate'] = $endDate;
    }
    if ($categoryId) {
        $sql .= ' AND e.category_id = :cid';
        $params[':cid'] = $categoryId;
    }
    $sql .= ' ORDER BY b.end_date ASC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $r) {
        $daysOverdue = max(1, (int) (new DateTimeImmutable($r['end_date']))->diff(new DateTimeImmutable($today))->days);
        $estLate = round($daysOverdue * (float) $r['rental_price_per_day'] * (int) $r['quantity'] * RS_LATE_FEE_MULTIPLIER, 2);
        $rows[] = [
            'bookingId'        => $r['booking_reference'],
            'customerName'     => $r['customer_name'],
            'equipmentName'    => $r['equipment_name'],
            'dueDate'          => $r['end_date'],
            'daysOverdue'      => $daysOverdue,
            'estimatedLateFee' => $estLate,
            'status'           => $r['booking_status'],
        ];
    }
} elseif ($type === 'returns') {
    $sql = "SELECT ret.*, b.booking_reference, u.full_name AS customer_name, e.name AS equipment_name
            FROM returns ret
            INNER JOIN bookings b ON b.id = ret.booking_id
            INNER JOIN users u ON u.id = b.user_id
            INNER JOIN equipment e ON e.id = b.equipment_id
            WHERE 1=1";
    $params = [];
    if ($startDate !== '' && rs_is_valid_date($startDate)) {
        $sql .= ' AND ret.actual_return_date >= :sdate';
        $params[':sdate'] = $startDate;
    }
    if ($endDate !== '' && rs_is_valid_date($endDate)) {
        $sql .= ' AND ret.actual_return_date <= :edate';
        $params[':edate'] = $endDate;
    }
    if ($categoryId) {
        $sql .= ' AND e.category_id = :cid';
        $params[':cid'] = $categoryId;
    }
    $sql .= ' ORDER BY ret.actual_return_date DESC, ret.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $r) {
        $rows[] = [
            'returnId'          => $r['return_reference'],
            'bookingId'         => $r['booking_reference'],
            'customerName'      => $r['customer_name'],
            'equipmentName'     => $r['equipment_name'],
            'actualReturnDate'  => $r['actual_return_date'],
            'condition'         => $r['equipment_condition'],
            'lateFee'           => (float) $r['late_fee'],
            'damageFee'         => (float) $r['damage_fee'],
            'refundableDeposit' => (float) $r['refundable_deposit'],
        ];
    }
} else {
    // 'bookings'
    $sql = "SELECT b.*, u.full_name AS customer_name, e.asset_code AS equipment_asset_code,
                   e.name AS equipment_name, r.outstanding_due
            FROM bookings b
            INNER JOIN users u ON u.id = b.user_id
            INNER JOIN equipment e ON e.id = b.equipment_id
            LEFT JOIN returns r ON r.booking_id = b.id
            WHERE 1=1";
    $params = [];
    if ($startDate !== '' && rs_is_valid_date($startDate)) {
        $sql .= ' AND b.start_date >= :sdate';
        $params[':sdate'] = $startDate;
    }
    if ($endDate !== '' && rs_is_valid_date($endDate)) {
        $sql .= ' AND b.start_date <= :edate';
        $params[':edate'] = $endDate;
    }
    if ($categoryId) {
        $sql .= ' AND e.category_id = :cid';
        $params[':cid'] = $categoryId;
    }
    $sql .= ' ORDER BY b.start_date DESC, b.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $r) {
        $fmt = rs_format_booking($pdo, $r);
        $rows[] = [
            'bookingId'     => $fmt['id'],
            'customerName'  => $fmt['customerName'],
            'equipmentName' => $fmt['equipmentName'],
            'startDate'     => $fmt['startDate'],
            'endDate'       => $fmt['endDate'],
            'quantity'      => $fmt['quantity'],
            'totalAmount'   => $fmt['totalAmount'],
            'status'        => $fmt['status'],
            'paymentStatus' => $fmt['paymentStatus'],
        ];
    }
}

if ($format === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="rentsphere-' . preg_replace('/[^a-z0-9_-]/i', '', $type) . '-report.csv"');
    $out = fopen('php://output', 'w');
    if (!empty($rows)) {
        fputcsv($out, array_keys($rows[0]));
        foreach ($rows as $row) {
            fputcsv($out, array_map('rs_csv_safe_cell', array_values($row)));
        }
    }
    fclose($out);
    exit;
}

rs_json_success($rows, 'Report generated.');
