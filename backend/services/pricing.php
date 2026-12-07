<?php
/**
 * RentSphere - Pricing, Inclusive Calendar-Day Billing & Deposit Settlement Service
 */

if (!defined('RENTSPHERE_APP')) {
    http_response_code(403);
    exit('Direct access forbidden.');
}

/**
 * Calculate inclusive calendar-day rental quote.
 * Rental Days = End Date - Start Date + 1
 * Rental Amount = Price Per Day * Rental Days * Quantity
 * Security Deposit = Deposit Per Unit * Quantity
 * Total Amount = Rental Amount + Security Deposit
 */
function rs_calculate_rental_quote(
    float $pricePerDay,
    float $depositPerUnit,
    string $startDate,
    string $endDate,
    int $quantity,
    bool $allowPastStart = false
): array {
    if (!rs_is_valid_date($startDate) || !rs_is_valid_date($endDate)) {
        return ['valid' => false, 'error' => 'Please provide valid start and end dates (YYYY-MM-DD).'];
    }

    $today = rs_today_ymd();
    if (!$allowPastStart && $startDate < $today) {
        return ['valid' => false, 'error' => 'Rental start date cannot be in the past.'];
    }

    if ($endDate < $startDate) {
        return ['valid' => false, 'error' => 'End date cannot be earlier than start date.'];
    }

    if ($quantity <= 0) {
        return ['valid' => false, 'error' => 'Required quantity must be a positive integer.'];
    }

    $startDt = new DateTimeImmutable($startDate);
    $endDt   = new DateTimeImmutable($endDate);
    $rentalDays = (int) $startDt->diff($endDt)->days + 1;

    $rentalAmount    = round($pricePerDay * $rentalDays * $quantity, 2);
    $securityDeposit = round($depositPerUnit * $quantity, 2);
    $totalAmount     = round($rentalAmount + $securityDeposit, 2);

    return [
        'valid'            => true,
        'rental_days'      => $rentalDays,
        'quantity'         => $quantity,
        'price_per_day'    => round($pricePerDay, 2),
        'rental_amount'    => $rentalAmount,
        'security_deposit' => $securityDeposit,
        'total_amount'     => $totalAmount,
    ];
}

/**
 * Calculate late days, late charges, refundable deposit, and any outstanding due on return.
 */
function rs_calculate_return_settlement(
    string $scheduledEndDate,
    string $actualReturnDate,
    float $dailyRate,
    int $quantity,
    float $collectedDeposit,
    float $damageFee,
    float $lateMultiplier = RS_LATE_FEE_MULTIPLIER
): array {
    $schedDt  = new DateTimeImmutable($scheduledEndDate);
    $actualDt = new DateTimeImmutable($actualReturnDate);

    $lateDays = 0;
    if ($actualDt > $schedDt) {
        $lateDays = (int) $schedDt->diff($actualDt)->days;
    }

    $lateFee          = round($lateDays * $dailyRate * $quantity * $lateMultiplier, 2);
    $damageFeeClean   = max(0.0, round($damageFee, 2));
    $depositClean     = max(0.0, round($collectedDeposit, 2));
    $totalDeductions  = round($lateFee + $damageFeeClean, 2);
    $refundable       = max(0.0, round($depositClean - $totalDeductions, 2));
    $outstandingDue   = max(0.0, round($totalDeductions - $depositClean, 2));

    $refundStatus = 'No Deposit';
    if ($depositClean > 0) {
        if ($refundable > 0 && $totalDeductions > 0) {
            $refundStatus = 'Adjusted';
        } elseif ($refundable > 0) {
            $refundStatus = 'Refunded';
        } else {
            $refundStatus = 'Adjusted';
        }
    }

    return [
        'late_days'          => $lateDays,
        'late_fee'           => $lateFee,
        'damage_fee'         => $damageFeeClean,
        'collected_deposit'  => $depositClean,
        'refundable_deposit' => $refundable,
        'outstanding_due'    => $outstandingDue,
        'refund_status'      => $refundStatus,
    ];
}
