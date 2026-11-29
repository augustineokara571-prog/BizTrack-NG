
<?php

class Router
{
    private $routes = [];

    public function get($path, $callback)
    {
        $this->routes['GET'][$path] = $callback;
    }

    public function post($path, $callback)
    {
        $this->routes['POST'][$path] = $callback;
    }

    public function put($path, $callback)
    {
        $this->routes['PUT'][$path] = $callback;
    }

    public function delete($path, $callback)
    {
        $this->routes['DELETE'][$path] = $callback;
    }

    public function resolve()
    {
        $method = $_SERVER['REQUEST_METHOD'];

        $path = parse_url(
            $_SERVER['REQUEST_URI'],
            PHP_URL_PATH
        );

        // Remove the backend folder from the URL
        $basePath = '/biztrack-api';

        if (strpos($path, $basePath) === 0) {
            $path = substr($path, strlen($basePath));
        }

        $path = rtrim($path, '/') ?: '/';

        $callback = $this->routes[$method][$path] ?? null;

        if (!$callback) {
            http_response_code(404);

            echo json_encode([
                'success' => false,
                'message' => 'Route not found'
            ]);

            return;
        }

        call_user_func($callback);
    }
}
