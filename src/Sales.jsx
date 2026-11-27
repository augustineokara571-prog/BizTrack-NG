
import { useEffect, useState } from 'react'
import {
  ShoppingCart,
  Search,
  Plus,
  TrendingUp,
  Receipt,
  AlertTriangle,
  MessageCircle,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { api } from './api'

function formatWhatsAppNumber(phone) {
  let number = String(phone || '').replace(/\D/g, '')

  if (number.startsWith('0')) {
    number = `234${number.slice(1)}`
  }

  return number
}

function formatSaleDate(date) {
  if (!date) return ''

  const parsedDate = new Date(String(date).replace(' ', 'T'))

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return parsedDate.toLocaleString('en-NG')
}

export default function Sales() {
  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [customers, setCustomers] = useState([])

  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [customerId, setCustomerId] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function refreshData() {
    const [productsData, salesData, customersData] =
      await Promise.all([
        api.getProducts(),
        api.getSales(),
        api.getCustomers(),
      ])

    setProducts(
      (productsData.products || []).map((product) => ({
        ...product,
        id: Number(product.id),
        price: Number(product.price),
        quantity: Number(product.quantity),
      }))
    )

    setSales(
      (salesData.sales || []).map((sale) => ({
        ...sale,
        id: Number(sale.id),
        productId: sale.product_id
          ? Number(sale.product_id)
          : null,
        customerId: sale.customer_id
          ? Number(sale.customer_id)
          : null,
        productName: sale.product_name || 'Deleted Product',
        customerName: sale.customer_name || '',
        customerPhone: sale.customer_phone || '',
        quantity: Number(sale.quantity),
        price: Number(sale.unit_price),
        total: Number(sale.total),
        date: formatSaleDate(sale.sale_date),
      }))
    )

    setCustomers(customersData.customers || [])
  }

  useEffect(() => {
    async function loadSalesData() {
      try {
        setLoading(true)
        setError('')
        await refreshData()
      } catch (err) {
        setError(err.message || 'Unable to load sales data.')
      } finally {
        setLoading(false)
      }
    }

    loadSalesData()
  }, [])

  const editingSale = sales.find(
    (sale) => sale.id === editingId
  )

  const selectedProduct = products.find(
    (product) => product.id === Number(productId)
  )

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === customerId
  )

  const originalProduct = editingSale
    ? products.find(
        (product) =>
          product.id === editingSale.productId ||
          product.name === editingSale.productName
      )
    : null

  const availableQuantity = selectedProduct
    ? selectedProduct.quantity +
      (originalProduct?.id === selectedProduct.id
        ? Number(editingSale?.quantity || 0)
        : 0)
    : 0

  const outOfStockProducts = products.filter(
    (product) => product.quantity === 0
  )

  const total = selectedProduct
    ? selectedProduct.price * Number(quantity)
    : 0

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total || 0),
    0
  )

  const filteredSales = sales.filter((sale) =>
    (sale.productName || '')
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const invalidQuantity =
    !Number.isFinite(Number(quantity)) ||
    Number(quantity) <= 0 ||
    (selectedProduct && Number(quantity) > availableQuantity)

  function handleCustomerChange(e) {
    const id = e.target.value
    setCustomerId(id)

    const customer = customers.find(
      (item) => String(item.id) === id
    )

    setCustomerPhone(customer ? customer.phone : '')
  }

  function resetForm() {
    setProductId('')
    setQuantity(1)
    setCustomerId('')
    setCustomerPhone('')
    setEditingId(null)
  }

  async function recordSale(e) {
    e.preventDefault()

    if (!selectedProduct || Number(quantity) <= 0) {
      alert('Please select a product and enter a valid quantity.')
      return
    }

    if (Number(quantity) > availableQuantity) {
      alert(
        `Only ${availableQuantity} units are available. Please reduce the quantity.`
      )
      return
    }

    const formattedPhone = formatWhatsAppNumber(customerPhone)

    if (formattedPhone.length < 10 || formattedPhone.length > 15) {
      alert('Please enter a valid WhatsApp phone number.')
      return
    }

    const saleData = {
      product_id: selectedProduct.id,
      customer_id: selectedCustomer
        ? Number(selectedCustomer.id)
        : null,
      customer_phone: formattedPhone,
      quantity: Number(quantity),
    }

    try {
      setSaving(true)
      setError('')

      if (editingSale) {
        await api.updateSale(editingId, saleData)
        await refreshData()

        resetForm()
        alert('Sale updated successfully!')
      } else {
        await api.addSale(saleData)
        await refreshData()

        resetForm()
        alert('Sale recorded successfully!')
      }
    } catch (err) {
      setError(err.message || 'Unable to save this sale.')
      alert(err.message || 'Unable to save this sale.')
    } finally {
      setSaving(false)
    }
  }

  function editSale(sale) {
    const product = products.find(
      (item) =>
        item.id === sale.productId ||
        item.name === sale.productName
    )

    if (!product) {
      alert('This product could not be found in your inventory.')
      return
    }

    setEditingId(sale.id)
    setProductId(String(product.id))
    setQuantity(sale.quantity)
    setCustomerId(
      sale.customerId ? String(sale.customerId) : ''
    )
    setCustomerPhone(sale.customerPhone || '')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  async function deleteSale(sale) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the sale of ${sale.productName}?`
    )

    if (!confirmed) return

    try {
      setError('')
      await api.deleteSale(sale.id)
      await refreshData()

      if (editingId === sale.id) {
        resetForm()
      }

      alert('Sale deleted successfully! Stock has been restored.')
    } catch (err) {
      setError(err.message || 'Unable to delete this sale.')
      alert(err.message || 'Unable to delete this sale.')
    }
  }

  function shareInvoice(sale) {
    let phone = sale.customerPhone

    if (!phone) {
      const enteredPhone = window.prompt(
        'Enter the customer WhatsApp number:'
      )

      if (!enteredPhone) return

      phone = formatWhatsAppNumber(enteredPhone)

      if (phone.length < 10 || phone.length > 15) {
        alert('Please enter a valid WhatsApp phone number.')
        return
      }
    } else {
      phone = formatWhatsAppNumber(phone)
    }

    const greeting = sale.customerName
      ? `Hello ${sale.customerName}!`
      : 'Hello!'

    const message = `${greeting} Thank you for your purchase.

Here is your sales receipt:

Product: ${sale.productName}
Quantity: ${sale.quantity}
Unit Price: ₦${Number(sale.price).toLocaleString('en-NG')}
Total Amount: ₦${Number(sale.total).toLocaleString('en-NG')}

Date: ${sale.date}

Thank you for shopping with us!`

    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] p-5 md:p-8">
        <p className="text-sm text-slate-500">
          Loading sales data from your database...
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-5 md:p-8">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Sales Management
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Record sales and track your business revenue.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Revenue Summary */}
      <div className="mt-7 grid gap-5 sm:grid-cols-2">

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <TrendingUp size={24} className="text-emerald-500" />

          <p className="mt-4 text-sm text-slate-500">
            Total Revenue
          </p>

          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            ₦{totalRevenue.toLocaleString('en-NG')}
          </h2>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <Receipt size={24} className="text-blue-500" />

          <p className="mt-4 text-sm text-slate-500">
            Total Transactions
          </p>

          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {sales.length}
          </h2>
        </div>

      </div>

      {/* Out of Stock Warning */}
      {outOfStockProducts.length > 0 && (
        <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 p-5">

          <div className="flex items-center gap-2">
            <AlertTriangle size={21} className="text-red-600" />

            <h2 className="font-bold text-red-800">
              Out of Stock Alert
            </h2>
          </div>

          <p className="mt-2 text-sm text-red-700">
            The following products have run out of stock and cannot be sold:
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {outOfStockProducts.map((product) => (
              <span
                key={product.id}
                className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-red-700"
              >
                {product.name}
              </span>
            ))}
          </div>

        </div>
      )}

      {/* Record or Edit Sale */}
      <div className="mt-7 rounded-2xl bg-white p-6 shadow-sm">

        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            {editingSale ? 'Edit Sale' : 'Record a New Sale'}
          </h2>

          {editingSale && (
            <button
              type="button"
              onClick={resetForm}
              className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200"
            >
              <X size={16} />
              Cancel
            </button>
          )}
        </div>

        <form onSubmit={recordSale} className="mt-6 space-y-5">

          {/* Product Selection */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Select Product
            </label>

            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">Choose a product</option>

              {products.map((product) => {
                const optionStock =
                  product.quantity +
                  (originalProduct?.id === product.id
                    ? Number(editingSale?.quantity || 0)
                    : 0)

                return (
                  <option
                    key={product.id}
                    value={product.id}
                    disabled={optionStock === 0}
                  >
                    {product.name} — {
                      optionStock === 0
                        ? 'OUT OF STOCK'
                        : `${optionStock} available`
                    }
                  </option>
                )
              })}
            </select>
          </div>

          {/* Selected Product Details */}
          {selectedProduct && (
            <div className="rounded-xl bg-slate-50 p-4">

              <p className="text-sm text-slate-500">
                Unit Price
              </p>

              <p className="mt-1 font-semibold">
                ₦{selectedProduct.price.toLocaleString('en-NG')}
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Available stock: {availableQuantity}
              </p>

              {availableQuantity <= 5 &&
                availableQuantity > 0 && (
                  <p className="mt-2 text-sm font-semibold text-amber-600">
                    Warning: This product has low stock.
                  </p>
                )}

              {availableQuantity === 0 && (
                <p className="mt-2 text-sm font-semibold text-red-600">
                  This product is out of stock.
                </p>
              )}

            </div>
          )}

          {/* Customer Selection */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Select Existing Customer
            </label>

            <select
              value={customerId}
              onChange={handleCustomerChange}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">Choose a customer (optional)</option>

              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} — {customer.phone}
                </option>
              ))}
            </select>

            {customers.length === 0 && (
              <p className="mt-2 text-xs text-slate-500">
                No customers saved yet. Add customers in the Customers page first.
              </p>
            )}
          </div>

          {/* Quantity Sold */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Quantity Sold
            </label>

            <input
              required
              type="number"
              min="1"
              max={availableQuantity || undefined}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
            />

            {selectedProduct &&
              Number(quantity) > availableQuantity &&
              Number(quantity) > 0 && (
                <p className="mt-2 flex items-center gap-2 text-sm font-medium text-red-600">
                  <AlertTriangle size={16} />
                  Only {availableQuantity} units are available.
                </p>
              )}
          </div>

          {/* Customer WhatsApp Number */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Customer WhatsApp Number
            </label>

            <input
              required
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="e.g. 08012345678"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
            />

            <p className="mt-2 text-xs text-slate-500">
              Selecting an existing customer fills this number automatically. You can also enter a different number.
            </p>
          </div>

          {/* Total Amount */}
          <div className="rounded-xl bg-emerald-50 p-5">

            <p className="text-sm text-emerald-700">
              Total Amount
            </p>

            <h2 className="mt-1 text-2xl font-bold text-emerald-700">
              ₦{total.toLocaleString('en-NG')}
            </h2>

          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={
              saving ||
              !selectedProduct ||
              availableQuantity === 0 ||
              invalidQuantity
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-semibold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {editingSale ? <Pencil size={18} /> : <Plus size={18} />}
            {saving
              ? 'Saving...'
              : editingSale
                ? 'Update Sale'
                : 'Record Sale'}
          </button>

        </form>
      </div>

      {/* Sales History */}
      <div className="mt-7 rounded-2xl bg-white p-6 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Sales History
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your recorded transactions.
            </p>
          </div>

          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sales..."
              className="rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
            />

          </div>
        </div>

        {/* Sales Table */}
        <div className="mt-6 overflow-x-auto">

          <table className="w-full min-w-[950px] text-left text-sm">

            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <th className="pb-4">Product</th>
                <th className="pb-4">Quantity</th>
                <th className="pb-4">Unit Price</th>
                <th className="pb-4">Total</th>
                <th className="pb-4">Date</th>
                <th className="pb-4">Invoice</th>
                <th className="pb-4">Action</th>
              </tr>
            </thead>

            <tbody>

              {filteredSales.map((sale) => (
                <tr key={sale.id} className="border-b border-slate-50">

                  <td className="py-4 font-semibold">
                    {sale.productName}
                    {sale.customerName && (
                      <p className="mt-1 text-xs font-normal text-slate-400">
                        {sale.customerName}
                      </p>
                    )}
                  </td>

                  <td className="py-4">
                    {sale.quantity}
                  </td>

                  <td className="py-4">
                    ₦{sale.price.toLocaleString('en-NG')}
                  </td>

                  <td className="py-4 font-semibold">
                    ₦{sale.total.toLocaleString('en-NG')}
                  </td>

                  <td className="py-4 text-slate-500">
                    {sale.date}
                  </td>

                  <td className="py-4">
                    <button
                      type="button"
                      onClick={() => shareInvoice(sale)}
                      className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-green-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-600"
                    >
                      <MessageCircle size={16} />
                      WhatsApp
                    </button>
                  </td>

                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => editSale(sale)}
                        className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSale(sale)}
                        className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </td>

                </tr>
              ))}

              {filteredSales.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="py-10 text-center text-slate-400"
                  >
                    No sales recorded yet.
                  </td>
                </tr>
              )}

            </tbody>

          </table>
        </div>

      </div>

    </div>
  )
}
