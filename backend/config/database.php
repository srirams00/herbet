<?php
/**
 * RentSphere - Centralized PDO Database Connection
 * Configured for XAMPP MySQL / MariaDB (localhost:3306, utf8mb4).
 */

if (!defined('RENTSPHERE_APP') && php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('Direct access forbidden.');
}

function rs_get_db_config(): array
{
    $defaults = [
        'host'     => 'localhost',
        'port'     => 3306,
        'database' => 'rentsphere',
        'username' => 'root',
        'password' => '',
        'charset'  => 'utf8mb4',
    ];

    $localFile = __DIR__ . '/database.local.php';
    if (is_file($localFile)) {
        $override = require $localFile;
        if (is_array($override)) {
            return array_merge($defaults, $override);
        }
    }

    return $defaults;
}

function rs_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = rs_get_db_config();
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=%s',
        $cfg['host'],
        (int) $cfg['port'],
        $cfg['database'],
        $cfg['charset']
    );

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    $pdo = new PDO($dsn, $cfg['username'], $cfg['password'], $options);
    return $pdo;
}
