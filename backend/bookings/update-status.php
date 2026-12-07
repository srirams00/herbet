<?php
require_once dirname(__DIR__) . '/config/app.php';
require_once dirname(__DIR__) . '/middleware/csrf.php';
require_once dirname(__DIR__) . '/middleware/admin.php';
require_once dirname(__DIR__) . '/services/booking_service.php';

rs_bootstrap_api();
rs_require_method('POST', 'PUT', 'PATCH');
rs_require_admin();
rs_require_csrf();

$data      = rs_get_request_data();
$idParam   = rs_clean_str($data['id'] ?? '', 40);
$newStatus = rs_clean_str($data['status'] ?? '', 30);
$reason    = rs_clean_str($data['rejectionReason'] ?? $data['rejection_reason'] ?? '', 1000);

if ($idParam === '' || $newStatus === '') {
    rs_json_error('Booking ID and target status are required.', 422);
}

$pdo = rs_db();
$pdo->beginTransaction();

try {
    rs_sync_overdue_bookings($pdo);

    $stmt = $pdo->prepare(
        "SELECT b.*, u.full_name AS customer_name, u.account_status AS customer_status,
                e.asset_code AS equipment_asset_code, e.name AS equipment_name,
                e.total_quantity, e.status AS equipment_status
         FROM bookings b
         INNER JOIN users u ON u.id = b.user_id
         INNER JOIN equipment e ON e.id = b.equipment_id
         WHERE b.booking_reference = :ref OR b.id = :num_id
         LIMIT 1 FOR UPDATE"
    );
    $stmt->execute([
        ':ref'    => $idParam,
        ':num_id' => ctype_digit($idParam) ? (int) $idParam : 0,
    ]);
    $booking = $stmt->fetch();

    if (!$booking) {
        $pdo->rollBack();
        rs_json_error('Booking not found.', 404);
    }

    $currentStatus = $booking['booking_status'];
    if (!rs_valid_status_transition($currentStatus, $newStatus)) {
        $pdo->rollBack();
        rs_json_error("Invalid status transition from '{$currentStatus}' to '{$newStatus}'.", 422);
    }

    if ($newStatus === 'Rejected' && $reason === '') {
        $pdo->rollBack();
        rs_json_error('Please provide a reason when rejecting a booking request.', 422);
    }

    if (in_array($newStatus, ['Approved', 'Active'], true)) {
        // Lock equipment row and re-verify availability
        $eqLock = $pdo->prepare('SELECT id, total_quantity, status FROM equipment WHERE id = :eid FOR UPDATE');
        $eqLock->execute([':eid' => (int) $booking['equipment_id']]);
        $eqRow = $eqLock->fetch();

        if (!$eqRow || $eqRow['status'] !== 'Available') {
            $pdo->rollBack();
            rs_json_error('Cannot approve or issue: equipment is not marked Available.', 409);
        }

        $avail = rs_calculate_period_availability(
            $pdo,
            (int) $booking['equipment_id'],
            (int) $booking['total_quantity'],
            $booking['start_date'],
            $booking['end_date'],
            (int) $booking['id']
        );

        if ($avail['available_units'] < (int) $booking['quantity']) {
            $pdo->rollBack();
            rs_json_error(
                "Cannot {$newStatus} {$booking['booking_reference']}: only {$avail['available_units']} unit(s) available for {$booking['start_date']} to {$booking['end_date']}.",
                409
            );
        }
    }

    $setParts = ['booking_status = :status'];
    $updParams = [':status' => $newStatus, ':id' => (int) $booking['id']];

    if ($newStatus === 'Approved') {
        $setParts[] = 'approved_at = NOW()';
    } elseif ($newStatus === 'Active') {
        $setParts[] = 'issued_at = NOW()';
    } elseif ($newStatus === 'Cancelled') {
        $setParts[] = 'cancelled_at = NOW()';
    } elseif ($newStatus === 'Rejected') {
        $setParts[] = 'rejection_reason = :reason';
        $updParams[':reason'] = $reason;
    }

    $upd = $pdo->prepare('UPDATE bookings SET ' . implode(', ', $setParts) . ' WHERE id = :id');
    $upd->execute($updParams);
    $pdo->commit();

    // Fetch updated formatted row
    $booking['booking_status'] = $newStatus;
    if ($newStatus === 'Rejected') {
        $booking['rejection_reason'] = $reason;
    }

    rs_json_success(
        rs_format_booking($pdo, $booking),
        "Booking {$booking['booking_reference']} updated to \"{$newStatus}\"."
    );
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $e;
}
