<?php
/**
 * RentSphere - Shared Booking Lifecycle, Overdue Sync & Formatting Service
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

require_once __DIR__ . '/pricing.php';
require_once __DIR__ . '/availability.php';

function rs_sync_overdue_bookings(PDO $pdo): void
{
    $today = rs_today_ymd();
    $stmt = $pdo->prepare(
        "UPDATE bookings
         SET booking_status = 'Overdue', updated_at = NOW()
         WHERE booking_status = 'Active' AND end_date < :today"
    );
    $stmt->execute([':today' => $today]);
}

function rs_generate_reference(PDO $pdo, string $table, string $column, string $prefix, int $padLen = 6): string
{
    $year = date('Y');
    $likePrefix = $prefix . '-' . $year . '-%';
    $stmt = $pdo->prepare("SELECT {$column} FROM {$table} WHERE {$column} LIKE :pat ORDER BY id DESC LIMIT 1");
    $stmt->execute([':pat' => $likePrefix]);
    $last = $stmt->fetchColumn();

    $nextNum = 1;
    if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
        $nextNum = (int) $m[1] + 1;
    }
    return sprintf('%s-%s-%0' . $padLen . 'd', $prefix, $year, $nextNum);
}

/**
 * Compute net paid total and derived booking payment status from actual payment records.
 */
function rs_get_booking_payment_summary(PDO $pdo, int $bookingId, float $bookingTotalAmount, float $outstandingDue = 0.0): array
{
    $stmt = $pdo->prepare(
        "SELECT id, payment_reference, amount, payment_method, payment_type, transaction_reference, payment_status, payment_date
         FROM payments
         WHERE booking_id = :bid
         ORDER BY payment_date DESC, id DESC"
    );
    $stmt->execute([':bid' => $bookingId]);
    $payments = $stmt->fetchAll();

    $paidTotal = 0.0;
    $paidDeposit = 0.0;
    $hasPending = false;
    $hasRefunded = false;

    foreach ($payments as $p) {
        $amt = (float) $p['amount'];
        $status = $p['payment_status'];
        $type = $p['payment_type'];

        if ($status === 'Paid') {
            if ($type === 'Refund') {
                $paidTotal -= $amt;
            } else {
                $paidTotal += $amt;
                if ($type === 'Security Deposit') {
                    $paidDeposit += $amt;
                }
            }
        } elseif ($status === 'Pending') {
            $hasPending = true;
        } elseif ($status === 'Refunded') {
            $hasRefunded = true;
        }
    }

    $paidTotal = max(0.0, round($paidTotal, 2));
    $totalDue = round($bookingTotalAmount + $outstandingDue, 2);
    $balance = max(0.0, round($totalDue - $paidTotal, 2));

    if ($paidTotal >= $totalDue && $totalDue > 0) {
        $derivedStatus = 'Paid';
    } elseif ($paidTotal > 0) {
        $derivedStatus = 'Partially paid';
    } elseif ($hasRefunded) {
        $derivedStatus = 'Refunded';
    } elseif ($hasPending) {
        $derivedStatus = 'Pending';
    } else {
        $derivedStatus = 'Unpaid';
    }

    return [
        'payment_status' => $derivedStatus,
        'paid_amount'    => $paidTotal,
        'paid_deposit'   => round($paidDeposit, 2),
        'total_due'      => $totalDue,
        'balance_due'    => $balance,
        'records'        => $payments,
    ];
}

/**
 * Map a DB booking row (joined with users/equipment/returns) into the unified JSON object used by frontend.
 */
function rs_format_booking(PDO $pdo, array $b): array
{
    $outstandingDue = isset($b['outstanding_due']) ? (float) $b['outstanding_due'] : 0.0;
    $paySummary = rs_get_booking_payment_summary($pdo, (int) $b['id'], (float) $b['total_amount'], $outstandingDue);

    return [
        'db_id'            => (int) $b['id'],
        'id'               => $b['booking_reference'],
        'bookingReference' => $b['booking_reference'],
        'customerId'       => (int) $b['user_id'],
        'customerName'     => $b['customer_name'] ?? '',
        'equipmentId'      => $b['equipment_asset_code'] ?? (string) $b['equipment_id'],
        'equipmentDbId'    => (int) $b['equipment_id'],
        'equipmentName'    => $b['equipment_name'] ?? '',
        'startDate'        => $b['start_date'],
        'endDate'          => $b['end_date'],
        'rentalDays'       => (int) $b['rental_days'],
        'quantity'         => (int) $b['quantity'],
        'pricePerDay'      => (float) $b['rental_price_per_day'],
        'rentalAmount'     => (float) $b['rental_amount'],
        'securityDeposit'  => (float) $b['security_deposit'],
        'totalAmount'      => (float) $b['total_amount'],
        'purpose'          => $b['rental_purpose'],
        'status'           => $b['booking_status'],
        'paymentStatus'    => $paySummary['payment_status'],
        'paidAmount'       => $paySummary['paid_amount'],
        'balanceDue'       => $paySummary['balance_due'],
        'rejectionReason'  => $b['rejection_reason'] ?? '',
        'approvedAt'       => $b['approved_at'] ?? null,
        'issuedAt'         => $b['issued_at'] ?? null,
        'cancelledAt'      => $b['cancelled_at'] ?? null,
        'returnedAt'       => $b['returned_at'] ?? null,
        'createdAt'        => substr((string) $b['created_at'], 0, 10),
    ];
}

function rs_valid_status_transition(string $from, string $to): bool
{
    $allowed = [
        'Pending'  => ['Approved', 'Rejected', 'Cancelled'],
        'Approved' => ['Active', 'Cancelled'],
        'Active'   => ['Overdue', 'Returned'],
        'Overdue'  => ['Returned'],
    ];
    return isset($allowed[$from]) && in_array($to, $allowed[$from], true);
}
