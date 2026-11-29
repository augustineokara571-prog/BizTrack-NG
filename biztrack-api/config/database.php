
<?php

class Database
{
    public $connection;

    public function __construct()
    {
        $this->connect();
    }

    private function connect()
    {
        try {
            $host = getenv("DB_HOST") ?: "localhost";
            $username = getenv("DB_USERNAME") ?: "root";
            $password = getenv("DB_PASSWORD") ?: "";
            $database = getenv("DB_DATABASE") ?: "biztrack_ng";
            $port = (int) (getenv("DB_PORT") ?: 3306);

            $this->connection = new mysqli(
                $host,
                $username,
                $password,
                $database,
                $port
            );

            $this->connection->set_charset("utf8mb4");

        } catch (mysqli_sql_exception $error) {
            throw new Exception("Database connection failed.");
        }
    }
}
