
import { useEffect, useState } from 'react'
import {
  Users,
  Plus,
  Search,
  Phone,
  Trash2,
  Pencil,
  X,
} from 'lucide-react'
import { api } from './api'

export default function Customers() {
  const [customers, setCustomers] = useState([])

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Load customers from MySQL
  async function loadCustomers() {
    try {
      setError('')
      const data = await api.getCustomers()
      setCustomers(data.customers || [])
    } catch (error) {
      setError(error.message || 'Could not load customers.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const filteredCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.phone || ''} ${customer.email || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  function resetForm() {
    setName('')
    setPhone('')
    setEmail('')
    setEditingId(null)
  }

  async function saveCustomer(e) {
    e.preventDefault()

    if (!name.trim() || !phone.trim()) {
      alert('Please enter the customer name and phone number.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const customerData = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
      }

      if (editingId !== null) {
        await api.updateCustomer(editingId, customerData)
        alert('Customer updated successfully!')
      } else {
        await api.addCustomer(customerData)
        alert('Customer added successfully!')
      }

      resetForm()
      await loadCustomers()
    } catch (error) {
      setError(error.message || 'Could not save customer.')
      alert(error.message || 'Could not save customer.')
    } finally {
      setSaving(false)
    }
  }

  function editCustomer(customer) {
    setEditingId(customer.id)
    setName(customer.name)
    setPhone(customer.phone || '')
    setEmail(customer.email || '')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  async function deleteCustomer(id) {
    if (!window.confirm('Are you sure you want to delete this customer?')) {
      return
    }

    try {
      setError('')
      await api.deleteCustomer(id)

      if (editingId === id) {
        resetForm()
      }

      await loadCustomers()
      alert('Customer deleted successfully!')
    } catch (error) {
      setError(error.message || 'Could not delete customer.')
      alert(error.message || 'Could not delete customer.')
    }
  }

  function formatDate(date) {
    if (!date) return '—'

    const parsedDate = new Date(
      date.includes('T') ? date : date.replace(' ', 'T')
    )

    if (Number.isNaN(parsedDate.getTime())) return '—'

    return parsedDate.toLocaleDateString()
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-5 md:p-8">

      {/* Page Heading */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Customers Management
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage your customers and their contact information.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Customer Summary */}
      <div className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">

          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <Users size={24} />
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Total Customers
            </p>

            <h2 className="text-2xl font-bold text-slate-800">
              {customers.length}
            </h2>
          </div>

        </div>
      </div>

      {/* Add / Edit Customer Form */}
      <div className="mb-8 rounded-2xl bg-white p-6 shadow-sm">

        <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-slate-800">
          {editingId !== null ? <Pencil size={20} /> : <Plus size={20} />}

          {editingId !== null ? 'Edit Customer' : 'Add New Customer'}
        </h2>

        <form onSubmit={saveCustomer} className="grid gap-4 md:grid-cols-2">

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Customer Name
            </label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter customer name"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Phone Number
            </label>

            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 08012345678"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Email Address (Optional)
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="customer@example.com"
              className="w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-end gap-3">

            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {editingId !== null ? <Pencil size={18} /> : <Plus size={18} />}

              {saving
                ? 'Saving...'
                : editingId !== null
                  ? 'Update Customer'
                  : 'Add Customer'}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-3 font-semibold text-slate-600 transition hover:bg-slate-200"
              >
                <X size={18} />
                Cancel
              </button>
            )}

          </div>

        </form>
      </div>

      {/* Customer List */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">

        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">

          <h2 className="text-lg font-semibold text-slate-800">
            Customer List
          </h2>

          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-4 outline-none focus:border-emerald-500 md:w-64"
            />

          </div>
        </div>

        {/* Customer Table */}
        <div className="overflow-x-auto">

          <table className="w-full min-w-[650px] text-left">

            <thead>
              <tr className="border-b border-slate-100 text-sm text-slate-500">
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Phone</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Date Added</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="5" className="py-10 text-center text-slate-400">
                    Loading customers...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="border-b border-slate-50">

                      <td className="py-4 pr-4 font-medium text-slate-700">
                        {customer.name}
                      </td>

                      <td className="py-4 pr-4 text-slate-500">
                        <span className="flex items-center gap-2">
                          <Phone size={15} />
                          {customer.phone}
                        </span>
                      </td>

                      <td className="py-4 pr-4 text-slate-500">
                        {customer.email || '—'}
                      </td>

                      <td className="py-4 pr-4 text-sm text-slate-500">
                        {formatDate(customer.created_at)}
                      </td>

                      <td className="py-4">
                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            onClick={() => editCustomer(customer)}
                            className="rounded-lg p-2 text-blue-500 transition hover:bg-blue-50"
                            title="Edit customer"
                          >
                            <Pencil size={18} />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteCustomer(customer.id)}
                            className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                            title="Delete customer"
                          >
                            <Trash2 size={18} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  ))}

                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="py-10 text-center text-slate-400"
                      >
                        No customers found.
                      </td>
                    </tr>
                  )}
                </>
              )}

            </tbody>

          </table>
        </div>

      </div>

    </div>
  )
}
