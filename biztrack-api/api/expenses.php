
<?php

/** @var mysqli $db */
$db = $GLOBALS['db'];


// GET: Fetch all expenses
$router->get('/expenses', function () use ($db) {

    $statement = $db->prepare(
        "SELECT * FROM expenses ORDER BY id DESC"
    );

    $statement->execute();

    $result = $statement->get_result();

    $expenses = $result->fetch_all(MYSQLI_ASSOC);

    echo json_encode([
        "success" => true,
        "expenses" => $expenses
    ]);
});


// POST: Add a new expense
$router->post('/expenses', function () use ($db) {

    $data = json_decode(file_get_contents("php://input"), true);

    $description = trim($data['description'] ?? '');
    $category = trim($data['category'] ?? '');
    $amount = $data['amount'] ?? null;

    if (
        $description === '' ||
        !is_numeric($amount) ||
        $amount <= 0
    ) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Enter a valid expense description and amount."
        ]);

        return;
    }

    $amount = (float)$amount;

    $statement = $db->prepare(
        "INSERT INTO expenses (description, category, amount)
         VALUES (?, ?, ?)"
    );

    $statement->bind_param(
        "ssd",
        $description,
        $category,
        $amount
    );

    $statement->execute();

    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "Expense added successfully.",
        "id" => $db->insert_id
    ]);
});


// PUT: Update an existing expense
$router->put('/expenses', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    $data = json_decode(file_get_contents("php://input"), true);

    $description = trim($data['description'] ?? '');
    $category = trim($data['category'] ?? '');
    $amount = $data['amount'] ?? null;

    if (
        !$id ||
        $description === '' ||
        !is_numeric($amount) ||
        $amount <= 0
    ) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "Invalid expense information."
        ]);

        return;
    }

    $amount = (float)$amount;

    $statement = $db->prepare(
        "UPDATE expenses
         SET description = ?, category = ?, amount = ?
         WHERE id = ?"
    );

    $statement->bind_param(
        "ssdi",
        $description,
        $category,
        $amount,
        $id
    );

    $statement->execute();

    if ($statement->affected_rows === 0) {
        $check = $db->prepare(
            "SELECT id FROM expenses WHERE id = ?"
        );

        $check->bind_param("i", $id);
        $check->execute();

        if (!$check->get_result()->num_rows) {
            http_response_code(404);

            echo json_encode([
                "success" => false,
                "message" => "Expense not found."
            ]);

            return;
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Expense updated successfully."
    ]);
});


// DELETE: Delete an expense
$router->delete('/expenses', function () use ($db) {

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        http_response_code(422);

        echo json_encode([
            "success" => false,
            "message" => "A valid expense ID is required."
        ]);

        return;
    }

    $statement = $db->prepare(
        "DELETE FROM expenses WHERE id = ?"
    );

    $statement->bind_param("i", $id);

    $statement->execute();

    if ($statement->affected_rows === 0) {
        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Expense not found."
        ]);

        return;
    }

    echo json_encode([
        "success" => true,
        "message" => "Expense deleted successfully."
    ]);
});
