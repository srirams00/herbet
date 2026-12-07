<?php
/**
 * RentSphere - Plain PHP Automated Business Logic & HTTP Integration Test Suite
 * Run via CLI: C:\xampp\php\php.exe tests\run_tests.php
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('CLI only.');
}

define('RENTSPHERE_APP', true);
require_once dirname(__DIR__) . '/backend/config/app.php';
require_once dirname(__DIR__) . '/backend/services/booking_service.php';

$passed = 0;
$failed = 0;

function assert_true(bool $cond, string $label): void
{
    global $passed, $failed;
    if ($cond) {
        $passed++;
        echo "[PASS] {$label}\n";
    } else {
        $failed++;
        echo "[FAIL] {$label}\n";
    }
}

function assert_equals($expected, $actual, string $label): void
{
    assert_true($expected === $actual, "{$label} (expected: " . var_export($expected, true) . ", got: " . var_export($actual, true) . ")");
}

function http_call(string $url, string $method = 'GET', $body = null, array $headers = [], ?string &$cookieJar = null): array
{
    $cookieHeader = '';
    if ($cookieJar !== null && $cookieJar !== '') {
        $cookieHeader = "Cookie: {$cookieJar}\r\n";
    }

    $hdrs = $headers;
    $content = '';
    if ($body !== null) {
        if (is_array($body)) {
            $content = json_encode($body);
            $hdrs[] = 'Content-Type: application/json';
        } else {
            $content = (string) $body;
        }
    }

    $opts = [
        'http' => [
            'method'        => $method,
            'header'        => $cookieHeader . implode("\r\n", $hdrs) . "\r\n",
            'content'       => $content,
            'ignore_errors' => true,
            'timeout'       => 10,
        ],
    ];
    $ctx = stream_context_create($opts);
    $raw = @file_get_contents($url, false, $ctx);
    $respHeaders = $http_response_header ?? [];

    $status = 0;
    foreach ($respHeaders as $h) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) {
            $status = (int) $m[1];
        }
        if (preg_match('/^Set-Cookie:\s*([^;]+)/i', $h, $cm)) {
            $cookieJar = $cm[1];
        }
    }

    $json = is_string($raw) ? json_decode($raw, true) : null;
    return [
        'status' => $status,
        'raw'    => $raw,
        'json'   => is_array($json) ? $json : null,
    ];
}

echo "=== RentSphere Automated Test Suite ===\n\n";

// 1. Database & Seed Verification
$pdo = rs_db();
assert_true($pdo instanceof PDO, 'PDO connection to rentsphere MySQL succeeded');
$tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
foreach (['users', 'admins', 'categories', 'equipment', 'equipment_images', 'bookings', 'payments', 'returns', 'contact_messages', 'login_attempts'] as $tbl) {
    assert_true(in_array($tbl, $tables, true), "Table '{$tbl}' exists");
}
$adminRow = $pdo->query("SELECT * FROM admins WHERE email = 'admin@rentsphere.com' LIMIT 1")->fetch();
assert_true((bool) $adminRow && password_verify('Admin@123', $adminRow['password_hash']), 'Admin account seeded with hashed password');

// 2. Pricing & Return Math Tests
$q = rs_calculate_rental_quote(3200.0, 8000.0, '2026-12-10', '2026-12-12', 2, false);
assert_true($q['valid'] === true, 'Inclusive calendar-day quote valid');
assert_equals(3, $q['rental_days'], 'Rental days = 3 for Dec 10..12');
assert_equals(19200.0, $q['rental_amount'], 'Rental amount = 3200 * 3 * 2');
assert_equals(16000.0, $q['security_deposit'], 'Deposit = 8000 * 2');
assert_equals(35200.0, $q['total_amount'], 'Total = 19200 + 16000');

$pastQ = rs_calculate_rental_quote(1000.0, 2000.0, '2020-01-01', '2020-01-03', 1, false);
assert_true($pastQ['valid'] === false, 'Rejects start date in the past');

$settle = rs_calculate_return_settlement('2026-12-10', '2026-12-12', 1500.0, 2, 5000.0, 1000.0, 1.0);
assert_equals(2, $settle['late_days'], 'Late days = 2');
assert_equals(6000.0, $settle['late_fee'], 'Late fee = 2 * 1500 * 2');
assert_equals(0.0, $settle['refundable_deposit'], 'Refundable deposit floored at 0');
assert_equals(2000.0, $settle['outstanding_due'], 'Outstanding due = 7000 - 5000');

// 3. CSV Formula Injection Protection
assert_equals("'=SUM(A1:A2)", rs_csv_safe_cell('=SUM(A1:A2)'), 'CSV sanitizes leading =');
assert_equals("'+cmd", rs_csv_safe_cell('+cmd'), 'CSV sanitizes leading +');
assert_equals('Normal Text', rs_csv_safe_cell('Normal Text'), 'CSV leaves normal text untouched');

// 4. Peak Concurrency Availability Unit Test (Non-overlapping vs Overlapping)
$pdo->beginTransaction();
$pdo->exec("INSERT INTO categories (name, slug, description, status) VALUES ('Test Cat', 'test-cat-avail', 'Test', 'Active')");
$testCatId = (int) $pdo->lastInsertId();
$pdo->exec("INSERT INTO equipment (asset_code, category_id, name, description, rental_price_per_day, security_deposit, total_quantity, image, status)
            VALUES ('EQ-TEST-AV', {$testCatId}, 'Test Camera Fleet', 'Desc', 1000.00, 2000.00, 10, 'assets/images/eq-sony-fx3.jpg', 'Available')");
$testEqId = (int) $pdo->lastInsertId();
$testUserId = (int) $pdo->query("SELECT id FROM users LIMIT 1")->fetchColumn();

// Booking 1: Approved Dec 20..22 qty 4
$pdo->exec("INSERT INTO bookings (booking_reference, user_id, equipment_id, start_date, end_date, quantity, rental_days, rental_price_per_day, rental_amount, security_deposit, total_amount, rental_purpose, booking_status)
            VALUES ('RS-TEST-01', {$testUserId}, {$testEqId}, '2026-12-20', '2026-12-22', 4, 3, 1000, 12000, 8000, 20000, 'Test 1', 'Approved')");
// Booking 2: Approved Dec 24..26 qty 3 (disjoint from Booking 1!)
$pdo->exec("INSERT INTO bookings (booking_reference, user_id, equipment_id, start_date, end_date, quantity, rental_days, rental_price_per_day, rental_amount, security_deposit, total_amount, rental_purpose, booking_status)
            VALUES ('RS-TEST-02', {$testUserId}, {$testEqId}, '2026-12-24', '2026-12-26', 3, 3, 1000, 9000, 6000, 15000, 'Test 2', 'Approved')");
// Booking 3: Pending Dec 20..26 qty 5 (must NOT reserve stock!)
$pdo->exec("INSERT INTO bookings (booking_reference, user_id, equipment_id, start_date, end_date, quantity, rental_days, rental_price_per_day, rental_amount, security_deposit, total_amount, rental_purpose, booking_status)
            VALUES ('RS-TEST-03', {$testUserId}, {$testEqId}, '2026-12-20', '2026-12-26', 5, 7, 1000, 35000, 10000, 45000, 'Test 3', 'Pending')");

$avSpan = rs_calculate_period_availability($pdo, $testEqId, 10, '2026-12-20', '2026-12-26');
assert_equals(6, $avSpan['available_units'], 'Non-overlapping bookings across Dec 20-26 leave 6 units (10 - max(4,3)), not 3');

// Add overlapping Approved booking Dec 21..25 qty 3 -> overlap on Dec 21-22 has 4+3=7 -> available = 3
$pdo->exec("INSERT INTO bookings (booking_reference, user_id, equipment_id, start_date, end_date, quantity, rental_days, rental_price_per_day, rental_amount, security_deposit, total_amount, rental_purpose, booking_status)
            VALUES ('RS-TEST-04', {$testUserId}, {$testEqId}, '2026-12-21', '2026-12-25', 3, 5, 1000, 15000, 6000, 21000, 'Test 4', 'Approved')");
$avOverlap = rs_calculate_period_availability($pdo, $testEqId, 10, '2026-12-20', '2026-12-26');
assert_equals(3, $avOverlap['available_units'], 'Overlapping bookings (4 + 3 = 7) leave 3 units available');
$pdo->rollBack();

// 5. Live HTTP API Integration Tests against Apache
$base = 'http://localhost/RentSphere';

$health = http_call("{$base}/backend/health.php");
assert_equals(200, $health['status'], 'GET backend/health.php returns 200');
assert_true(($health['json']['success'] ?? false) === true, 'Health check reports success=true');

// Protected directories must return 403
$cfgBlock = http_call("{$base}/backend/config/database.php");
assert_equals(403, $cfgBlock['status'], 'Direct HTTP access to backend/config/database.php blocked (403)');
$sqlBlock = http_call("{$base}/database/rentsphere.sql");
assert_equals(403, $sqlBlock['status'], 'Direct HTTP access to database/rentsphere.sql blocked (403)');
$scrBlock = http_call("{$base}/scripts/seed_admin.php");
assert_equals(403, $scrBlock['status'], 'Direct HTTP access to scripts/seed_admin.php blocked (403)');

// Unauthorized API checks
$unauthAdmin = http_call("{$base}/backend/admin/dashboard.php");
assert_equals(401, $unauthAdmin['status'], 'Unauthenticated admin dashboard blocked (401)');
$unauthBk = http_call("{$base}/backend/bookings/list.php");
assert_equals(401, $unauthBk['status'], 'Unauthenticated bookings list blocked (401)');

// Customer registration, duplicate prevention, login, CSRF, booking create, ownership protection, cancel
$custCookie = '';
$testEmail = 'qa.' . time() . '@example.com';

$sess1 = http_call("{$base}/backend/auth/session.php", 'GET', null, [], $custCookie);
assert_equals(200, $sess1['status'], 'Session endpoint returns 200');

$reg = http_call("{$base}/backend/auth/register.php", 'POST', [
    'name' => 'QA Test User',
    'email' => $testEmail,
    'phone' => '+91 98765 43210',
    'address' => '100 Test Avenue',
    'city' => 'Bengaluru',
    'password' => 'StrongPass@123',
    'confirmPassword' => 'StrongPass@123',
], [], $custCookie);
assert_equals(201, $reg['status'], 'Customer registration returns 201');
$custCsrf = $reg['json']['data']['session']['csrfToken'] ?? '';
assert_true($custCsrf !== '', 'Customer registration returns CSRF token');

// Duplicate email check
$dupReg = http_call("{$base}/backend/auth/register.php", 'POST', [
    'name' => 'QA Dup',
    'email' => $testEmail,
    'phone' => '+91 98765 43210',
    'address' => '100 Test Avenue',
    'city' => 'Bengaluru',
    'password' => 'StrongPass@123',
    'confirmPassword' => 'StrongPass@123',
]);
assert_equals(409, $dupReg['status'], 'Duplicate email registration rejected with 409');

// Missing CSRF rejected on state-changing booking endpoint
$noCsrfBk = http_call("{$base}/backend/bookings/create.php", 'POST', [
    'equipmentId' => 'EQ-101',
    'startDate' => '2026-12-20',
    'endDate' => '2026-12-22',
    'quantity' => 1,
    'purpose' => 'No CSRF check',
], [], $custCookie);
assert_equals(403, $noCsrfBk['status'], 'POST booking without CSRF token blocked (403)');

// Valid booking creation
$newBk = http_call("{$base}/backend/bookings/create.php", 'POST', [
    'equipmentId' => 'EQ-101',
    'startDate' => '2026-12-20',
    'endDate' => '2026-12-22',
    'quantity' => 1,
    'purpose' => 'Automated integration test booking',
], ["X-CSRF-Token: {$custCsrf}"], $custCookie);
assert_equals(201, $newBk['status'], 'Booking creation returns 201');
$bkRef = $newBk['json']['data']['id'] ?? '';
assert_true(strpos($bkRef, 'RS-2026-') === 0, "Booking reference generated ({$bkRef})");

// Ownership protection: new customer cannot view booking #1 belonging to user 1
$otherBk = http_call("{$base}/backend/bookings/list.php?id=RS-2026-000001", 'GET', null, [], $custCookie);
assert_equals(403, $otherBk['status'], 'Customer cannot view another customer booking (403)');

// Cancel own pending booking? Let's create a second booking to cancel, and keep $bkRef for full admin lifecycle!
$bkCancel = http_call("{$base}/backend/bookings/create.php", 'POST', [
    'equipmentId' => 'EQ-102',
    'startDate' => '2026-12-20',
    'endDate' => '2026-12-21',
    'quantity' => 1,
    'purpose' => 'Cancel test booking',
], ["X-CSRF-Token: {$custCsrf}"], $custCookie);
$bkCancelRef = $bkCancel['json']['data']['id'] ?? '';
$cancelRes = http_call("{$base}/backend/bookings/cancel.php", 'POST', ['id' => $bkCancelRef], ["X-CSRF-Token: {$custCsrf}"], $custCookie);
assert_equals(200, $cancelRes['status'], 'Customer cancels own pending booking (200)');
assert_equals('Cancelled', $cancelRes['json']['data']['status'] ?? '', 'Cancelled booking status updated');

// Admin Login & Full Lifecycle (Approve -> Issue -> Payment -> Return -> Restore Availability -> Cleanup)
$adminCookie = '';
$admLogin = http_call("{$base}/backend/auth/admin-login.php", 'POST', [
    'email' => 'admin@rentsphere.com',
    'password' => 'Admin@123',
], [], $adminCookie);
assert_equals(200, $admLogin['status'], 'Admin login returns 200');
$admCsrf = $admLogin['json']['data']['csrfToken'] ?? '';

$admHeaders = ["X-CSRF-Token: {$admCsrf}"];
$approve = http_call("{$base}/backend/bookings/update-status.php", 'POST', ['id' => $bkRef, 'status' => 'Approved'], $admHeaders, $adminCookie);
assert_equals(200, $approve['status'], 'Admin approves booking (200)');

// Check availability dropped from 4 to 3 on Dec 20-22
$availCheck1 = http_call("{$base}/backend/bookings/availability.php", 'POST', [
    'equipmentId' => 'EQ-101',
    'startDate' => '2026-12-20',
    'endDate' => '2026-12-22',
    'quantity' => 1,
], $admHeaders, $adminCookie);
assert_equals(3, $availCheck1['json']['data']['availableUnits'] ?? -1, 'Approved booking reduced EQ-101 availability from 4 to 3');

// Issue equipment
$issue = http_call("{$base}/backend/bookings/update-status.php", 'POST', ['id' => $bkRef, 'status' => 'Active'], $admHeaders, $adminCookie);
assert_equals(200, $issue['status'], 'Admin marks booking Active/Issued (200)');

// Invalid transition Active -> Approved must fail
$badTrans = http_call("{$base}/backend/bookings/update-status.php", 'POST', ['id' => $bkRef, 'status' => 'Approved'], $admHeaders, $adminCookie);
assert_equals(422, $badTrans['status'], 'Invalid status transition Active -> Approved rejected (422)');

// Record Payment
$payRes = http_call("{$base}/backend/payments/record.php", 'POST', [
    'bookingId' => $bkRef,
    'method' => 'UPI',
    'type' => 'Combined',
    'status' => 'Paid',
    'paymentDate' => '2026-12-05',
], $admHeaders, $adminCookie);
assert_equals(201, $payRes['status'], 'Admin records payment (201)');

// Record Return (Dec 23 = 1 day late -> late fee 3200, refundable = 8000 - 3200 = 4800)
$retRes = http_call("{$base}/backend/returns/record.php", 'POST', [
    'bookingId' => $bkRef,
    'actualReturnDate' => '2026-12-23',
    'condition' => 'Good',
    'damageCharge' => 0,
    'notes' => 'Automated return test',
], $admHeaders, $adminCookie);
assert_equals(201, $retRes['status'], 'Admin records equipment return (201)');
assert_equals(4800.0, (float) ($retRes['json']['data']['refundableDeposit'] ?? -1), 'Refundable deposit = 8000 - 3200 late fee = 4800');

// Duplicate return must be blocked (409)
$dupRet = http_call("{$base}/backend/returns/record.php", 'POST', [
    'bookingId' => $bkRef,
    'actualReturnDate' => '2026-12-23',
    'condition' => 'Good',
], $admHeaders, $adminCookie);
assert_equals(409, $dupRet['status'], 'Duplicate return blocked with 409');

// Availability restored back to 4
$availCheck2 = http_call("{$base}/backend/bookings/availability.php", 'POST', [
    'equipmentId' => 'EQ-101',
    'startDate' => '2026-12-20',
    'endDate' => '2026-12-22',
    'quantity' => 1,
], $admHeaders, $adminCookie);
assert_equals(4, $availCheck2['json']['data']['availableUnits'] ?? -1, 'Availability restored to 4 after return');

// Reports & CSV export
$rep = http_call("{$base}/backend/reports/summary.php?type=daily", 'GET', null, [], $adminCookie);
assert_equals(200, $rep['status'], 'Reports summary endpoint returns 200');
$csv = http_call("{$base}/backend/reports/summary.php?type=bookings&format=csv", 'GET', null, [], $adminCookie);
assert_equals(200, $csv['status'], 'Reports CSV export returns 200');
assert_true(strpos((string) $csv['raw'], 'bookingId') !== false, 'CSV export includes bookingId header');

// Contact submit & Admin Enquiries list/resolve
$ctRes = http_call("{$base}/backend/contact/submit.php", 'POST', [
    'name' => 'QA Contact',
    'email' => 'contact@example.com',
    'phone' => '+91 98000 11223',
    'subject' => 'QA Enquiry',
    'message' => 'Automated test message for contact endpoint.',
]);
assert_equals(201, $ctRes['status'], 'Contact form submission returns 201');
$enqId = (int) ($ctRes['json']['data']['id'] ?? 0);
$enqUpd = http_call("{$base}/backend/contact/update-status.php", 'POST', ['id' => $enqId, 'status' => 'Resolved'], $admHeaders, $adminCookie);
assert_equals(200, $enqUpd['status'], 'Admin updates enquiry status to Resolved (200)');

// Cleanup test rows from DB so sample data remains clean
$pdo->exec("DELETE FROM returns WHERE booking_id IN (SELECT id FROM bookings WHERE booking_reference IN ('{$bkRef}', '{$bkCancelRef}'))");
$pdo->exec("DELETE FROM payments WHERE booking_id IN (SELECT id FROM bookings WHERE booking_reference IN ('{$bkRef}', '{$bkCancelRef}'))");
$pdo->exec("DELETE FROM bookings WHERE booking_reference IN ('{$bkRef}', '{$bkCancelRef}')");
$pdo->exec("DELETE FROM users WHERE email = " . $pdo->quote($testEmail));
$pdo->exec("DELETE FROM contact_messages WHERE id = {$enqId}");

echo "\n=== Summary: {$passed} passed, {$failed} failed ===\n";
exit($failed > 0 ? 1 : 0);
