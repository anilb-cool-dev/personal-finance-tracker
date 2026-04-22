import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts'
import { TrendingUp, TrendingDown, Minus, Upload, ArrowRight } from 'lucide-react'
import api from '../utils/api'
import { formatCurrency, formatMonth, currentMonth } from '../utils/format'

function StatCard({ label, value, sub, icon: Icon, color }) {
  return (
    <div className="card flex items-start gap-4">
      <div className={`p-2.5 rounded-lg ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

const RADIAN = Math.PI / 180
const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
  if (percent < 0.05) return null
  const r = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + r * Math.cos(-midAngle * RADIAN)
  const y = cy + r * Math.sin(-midAngle * RADIAN)
  return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11}>{`${(percent * 100).toFixed(0)}%`}</text>
}

export default function DashboardPage() {
  const month = currentMonth()
  const [summary, setSummary]     = useState(null)
  const [byCategory, setByCategory] = useState([])
  const [trends, setTrends]       = useState([])
  const [budgets, setBudgets]     = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    Promise.all([
      api.get(`/analytics/summary?month=${month}`),
      api.get(`/analytics/spending-by-category?month=${month}`),
      api.get('/analytics/monthly-trends?months=6'),
      api.get(`/analytics/budget-vs-actuals?month=${month}`),
    ]).then(([s, c, t, b]) => {
      setSummary(s.data)
      setByCategory(c.data)
      setTrends(t.data)
      setBudgets(b.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-gray-400 py-20 text-center">Loading dashboard…</div>

  const hasData = summary?.txCount > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">{formatMonth(month)}</p>
        </div>
        <Link to="/import" className="btn-primary flex items-center gap-2">
          <Upload size={15} /> Import transactions
        </Link>
      </div>

      {!hasData && (
        <div className="card text-center py-16 border-dashed border-2 border-gray-200">
          <p className="text-gray-500 mb-3">No transactions yet for this month.</p>
          <Link to="/import" className="btn-primary inline-flex items-center gap-2">
            <Upload size={15} /> Import your first file
          </Link>
        </div>
      )}

      {hasData && <>
        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Income"   value={formatCurrency(summary.income)}   icon={TrendingUp}   color="bg-green-500" />
          <StatCard label="Expenses" value={formatCurrency(summary.expenses)} icon={TrendingDown} color="bg-red-500"   />
          <StatCard
            label="Net"
            value={formatCurrency(summary.net)}
            icon={Minus}
            color={summary.net >= 0 ? 'bg-blue-500' : 'bg-orange-500'}
            sub={`${summary.txCount} transactions`}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Spending by category */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Spending by Category</h2>
              <Link to="/transactions" className="text-blue-600 text-sm flex items-center gap-1 hover:underline">
                View all <ArrowRight size={13} />
              </Link>
            </div>
            {byCategory.length === 0
              ? <p className="text-gray-400 text-sm text-center py-8">No expense data</p>
              : (
              <div className="flex gap-4">
                <ResponsiveContainer width="55%" height={220}>
                  <PieChart>
                    <Pie data={byCategory} dataKey="amount" cx="50%" cy="50%"
                      outerRadius={90} labelLine={false} label={renderLabel}>
                      {byCategory.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 overflow-y-auto max-h-56 space-y-1.5 pt-1">
                  {byCategory.map((c) => (
                    <div key={c.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                        <span className="truncate text-gray-700">{c.name}</span>
                      </div>
                      <span className="text-gray-900 font-medium ml-2 shrink-0">{formatCurrency(c.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Monthly trends */}
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">Monthly Trends</h2>
            {trends.length === 0
              ? <p className="text-gray-400 text-sm text-center py-8">No trend data</p>
              : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trends} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={m => m.slice(5)} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="income"   name="Income"   fill="#22c55e" radius={[3,3,0,0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Budget vs Actuals */}
        {budgets.length > 0 && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Budget vs Actuals</h2>
              <Link to="/budgets" className="text-blue-600 text-sm flex items-center gap-1 hover:underline">
                Manage budgets <ArrowRight size={13} />
              </Link>
            </div>
            <div className="space-y-3">
              {budgets.map((b) => (
                <div key={b.categoryId}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700 font-medium">{b.categoryName}</span>
                    <span className={`font-medium ${b.percent >= 100 ? 'text-red-600' : b.percent >= 90 ? 'text-orange-500' : 'text-gray-600'}`}>
                      {formatCurrency(b.actual)} / {formatCurrency(b.budget)}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${b.percent >= 100 ? 'bg-red-500' : b.percent >= 90 ? 'bg-orange-400' : 'bg-blue-500'}`}
                      style={{ width: `${Math.min(b.percent, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </>}
    </div>
  )
}
