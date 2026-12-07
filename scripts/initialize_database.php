<?php
/**
 * RentSphere - CLI Database Initialization Script
 * Safely creates the database schema without dropping or overwriting existing data.
 * Usage:
 *   C:\xampp\php\php.exe scripts\initialize_database.php
 *   C:\xampp\php\php.exe scripts\initialize_database.php --with-sample
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('This script can only be executed from the command line.');
}

define('RENTSPHERE_APP', true);
require_once dirname(__DIR__) . '/backend/config/database.php';

$withSample = in_array('--with-sample', $argv ?? [], true);
$cfg = rs_get_db_config();

echo "RentSphere Database Initializer\n";
echo "-------------------------------\n";
echo "Host: {$cfg['host']}:{$cfg['port']} | Database: {$cfg['database']}\n";

try {
    // Connect without selecting DB first so CREATE DATABASE IF NOT EXISTS works safely
    $dsnNoDb = sprintf('mysql:host=%s;port=%d;charset=%s', $cfg['host'], (int) $cfg['port'], $cfg['charset']);
    $pdo = new PDO($dsnNoDb, $cfg['username'], $cfg['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);

    $schemaFile = dirname(__DIR__) . '/database/rentsphere.sql';
    if (!is_file($schemaFile)) {
        throw new RuntimeException("Schema file not found: {$schemaFile}");
    }

    $schemaSql = file_get_contents($schemaFile);
    $schemaSql = preg_replace('/^\s*--.*$/m', '', $schemaSql);
    $statements = array_filter(array_map('trim', preg_split('/;\s*[\r\n]+/', $schemaSql)));

    foreach ($statements as $stmtSql) {
        if ($stmtSql === '') {
            continue;
        }
        $pdo->exec($stmtSql);
    }

    echo "[OK] Schema applied safely (missing tables created, existing data preserved).\n";

    // Verify expected tables
    $pdo->exec("USE `{$cfg['database']}`");
    $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    echo '[OK] Tables present (' . count($tables) . '): ' . implode(', ', $tables) . "\n";

    if ($withSample) {
        $eqCount = (int) $pdo->query('SELECT COUNT(*) FROM equipment')->fetchColumn();
        if ($eqCount > 0) {
            echo "[SKIP] Sample data skipped because equipment table already contains {$eqCount} row(s).\n";
        } else {
            $sampleFile = dirname(__DIR__) . '/database/sample_data.sql';
            if (!is_file($sampleFile)) {
                throw new RuntimeException("Sample data file not found: {$sampleFile}");
            }
            $sampleSql = file_get_contents($sampleFile);
            $sampleSql = preg_replace('/^\s*--.*$/m', '', $sampleSql);
            $sampleStmts = array_filter(array_map('trim', preg_split('/;\s*[\r\n]+/', $sampleSql)));
            foreach ($sampleStmts as $stmtSql) {
                if ($stmtSql === '') {
                    continue;
                }
                $pdo->exec($stmtSql);
            }
            echo "[OK] Sample categories, equipment, demo customers, bookings, payments, and returns imported.\n";
        }
    }

    echo "Done.\n";
    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, '[ERROR] ' . $e->getMessage() . "\n");
    exit(1);
}
