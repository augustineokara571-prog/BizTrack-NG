
<?php

/** @var mysqli $db */
$db = $GLOBALS['db'];


// GET: Fetch all sales
$router->get('/sales', function () use ($db) {

    $statement = $db->prepare(
        "SELECT * FROM sales ORDER BY id DESC"
    );

    $statement->execute();

    $result = $statement->get_result();

    $sales = $result->fetch_all(MYSQLI_ASSOC);

    echo json_encode([
        "success" => true,
        "sales" => $sales
    ]);
});


// POST: Record a new sale
$router->post('/sales', function () use ($db) {

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid request data."
        ]);
        return;
    }

    $productId = filter_var(
        $data['product_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $customerId = ($data['customer_id'] ?? '') === ''
        ? null
        : filter_var($data['customer_id'], FILTER_VALIDATE_INT);

    $quantity = filter_var(
        $data['quantity'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (
        !$productId || !$quantity || $quantity < 1 ||
        (($data['customer_id'] ?? '') !== '' && !$customerId)
    ) {

        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Enter a valid product, customer and quantity."
        ]);

        return;
    }

    try {
        $db->begin_transaction();

        // Find and lock the product
        $statement = $db->prepare(
            "SELECT * FROM products WHERE id = ? FOR UPDATE"
        );

        $statement->bind_param("i", $productId);
        $statement->execute();

        $product = $statement->get_result()->fetch_assoc();

        if (!$product) {
            throw new Exception("Product not found.");
        }

        if ($product['quantity'] < $quantity) {
            throw new Exception("Not enough stock available.");
        }

        // Get customer details and WhatsApp number
        $customerName = null;
        $customerPhone = trim($data['customer_phone'] ?? '');

        if ($customerId !== null) {

            $statement = $db->prepare(
                "SELECT name, phone FROM customers WHERE id = ?"
            );

            $statement->bind_param("i", $customerId);
            $statement->execute();

            $customer = $statement->get_result()->fetch_assoc();

            if (!$customer) {
                throw new Exception("Customer not found.");
            }

            $customerName = $customer['name'];

            if ($customerPhone === '') {
                $customerPhone = $customer['phone'];
            }
        }

        $unitPrice = (float)$product['price'];
        $total = $unitPrice * $quantity;

        // Reduce product stock
        $statement = $db->prepare(
            "UPDATE products SET quantity = quantity - ? WHERE id = ?"
        );

        $statement->bind_param("ii", $quantity, $productId);
        $statement->execute();

        // Save the sale
        $statement = $db->prepare(
            "INSERT INTO sales
            (product_id, customer_id, product_name, customer_name,
             customer_phone, quantity, unit_price, total)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        );

        $statement->bind_param(
            "iisssidd",
            $productId,
            $customerId,
            $product['name'],
            $customerName,
            $customerPhone,
            $quantity,
            $unitPrice,
            $total
        );

        $statement->execute();

        $saleId = $db->insert_id;

        $db->commit();

        http_response_code(201);

        echo json_encode([
            "success" => true,
            "message" => "Sale recorded successfully.",
            "id" => $saleId,
            "total" => $total
        ]);

    } catch (Throwable $error) {

        $db->rollback();

        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => $error->getMessage()
        ]);
    }
});


