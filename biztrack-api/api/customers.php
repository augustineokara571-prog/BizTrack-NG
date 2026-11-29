<?php

/** @var mysqli $db */
$db = $GLOBALS['db'];

// GET: Fetch all customers
$router->get('/customers', function () use ($db) {

    $statement = $db->prepare(
        "SELECT * FROM customers ORDER BY id DESC"
    );

    $statement->execute();

    $result = $statement->get_result();

    $customers = $result->fetch_all(MYSQLI_ASSOC);

    echo json_encode([
        "success" => true,
        "customers" => $customers
    ]);
});


// POST: Add a new customer
$router->post('/customers', function () use ($db) {

    $data = json_decode(file_get_contents("php://input"), true);

    $name = trim($data['name'] ?? '');
    $phone = trim($data['phone'] ?? '');
    $email = trim($data['email'] ?? '');

    if ($name === '') {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Customer name is required."
        ]);

        return;
    }

    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Enter a valid email address."
        ]);

        return;
    }

    $statement = $db->prepare(
        "INSERT INTO customers (name, phone, email)
         VALUES (?, ?, ?)"
    );

    $statement->bind_param("sss", $name, $phone, $email);

    $statement->execute();

    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "Customer added successfully.",
        "id" => $db->insert_id
    ]);
});


// PUT: Update an existing customer
$router->put('/customers', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    $data = json_decode(file_get_contents("php://input"), true);

    $name = trim($data['name'] ?? '');
    $phone = trim($data['phone'] ?? '');
    $email = trim($data['email'] ?? '');

    if (!$id || $name === '') {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "A valid customer ID and name are required."
        ]);

        return;
    }

    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Enter a valid email address."
        ]);

        return;
    }

    $statement = $db->prepare(
        "UPDATE customers
         SET name = ?, phone = ?, email = ?
         WHERE id = ?"
    );

    $statement->bind_param("sssi", $name, $phone, $email, $id);

    $statement->execute();

    if ($statement->affected_rows === 0) {
        $check = $db->prepare("SELECT id FROM customers WHERE id = ?");
        $check->bind_param("i", $id);
        $check->execute();

        if (!$check->get_result()->num_rows) {
            http_response_code(404);

            echo json_encode([
                "success" => false,
                "message" => "Customer not found."
            ]);

            return;
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Customer updated successfully."
    ]);
});


// DELETE: Delete a customer
$router->delete('/customers', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "A valid customer ID is required."
        ]);

        return;
    }

    $statement = $db->prepare(
        "DELETE FROM customers WHERE id = ?"
    );

    $statement->bind_param("i", $id);
    $statement->execute();

    if ($statement->affected_rows === 0) {
        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Customer not found."
        ]);

        return;
    }

    echo json_encode([
        "success" => true,
        "message" => "Customer deleted successfully."
    ]);
});