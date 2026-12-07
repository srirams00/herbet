<?php
/**
 * RentSphere - CLI Administrator Seeding Script
 * Safely creates an administrator account with a bcrypt password hash.
 * Does NOT overwrite or reset an existing administrator's password on re-run.
 *
 * Usage:
 *   C:\xampp\php\php.exe scripts\seed_admin.php
 *   C:\xampp\php\php.exe scripts\seed_admin.php --email=admin@rentsphere.com --password=YourStrongPassword --name="Site Admin"
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('This script can only be executed from the command line.');
}

define('RENTSPHERE_APP', true);
require_once dirname(__DIR__) . '/backend/config/database.php';

// Temporary demonstration defaults (must be changed before any public deployment)
$email    = 'admin@rentsphere.com';
$password = 'Admin@123';
$name     = 'Vikram Deshmukh (Admin)';

foreach (array_slice($argv ?? [], 1) as $arg) {
    if (strpos($arg, '--email=') === 0) {
        $email = trim(substr($arg, 8));
    } elseif (strpos($arg, '--password=') === 0) {
        $password = substr($arg, 11);
    } elseif (strpos($arg, '--name=') === 0) {
        $name = trim(substr($arg, 7));
    }
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "[ERROR] Invalid email address provided.\n");
    exit(1);
}
if (strlen($password) < 8) {
    fwrite(STDERR, "[ERROR] Password must be at least 8 characters long.\n");
    exit(1);
}

try {
    $pdo = rs_db();

    $check = $pdo->prepare('SELECT id, name, account_status FROM admins WHERE email = :email LIMIT 1');
    $check->execute([':email' => strtolower($email)]);
    $existing = $check->fetch();

    if ($existing) {
        echo "[SKIP] Administrator '{$email}' already exists (ID: {$existing['id']}, Status: {$existing['account_status']}). Password was NOT modified.\n";
        exit(0);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $insert = $pdo->prepare(
        "INSERT INTO admins (name, email, password_hash, account_status)
         VALUES (:name, :email, :hash, 'Active')"
    );
    $insert->execute([
        ':name'  => $name,
        ':email' => strtolower($email),
        ':hash'  => $hash,
    ]);

    $adminId = (int) $pdo->lastInsertId();
    echo "[OK] Administrator created successfully (ID: {$adminId}, Email: " . strtolower($email) . ").\n";
    echo "[NOTE] Temporary demo credentials must be changed before public deployment.\n";
    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, '[ERROR] ' . $e->getMessage() . "\n");
    exit(1);
}