// PUT: Update an existing sale
$router->put('/sales', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid request data."
        ]);
        return;
    }

    $productId = filter_var(
        $data['product_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $customerId = ($data['customer_id'] ?? '') === ''
        ? null
        : filter_var($data['customer_id'], FILTER_VALIDATE_INT);

    $quantity = filter_var(
        $data['quantity'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (
        !$id || !$productId || !$quantity || $quantity < 1 ||
        (($data['customer_id'] ?? '') !== '' && !$customerId)
    ) {

        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Invalid sale information."
        ]);

        return;
    }

    try {
        $db->begin_transaction();

        // Find the existing sale
        $statement = $db->prepare(
            "SELECT * FROM sales WHERE id = ? FOR UPDATE"
        );

        $statement->bind_param("i", $id);
        $statement->execute();

        $oldSale = $statement->get_result()->fetch_assoc();

        if (!$oldSale) {
            throw new Exception("Sale not found.");
        }

        // Restore stock from the original sale
        if ($oldSale['product_id'] !== null) {

            $statement = $db->prepare(
                "UPDATE products SET quantity = quantity + ? WHERE id = ?"
            );

            $statement->bind_param(
                "ii",
                $oldSale['quantity'],
                $oldSale['product_id']
            );

            $statement->execute();
        }

        // Find the new product
        $statement = $db->prepare(
            "SELECT * FROM products WHERE id = ? FOR UPDATE"
        );

        $statement->bind_param("i", $productId);
        $statement->execute();

        $product = $statement->get_result()->fetch_assoc();

        if (!$product) {
            throw new Exception("Product not found.");
        }

        if ($product['quantity'] < $quantity) {
            throw new Exception("Not enough stock available.");
        }

        // Get customer details and WhatsApp number
        $customerName = null;
        $customerPhone = trim($data['customer_phone'] ?? '');

        if ($customerId !== null) {

            $statement = $db->prepare(
                "SELECT name, phone FROM customers WHERE id = ?"
            );

            $statement->bind_param("i", $customerId);
            $statement->execute();

            $customer = $statement->get_result()->fetch_assoc();

            if (!$customer) {
                throw new Exception("Customer not found.");
            }

            $customerName = $customer['name'];

            if ($customerPhone === '') {
                $customerPhone = $customer['phone'];
            }
        }

        $unitPrice = (float)$product['price'];
        $total = $unitPrice * $quantity;

        // Deduct the updated stock
        $statement = $db->prepare(
            "UPDATE products SET quantity = quantity - ? WHERE id = ?"
        );

        $statement->bind_param("ii", $quantity, $productId);
        $statement->execute();

        // Update the sale
        $statement = $db->prepare(
            "UPDATE sales
             SET product_id = ?, customer_id = ?, product_name = ?,
                 customer_name = ?, customer_phone = ?, quantity = ?,
                 unit_price = ?, total = ?
             WHERE id = ?"
        );

        $statement->bind_param(
            "iisssiddi",
            $productId,
            $customerId,
            $product['name'],
            $customerName,
            $customerPhone,
            $quantity,
            $unitPrice,
            $total,
            $id
        );

        $statement->execute();

        $db->commit();

        echo json_encode([
            "success" => true,
            "message" => "Sale updated successfully."
        ]);

    } catch (Throwable $error) {

        $db->rollback();

        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => $error->getMessage()
        ]);
    }
});


// DELETE: Delete a sale
$router->delete('/sales', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "A valid sale ID is required."
        ]);

        return;
    }

    try {
        $db->begin_transaction();

        // Find the sale
        $statement = $db->prepare(
            "SELECT * FROM sales WHERE id = ? FOR UPDATE"
        );

        $statement->bind_param("i", $id);
        $statement->execute();

        $sale = $statement->get_result()->fetch_assoc();

        if (!$sale) {
            throw new Exception("Sale not found.");
        }

        // Restore the product stock
        if ($sale['product_id'] !== null) {

            $statement = $db->prepare(
                "UPDATE products SET quantity = quantity + ? WHERE id = ?"
            );

            $statement->bind_param(
                "ii",
                $sale['quantity'],
                $sale['product_id']
            );

            $statement->execute();
        }

        // Delete the sale
        $statement = $db->prepare(
            "DELETE FROM sales WHERE id = ?"
        );

        $statement->bind_param("i", $id);
        $statement->execute();

        $db->commit();

        echo json_encode([
            "success" => true,
            "message" => "Sale deleted successfully."
        ]);

    } catch (Throwable $error) {

        $db->rollback();

        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => $error->getMessage()
        ]);
    }
});

?>
