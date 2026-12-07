<?php
require_once __DIR__ . '/config/app.php';
rs_bootstrap_api();
rs_require_method('GET');

$pdo = rs_db();
$pdo->query('SELECT 1');

rs_json_success([
    'status'    => 'healthy',
    'timestamp' => date('c'),
    'database'  => 'connected',
], 'RentSphere API is running.');
