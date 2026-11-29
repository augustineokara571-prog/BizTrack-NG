
<?php

$allowedOrigins = [
    "http://localhost:5173",
    "https://biztrack-ng-phi.vercel.app"
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Public demo: block all changes to the database.
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(403);

    echo json_encode([
        "success" => false,
        "message" => "This is a read-only public demo."
    ]);

    exit;
}

require_once __DIR__ . "/core/Router.php";
require_once __DIR__ . "/config/database.php";

$router = new Router();

try {
    $database = new Database();
    $db = $database->connection;
    $GLOBALS['db'] = $db;
} catch (Throwable $error) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Could not connect to the database."
    ]);

    exit;
}

require_once __DIR__ . "/api/products.php";
require_once __DIR__ . "/api/customers.php";
require_once __DIR__ . "/api/sales.php";
require_once __DIR__ . "/api/expenses.php";

$router->resolve();

?>
