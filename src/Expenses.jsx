
import { useEffect, useState } from 'react'
import {
  Wallet,
  Plus,
  Search,
  TrendingDown,
  Trash2,
  Pencil,
  X,
} from 'lucide-react'
import { api } from './api'

function formatExpenseDate(date) {
  if (!date) return ''

  const parsedDate = new Date(String(date).replace(' ', 'T'))

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return parsedDate.toLocaleString('en-NG')
}

export default function Expenses() {
  const [expenses, setExpenses] = useState([])

  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Stock Purchase')
  const [amount, setAmount] = useState('')
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function refreshExpenses() {
    const data = await api.getExpenses()

    const formattedExpenses = (data.expenses || []).map((expense) => ({
      ...expense,
      id: Number(expense.id),
      amount: Number(expense.amount),
      date: formatExpenseDate(expense.expense_date),
    }))

    setExpenses(formattedExpenses)
  }

  useEffect(() => {
    async function loadExpenses() {
      try {
        setError('')
        await refreshExpenses()
      } catch (err) {
        setError(err.message || 'Unable to load expenses.')
      } finally {
        setLoading(false)
      }
    }

    loadExpenses()
  }, [])

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  )

  const filteredExpenses = expenses.filter((expense) =>
    `${expense.description} ${expense.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  function resetForm() {
    setDescription('')
    setCategory('Stock Purchase')
    setAmount('')
    setEditingId(null)
  }

  async function addExpense(e) {
    e.preventDefault()

    if (
      !description.trim() ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
    ) {
      alert('Please enter a description and a valid amount.')
      return
    }

    const expenseData = {
      description: description.trim(),
      category,
      amount: Number(amount),
    }

    try {
      setSaving(true)
      setError('')

      if (editingId !== null) {
        await api.updateExpense(editingId, expenseData)
        await refreshExpenses()

        alert('Expense updated successfully!')
      } else {
        await api.addExpense(expenseData)
        await refreshExpenses()

        alert('Expense added successfully!')
      }

      resetForm()
    } catch (err) {
      setError(err.message || 'Unable to save expense.')
      alert(err.message || 'Unable to save expense.')
    } finally {
      setSaving(false)
    }
  }

  function editExpense(expense) {
    setEditingId(expense.id)
    setDescription(expense.description)
    setCategory(expense.category)
    setAmount(String(expense.amount))

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function deleteExpense(id) {
    if (!window.confirm('Are you sure you want to delete this expense?')) {
      return
    }

    try {
      setError('')

      await api.deleteExpense(id)
      await refreshExpenses()

      if (editingId === id) {
        resetForm()
      }

      alert('Expense deleted successfully!')
    } catch (err) {
      setError(err.message || 'Unable to delete expense.')
      alert(err.message || 'Unable to delete expense.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] p-5 md:p-8">
        <p className="text-sm text-slate-500">
          Loading expenses from your database...
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-5 md:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Expenses Management
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Track and manage your business spending.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Total Expenses */}
      <div className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-red-50 p-3 text-red-600">
            <TrendingDown size={24} />
          </div>

          <div>
            <p className="text-sm text-slate-500">Total Expenses</p>

            <h2 className="text-2xl font-bold text-slate-800">
              ₦{totalExpenses.toLocaleString('en-NG')}
            </h2>
          </div>
        </div>
      </div>

      {/* Expense Form and Overview */}
      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={addExpense}
          className="rounded-2xl bg-white p-6 shadow-sm"
        >
          <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-slate-800">
            {editingId !== null ? (
              <Pencil size={20} />
            ) : (
              <Plus size={20} />
            )}

            {editingId !== null ? 'Edit Expense' : 'Record New Expense'}
          </h2>

          <label className="mb-2 block text-sm font-medium text-slate-600">
            Description
          </label>

          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Shop electricity bill"
            className="mb-4 w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />

          <label className="mb-2 block text-sm font-medium text-slate-600">
            Category
          </label>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mb-4 w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          >
            <option>Stock Purchase</option>
            <option>Rent</option>
            <option>Electricity</option>
            <option>Transportation</option>
            <option>Staff Salary</option>
            <option>Maintenance</option>
            <option>Other</option>
          </select>

          <label className="mb-2 block text-sm font-medium text-slate-600">
            Amount (₦)
          </label>

          <input
            type="number"
            required
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount"
            className="mb-5 w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {editingId !== null ? (
              <Pencil size={18} />
            ) : (
              <Plus size={18} />
            )}

            {saving
              ? 'Saving...'
              : editingId !== null
                ? 'Update Expense'
                : 'Add Expense'}
          </button>

          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-3 font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <X size={18} />
              Cancel Editing
            </button>
          )}
        </form>

        {/* Expense Overview */}
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Wallet className="text-emerald-600" size={22} />

            <h2 className="text-lg font-semibold text-slate-800">
              Expense Overview
            </h2>
          </div>

          <p className="mb-2 text-sm text-slate-500">
            Total recorded expenses
          </p>

          <p className="text-3xl font-bold text-slate-800">
            ₦{totalExpenses.toLocaleString('en-NG')}
          </p>

          <p className="mt-4 text-sm text-slate-500">
            {expenses.length} expense transaction(s) recorded.
          </p>
        </div>
      </div>

      {/* Expense History */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <h2 className="text-lg font-semibold text-slate-800">
            Expense History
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
              placeholder="Search expenses..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-4 outline-none focus:border-emerald-500 md:w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 text-sm text-slate-500">
                <th className="py-3 pr-4">Description</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredExpenses.map((expense) => (
                <tr key={expense.id} className="border-b border-slate-50">
                  <td className="py-4 pr-4 font-medium text-slate-700">
                    {expense.description}
                  </td>

                  <td className="py-4 pr-4 text-slate-500">
                    {expense.category}
                  </td>

                  <td className="py-4 pr-4 text-sm text-slate-500">
                    {expense.date}
                  </td>

                  <td className="py-4 pr-4 font-semibold text-slate-800">
                    ₦{Number(expense.amount).toLocaleString('en-NG')}
                  </td>

                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => editExpense(expense)}
                        className="rounded-lg p-2 text-blue-500 transition hover:bg-blue-50"
                        title="Edit expense"
                      >
                        <Pencil size={18} />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteExpense(expense.id)}
                        className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                        title="Delete expense"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredExpenses.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="py-10 text-center text-slate-400"
                  >
                    No expenses found.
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
