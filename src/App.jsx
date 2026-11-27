
import { useEffect, useState } from 'react'
import Inventory from './Inventory'
import Sales from './Sales'
import Expenses from './Expenses'
import Customers from './Customers'
import Reports from './Reports'
import { api } from './api'

import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Wallet,
  Users,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Plus,
  Menu,
} from 'lucide-react'

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Inventory', icon: Package },
  { label: 'Sales', icon: ShoppingCart },
  { label: 'Expenses', icon: Wallet },
  { label: 'Customers', icon: Users },
  { label: 'Reports', icon: ChartNoAxesCombined },
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [chartPeriod, setChartPeriod] = useState('This week')

  const [products, setProducts] = useState([])
  const [sales, setSales] = useState([])
  const [expenses, setExpenses] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load dashboard records from MySQL
  useEffect(() => {
    if (activePage !== 'Dashboard') return

    const loadDashboardData = async () => {
      try {
        setLoading(true)
        setError('')

        const [productsData, salesData, expensesData] =
          await Promise.all([
            api.getProducts(),
            api.getSales(),
            api.getExpenses(),
          ])

        setProducts(
          (productsData.products || []).map((product) => ({
            ...product,
            price: Number(product.price || 0),
            quantity: Number(product.quantity || 0),
          }))
        )

        setSales(
          (salesData.sales || []).map((sale) => ({
            ...sale,
            quantity: Number(sale.quantity || 0),
            price: Number(sale.unit_price || sale.price || 0),
            total: Number(sale.total || 0),
            productName: sale.product_name || sale.productName || '',
            date: sale.sale_date || sale.created_at || sale.date || '',
          }))
        )

        setExpenses(
          (expensesData.expenses || []).map((expense) => ({
            ...expense,
            amount: Number(expense.amount || 0),
          }))
        )
      } catch (err) {
        setError(err.message || 'Unable to load dashboard records.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [activePage])

  // Calculate business figures
  const totalSales = sales.reduce(
    (sum, sale) => sum + Number(sale.total || 0),
    0
  )

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  )

  const netProfit = totalSales - totalExpenses
  const recentTransactions = sales.slice(0, 5)
  const today = new Date()

  const getSaleDate = (sale) => {
    const value = sale.date

    if (!value) return new Date(NaN)

    return new Date(String(value).replace(' ', 'T'))
  }

  const formatSaleDate = (sale) => {
    const date = getSaleDate(sale)

    if (Number.isNaN(date.getTime())) return 'Date unavailable'

    return date.toLocaleString('en-NG')
  }

  // Sales chart data
  let chartData = []

  if (chartPeriod === 'This week') {
    const monday = new Date(today)
    monday.setHours(0, 0, 0, 0)

    const day = monday.getDay()
    monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1))

    chartData = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
      (label, index) => {
        const date = new Date(monday)
        date.setDate(monday.getDate() + index)

        const total = sales.reduce((sum, sale) => {
          const saleDate = getSaleDate(sale)

          if (
            !Number.isNaN(saleDate.getTime()) &&
            saleDate.toDateString() === date.toDateString()
          ) {
            return sum + Number(sale.total || 0)
          }

          return sum
        }, 0)

        return { label, total }
      }
    )
  } else if (chartPeriod === 'This month') {
    const daysInMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0
    ).getDate()

    chartData = Array.from({ length: daysInMonth }, (_, index) => {
      const date = new Date(
        today.getFullYear(),
        today.getMonth(),
        index + 1
      )

      const total = sales.reduce((sum, sale) => {
        const saleDate = getSaleDate(sale)

        if (
          !Number.isNaN(saleDate.getTime()) &&
          saleDate.toDateString() === date.toDateString()
        ) {
          return sum + Number(sale.total || 0)
        }

        return sum
      }, 0)

      return { label: String(index + 1), total }
    })
  } else {
    chartData = Array.from({ length: 12 }, (_, index) => {
      const total = sales.reduce((sum, sale) => {
        const saleDate = getSaleDate(sale)

        if (
          !Number.isNaN(saleDate.getTime()) &&
          saleDate.getFullYear() === today.getFullYear() &&
          saleDate.getMonth() === index
        ) {
          return sum + Number(sale.total || 0)
        }

        return sum
      }, 0)

      return {
        label: new Date(today.getFullYear(), index, 1)
          .toLocaleString('en-US', { month: 'short' }),
        total,
      }
    })
  }

  const maxChartValue = Math.max(
    ...chartData.map((item) => item.total),
    1
  )

  // Dashboard statistics
  const stats = [
    {
      title: 'Total Sales',
      amount: `₦${totalSales.toLocaleString('en-NG')}`,
    },
    {
      title: 'Total Expenses',
      amount: `₦${totalExpenses.toLocaleString('en-NG')}`,
    },
    {
      title: 'Net Profit',
      amount: `₦${netProfit.toLocaleString('en-NG')}`,
    },
    {
      title: 'Total Products',
      amount: products.length.toLocaleString('en-NG'),
    },
  ]

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 md:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#101C2C] px-5 py-7 text-white md:flex">
        <h1 className="text-2xl font-bold tracking-tight">
          BizTrack <span className="text-emerald-400">NG</span>
        </h1>

        <p className="mt-1 text-xs text-slate-400">
          Business management made easy
        </p>

        <p className="mb-3 mt-12 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Main menu
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.label}
                onClick={() => setActivePage(item.label)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  activePage === item.label
                    ? 'bg-emerald-500 font-semibold text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon size={19} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="mt-auto rounded-2xl bg-slate-800 p-4">
          <Settings size={20} className="text-emerald-400" />
          <p className="mt-3 text-sm font-semibold">Need help?</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Manage your business with confidence.
          </p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-8">
        {activePage === 'Inventory' ? (
          <Inventory />
        ) : activePage === 'Sales' ? (
          <Sales />
        ) : activePage === 'Expenses' ? (
          <Expenses />
        ) : activePage === 'Customers' ? (
          <Customers />
        ) : activePage === 'Reports' ? (
          <Reports />
        ) : (
          <>
            <header className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 md:hidden">
                  <Menu size={22} />
                  <h1 className="text-xl font-bold">
                    BizTrack <span className="text-emerald-600">NG</span>
                  </h1>
                </div>

                <h2 className="mt-2 text-2xl font-bold text-slate-900 md:mt-0">
                  Dashboard
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Welcome back! Here's what's happening with your business.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600">
                  <Bell size={19} />
                </button>

                <div className="flex items-center gap-3 rounded-xl bg-white p-2 pr-4 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                    AO
                  </div>

                  <div>
                    <p className="text-sm font-semibold">Admin User</p>
                    <p className="text-xs text-slate-500">Business Owner</p>
                  </div>
                </div>
              </div>
            </header>

            {loading && (
              <p className="mt-6 text-sm text-slate-500">
                Loading your business records...
              </p>
            )}

            {error && (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Dashboard Statistics */}
            <section className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.title}
                  className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm text-slate-500">
                    {stat.title}
                  </p>

                  <h3 className="mt-3 text-2xl font-bold text-slate-900">
                    {stat.amount}
                  </h3>

                  <div className="mt-3 text-xs text-slate-400">
                    Updated from your business records
                  </div>
                </div>
              ))}
            </section>

            {/* Sales Overview and Quick Actions */}
            <section className="mt-8 grid gap-5 xl:grid-cols-3">
              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm xl:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Sales Overview
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Your business performance
                    </p>
                  </div>

                  <select
                    value={chartPeriod}
                    onChange={(e) => setChartPeriod(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none"
                  >
                    <option>This week</option>
                    <option>This month</option>
                    <option>This year</option>
                  </select>
                </div>

                <div className="mt-8 flex h-56 items-end justify-between gap-2 overflow-x-auto border-b border-slate-100 px-2">
                  {chartData.map((item, index) => (
                    <div
                      key={index}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div
                        className="w-full max-w-12 rounded-t-lg bg-emerald-500 transition hover:bg-emerald-600"
                        style={{
                          height: `${
                            item.total > 0
                              ? Math.max(
                                  (item.total / maxChartValue) * 85,
                                  3
                                )
                              : 0
                          }%`,
                        }}
                        title={`₦${item.total.toLocaleString('en-NG')}`}
                      />

                      <span className="pb-2 text-xs text-slate-400">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-slate-900">
                  Quick Actions
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Manage your business quickly
                </p>

                <div className="mt-6 space-y-3">
                  <button
                    onClick={() => setActivePage('Inventory')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600"
                  >
                    <Plus size={18} /> Add New Product
                  </button>

                  <button
                    onClick={() => setActivePage('Sales')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ShoppingCart size={18} /> Record a Sale
                  </button>

                  <button
                    onClick={() => setActivePage('Expenses')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Wallet size={18} /> Add an Expense
                  </button>
                </div>
              </div>
            </section>

            {/* Recent Transactions */}
            <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Recent Transactions
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Your latest business activities
                  </p>
                </div>

                <button
                  onClick={() => setActivePage('Sales')}
                  className="text-sm font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  View all
                </button>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                      <th className="pb-4 font-medium">Product</th>
                      <th className="pb-4 font-medium">Quantity</th>
                      <th className="pb-4 font-medium">Unit Price</th>
                      <th className="pb-4 font-medium">Total</th>
                      <th className="pb-4 font-medium">Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentTransactions.map((sale) => (
                      <tr
                        key={sale.id}
                        className="border-b border-slate-50 last:border-0"
                      >
                        <td className="py-4 font-semibold text-slate-800">
                          {sale.productName}
                        </td>

                        <td className="py-4 text-slate-500">
                          {sale.quantity}
                        </td>

                        <td className="py-4 text-slate-500">
                          ₦{Number(sale.price).toLocaleString('en-NG')}
                        </td>

                        <td className="py-4 font-semibold text-slate-800">
                          ₦{Number(sale.total).toLocaleString('en-NG')}
                        </td>

                        <td className="py-4 text-slate-500">
                          {formatSaleDate(sale)}
                        </td>
                      </tr>
                    ))}

                    {recentTransactions.length === 0 && !loading && (
                      <tr>
                        <td
                          colSpan="5"
                          className="py-10 text-center text-slate-400"
                        >
                          No sales recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <footer className="py-8 text-center text-xs text-slate-400">
              © 2026 BizTrack NG. All rights reserved.
            </footer>
          </>
        )}
      </main>
    </div>
  )
}

export default App
