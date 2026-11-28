
const API_URL = 'https://biztrackng.infinityfreeapp.com/biztrack-api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Something went wrong.');
  }

  return data;
}

export const api = {
  // Products
  getProducts: () => request('/products'),

  addProduct: (product) =>
    request('/products', {
      method: 'POST',
      body: JSON.stringify(product),
    }),

  updateProduct: (id, product) =>
    request(`/products?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    }),

  deleteProduct: (id) =>
    request(`/products?id=${id}`, {
      method: 'DELETE',
    }),

  // Customers
  getCustomers: () => request('/customers'),

  addCustomer: (customer) =>
    request('/customers', {
      method: 'POST',
      body: JSON.stringify(customer),
    }),

  updateCustomer: (id, customer) =>
    request(`/customers?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(customer),
    }),

  deleteCustomer: (id) =>
    request(`/customers?id=${id}`, {
      method: 'DELETE',
    }),

  // Sales
  getSales: () => request('/sales'),

  addSale: (sale) =>
    request('/sales', {
      method: 'POST',
      body: JSON.stringify(sale),
    }),

  updateSale: (id, sale) =>
    request(`/sales?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(sale),
    }),

  deleteSale: (id) =>
    request(`/sales?id=${id}`, {
      method: 'DELETE',
    }),

  // Expenses
  getExpenses: () => request('/expenses'),

  addExpense: (expense) =>
    request('/expenses', {
      method: 'POST',
      body: JSON.stringify(expense),
    }),

  updateExpense: (id, expense) =>
    request(`/expenses?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(expense),
    }),

  deleteExpense: (id) =>
    request(`/expenses?id=${id}`, {
      method: 'DELETE',
    }),
};
