<?php
/**
 * RentSphere - Day-by-Day Peak Concurrency Equipment Availability Service
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

/**
 * Compute day-by-day availability across [$startDate, $endDate].
 * Rules:
 *  - Pending, Rejected, Cancelled, Returned bookings do NOT reserve stock.
 *  - Approved bookings reserve stock for [start_date, end_date].
 *  - Active bookings reserve stock for [start_date, max(end_date, today)].
 *  - Overdue bookings remain unavailable until returned: [start_date, max(end_date, today, requestEndDate)].
 */
function rs_calculate_period_availability(
    PDO $pdo,
    int $equipmentId,
    int $totalStock,
    string $startDate,
    string $endDate,
    ?int $excludeBookingId = null
): array {
    $today = rs_today_ymd();

    $sql = "SELECT id, start_date, end_date, quantity, booking_status
            FROM bookings
            WHERE equipment_id = :eq_id
              AND booking_status IN ('Approved', 'Active', 'Overdue', 'Pending')";
    $params = [':eq_id' => $equipmentId];
    if ($excludeBookingId !== null) {
        $sql .= ' AND id != :exclude_id';
        $params[':exclude_id'] = $excludeBookingId;
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $pendingPeak = 0;
    $blockingIntervals = [];
    $pendingIntervals = [];

    foreach ($rows as $row) {
        $bStart = $row['start_date'];
        $bEnd   = $row['end_date'];
        $qty    = (int) $row['quantity'];
        $status = $row['booking_status'];

        if ($status === 'Pending') {
            if ($bStart <= $endDate && $bEnd >= $startDate) {
                $pendingIntervals[] = ['start' => $bStart, 'end' => $bEnd, 'qty' => $qty];
            }
            continue;
        }

        // Approved, Active, Overdue
        $effectiveEnd = $bEnd;
        if ($status === 'Active' && $today > $effectiveEnd) {
            $effectiveEnd = $today;
        } elseif ($status === 'Overdue') {
            $effectiveEnd = max($bEnd, $today, $endDate);
        }

        if ($bStart <= $endDate && $effectiveEnd >= $startDate) {
            $blockingIntervals[] = ['start' => $bStart, 'end' => $effectiveEnd, 'qty' => $qty];
        }
    }

    $maxReserved = 0;
    $cursor = new DateTimeImmutable($startDate);
    $endDt  = new DateTimeImmutable($endDate);

    while ($cursor <= $endDt) {
        $dayStr = $cursor->format('Y-m-d');
        $dayReserved = 0;
        foreach ($blockingIntervals as $iv) {
            if ($dayStr >= $iv['start'] && $dayStr <= $iv['end']) {
                $dayReserved += $iv['qty'];
            }
        }
        if ($dayReserved > $maxReserved) {
            $maxReserved = $dayReserved;
        }

        $dayPending = 0;
        foreach ($pendingIntervals as $piv) {
            if ($dayStr >= $piv['start'] && $dayStr <= $piv['end']) {
                $dayPending += $piv['qty'];
            }
        }
        if ($dayPending > $pendingPeak) {
            $pendingPeak = $dayPending;
        }

        $cursor = $cursor->modify('+1 day');
    }

    $availableUnits = max(0, $totalStock - $maxReserved);

    return [
        'available_units' => $availableUnits,
        'reserved_units'  => $maxReserved,
        'pending_units'   => $pendingPeak,
        'total_stock'     => $totalStock,
    ];
}

/**
 * Find the peak concurrent reserved quantity for an equipment item from today onward.
 * Prevents admins from reducing total_quantity below existing approved/active/overdue commitments.
 */
function rs_get_peak_committed_units(PDO $pdo, int $equipmentId): int
{
    $today = rs_today_ymd();
    $stmt = $pdo->prepare(
        "SELECT start_date, end_date, quantity, booking_status
         FROM bookings
         WHERE equipment_id = :eq_id
           AND booking_status IN ('Approved', 'Active', 'Overdue')"
    );
    $stmt->execute([':eq_id' => $equipmentId]);
    $rows = $stmt->fetchAll();

    if (!$rows) {
        return 0;
    }

    // Sweep-line event points
    $events = [];
    foreach ($rows as $row) {
        $start = max($today, $row['start_date']);
        $end = $row['end_date'];
        if ($row['booking_status'] === 'Active' && $today > $end) {
            $end = $today;
        } elseif ($row['booking_status'] === 'Overdue') {
            $end = max($end, (new DateTimeImmutable('+365 days'))->format('Y-m-d'));
        }
        if ($end < $today) {
            continue;
        }
        $qty = (int) $row['quantity'];
        $events[$start] = ($events[$start] ?? 0) + $qty;
        $dayAfterEnd = (new DateTimeImmutable($end))->modify('+1 day')->format('Y-m-d');
        $events[$dayAfterEnd] = ($events[$dayAfterEnd] ?? 0) - $qty;
    }

    ksort($events);
    $current = 0;
    $peak = 0;
    foreach ($events as $delta) {
        $current += $delta;
        if ($current > $peak) {
            $peak = $current;
        }
    }

    return max(0, $peak);
}
