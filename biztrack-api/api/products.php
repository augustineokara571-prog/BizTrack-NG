<?php
/** @var mysqli $db */
$db = $GLOBALS['db'];

// GET: Fetch all products
$router->get('/products', function () use ($db) {

    $statement = $db->prepare(
        "SELECT * FROM products ORDER BY id DESC"
    );

    $statement->execute();

    $result = $statement->get_result();

    $products = $result->fetch_all(MYSQLI_ASSOC);

    echo json_encode([
        "success" => true,
        "products" => $products
    ]);
});


// POST: Add a new product
$router->post('/products', function () use ($db) {

    $data = json_decode(file_get_contents("php://input"), true);

    $name = trim($data['name'] ?? '');
    $category = trim($data['category'] ?? '');
    $price = $data['price'] ?? null;
    $quantity = $data['quantity'] ?? null;

    if (
        $name === '' ||
        !is_numeric($price) ||
        !is_numeric($quantity) ||
        $price < 0 ||
        $quantity < 0 ||
        (int)$quantity != $quantity
    ) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Enter a valid product name, price and quantity."
        ]);

        return;
    }

    $statement = $db->prepare(
        "INSERT INTO products (name, category, price, quantity)
         VALUES (?, ?, ?, ?)"
    );

    $price = (float)$price;
    $quantity = (int)$quantity;

    $statement->bind_param(
        "ssdi",
        $name,
        $category,
        $price,
        $quantity
    );

    $statement->execute();

    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "Product added successfully.",
        "id" => $db->insert_id
    ]);
});


// PUT: Update an existing product
$router->put('/products', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    $data = json_decode(file_get_contents("php://input"), true);

    $name = trim($data['name'] ?? '');
    $category = trim($data['category'] ?? '');
    $price = $data['price'] ?? null;
    $quantity = $data['quantity'] ?? null;

    if (
        !$id ||
        $name === '' ||
        !is_numeric($price) ||
        !is_numeric($quantity) ||
        $price < 0 ||
        $quantity < 0 ||
        (int)$quantity != $quantity
    ) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Invalid product information."
        ]);

        return;
    }

    $price = (float)$price;
    $quantity = (int)$quantity;

    $statement = $db->prepare(
        "UPDATE products
         SET name = ?, category = ?, price = ?, quantity = ?
         WHERE id = ?"
    );

    $statement->bind_param(
        "ssdii",
        $name,
        $category,
        $price,
        $quantity,
        $id
    );

    $statement->execute();

    if ($statement->affected_rows === 0) {
        $check = $db->prepare("SELECT id FROM products WHERE id = ?");
        $check->bind_param("i", $id);
        $check->execute();

        if (!$check->get_result()->num_rows) {
            http_response_code(404);

            echo json_encode([
                "success" => false,
                "message" => "Product not found."
            ]);

            return;
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Product updated successfully."
    ]);
});


// DELETE: Delete a product
$router->delete('/products', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "A valid product ID is required."
        ]);

        return;
    }

    $statement = $db->prepare(
        "DELETE FROM products WHERE id = ?"
    );

    $statement->bind_param("i", $id);
    $statement->execute();

    if ($statement->affected_rows === 0) {
        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Product not found."
        ]);

        return;
    }

    echo json_encode([
        "success" => true,
        "message" => "Product deleted successfully."
    ]);
});

?>