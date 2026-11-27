
import { useEffect, useMemo, useState } from 'react'
import { api } from './api'

import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Wallet,
  Receipt,
  Package,
  PieChart,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

const COLORS = [
  '#059669',
  '#3B82F6',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
]

function parseDate(value) {
  if (!value) return null

  const date = new Date(String(value).replace(' ', 'T'))

  return Number.isNaN(date.getTime()) ? null : date
}

export default function Reports() {
  const [period, setPeriod] = useState('all')
  const [sales, setSales] = useState([])
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load reports data from MySQL
  useEffect(() => {
    const loadReports = async () => {
      try {
        setLoading(true)
        setError('')

        const [salesData, expensesData] = await Promise.all([
          api.getSales(),
          api.getExpenses(),
        ])

        setSales(
          (salesData.sales || []).map((sale) => ({
            ...sale,
            quantity: Number(sale.quantity || 0),
            total: Number(sale.total || 0),
            productName: sale.product_name || sale.productName || '',
            date: sale.sale_date || sale.created_at || sale.date || '',
          }))
        )

        setExpenses(
          (expensesData.expenses || []).map((expense) => ({
            ...expense,
            amount: Number(expense.amount || 0),
            date:
              expense.expense_date ||
              expense.created_at ||
              expense.date ||
              '',
          }))
        )
      } catch (err) {
        setError(err.message || 'Unable to load reports.')
      } finally {
        setLoading(false)
      }
    }

    loadReports()
  }, [])

  // Filter records by selected date range
  function isWithinPeriod(item) {
    if (period === 'all') return true

    const itemDate = parseDate(item.date)

    if (!itemDate) return false

    const now = new Date()
    const days = Number(period)

    const startDate = new Date(now)
    startDate.setDate(now.getDate() - days + 1)
    startDate.setHours(0, 0, 0, 0)

    const endDate = new Date(now)
    endDate.setHours(23, 59, 59, 999)

    return itemDate >= startDate && itemDate <= endDate
  }

  const filteredSales = sales.filter(isWithinPeriod)
  const filteredExpenses = expenses.filter(isWithinPeriod)

  const totalSales = filteredSales.reduce(
    (sum, sale) => sum + Number(sale.total || 0),
    0
  )

  const totalExpenses = filteredExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  )

  const profit = totalSales - totalExpenses

  // Sales chart
  const chartData = useMemo(() => {
    const dailyData = {}

    filteredSales.forEach((sale) => {
      const date = parseDate(sale.date)

      if (!date) return

      const label = date.toLocaleDateString('en-NG')

      dailyData[label] =
        (dailyData[label] || 0) + Number(sale.total || 0)
    })

    return Object.entries(dailyData)
      .map(([date, revenue]) => ({ date, revenue }))
      .slice(-7)
  }, [sales, period])

  // Best-selling products
  const bestSellingProducts = useMemo(() => {
    const productData = {}

    filteredSales.forEach((sale) => {
      const name = sale.productName || sale.product_name || 'Unknown Product'

      if (!productData[name]) {
        productData[name] = {
          name,
          quantity: 0,
          revenue: 0,
        }
      }

      productData[name].quantity += Number(sale.quantity || 0)
      productData[name].revenue += Number(sale.total || 0)
    })

    return Object.values(productData)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)
  }, [sales, period])

  // Expenses grouped by category
  const expenseBreakdown = useMemo(() => {
    const categoryData = {}

    filteredExpenses.forEach((expense) => {
      const category = expense.category || 'Other'

      categoryData[category] =
        (categoryData[category] || 0) + Number(expense.amount || 0)
    })

    return Object.entries(categoryData).map(([name, value]) => ({
      name,
      value,
    }))
  }, [expenses, period])

  const stats = [
    {
      title: 'Total Revenue',
      value: totalSales,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: 'Total Expenses',
      value: totalExpenses,
      icon: TrendingDown,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      title: 'Estimated Profit',
      value: profit,
      icon: Wallet,
      color: profit >= 0 ? 'text-blue-600' : 'text-red-600',
      bg: 'bg-blue-50',
    },
  ]

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-5 md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Understand your business performance at a glance.
          </p>
        </div>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="all">All time</option>
        </select>
      </div>

      {loading && (
        <p className="mb-6 text-sm text-slate-500">
          Loading your reports...
        </p>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Financial Summary */}
      <div className="mb-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.title}
              className="rounded-2xl bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.title}
                </p>

                <div className={`rounded-xl p-3 ${stat.bg} ${stat.color}`}>
                  <Icon size={22} />
                </div>
              </div>

              <h2 className="text-2xl font-bold text-slate-800">
                ₦{stat.value.toLocaleString('en-NG')}
              </h2>
            </div>
          )
        })}
      </div>

      {/* Transaction Summary */}
      <div className="mb-8 grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <ShoppingCart className="text-emerald-600" size={22} />
            <h2 className="font-semibold text-slate-800">
              Total Transactions
            </h2>
          </div>

          <p className="text-3xl font-bold text-slate-800">
            {filteredSales.length}
          </p>

          <p className="mt-2 text-sm text-slate-500">
            Recorded sales transactions
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <Receipt className="text-orange-600" size={22} />
            <h2 className="font-semibold text-slate-800">
              Expense Transactions
            </h2>
          </div>

          <p className="text-3xl font-bold text-slate-800">
            {filteredExpenses.length}
          </p>

          <p className="mt-2 text-sm text-slate-500">
            Recorded expense transactions
          </p>
        </div>
      </div>

      {/* Sales Performance */}
      <div className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <BarChart3 className="text-emerald-600" size={23} />

          <div>
            <h2 className="font-semibold text-slate-800">
              Sales Performance
            </h2>
            <p className="text-sm text-slate-500">
              Revenue grouped by sale date
            </p>
          </div>
        </div>

        {chartData.length > 0 ? (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip
                  formatter={(value) => [
                    `₦${Number(value).toLocaleString('en-NG')}`,
                    'Revenue',
                  ]}
                />
                <Bar
                  dataKey="revenue"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-16 text-center text-slate-400">
            No sales data available for this period.
          </p>
        )}
      </div>

      {/* Best Selling Products */}
      <div className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <Package className="text-blue-600" size={23} />

          <div>
            <h2 className="font-semibold text-slate-800">
              Best-Selling Products
            </h2>
            <p className="text-sm text-slate-500">
              Top 5 products by quantity sold
            </p>
          </div>
        </div>

        {bestSellingProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 text-sm text-slate-500">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 pr-4">Quantity Sold</th>
                  <th className="py-3">Revenue</th>
                </tr>
              </thead>

              <tbody>
                {bestSellingProducts.map((product) => (
                  <tr key={product.name} className="border-b border-slate-50">
                    <td className="py-4 font-medium text-slate-700">
                      {product.name}
                    </td>
                    <td className="py-4 text-slate-600">
                      {product.quantity}
                    </td>
                    <td className="py-4 font-semibold text-slate-800">
                      ₦{product.revenue.toLocaleString('en-NG')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-10 text-center text-slate-400">
            No product sales available yet.
          </p>
        )}
      </div>

      {/* Expense Breakdown */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <PieChart className="text-orange-600" size={23} />

          <div>
            <h2 className="font-semibold text-slate-800">
              Expense Breakdown
            </h2>
            <p className="text-sm text-slate-500">
              Expenses grouped by category
            </p>
          </div>
        </div>

        {expenseBreakdown.length > 0 ? (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={expenseBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {expenseBreakdown.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) =>
                    `₦${Number(value).toLocaleString('en-NG')}`
                  }
                />

                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-10 text-center text-slate-400">
            No expense data available yet.
          </p>
        )}
      </div>

      <p className="mt-6 text-xs text-slate-400">
        Note: Estimated profit is calculated as revenue minus recorded
        expenses. It may not represent your final accounting profit.
      </p>
    </div>
  )
}
