import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import api from '../utils/api'
import { formatCurrency, currentMonth, formatMonth } from '../utils/format'

export default function BudgetsPage() {
  const [month, setMonth]         = useState(currentMonth())
  const [budgets, setBudgets]     = useState([])
  const [categories, setCategories] = useState([])
  const [actuals, setActuals]     = useState([])
  const [editId, setEditId]       = useState(null)
  const [editAmt, setEditAmt]     = useState('')
  const [newCat, setNewCat]       = useState('')
  const [newAmt, setNewAmt]       = useState('')
  const [showAdd, setShowAdd]     = useState(false)

  const load = async () => {
    const [b, c, a] = await Promise.all([
      api.get(`/budgets?month=${month}`),
      api.get('/categories'),
      api.get(`/analytics/budget-vs-actuals?month=${month}`),
    ])
    setBudgets(b.data)
    setCategories(c.data)
    setActuals(a.data)
  }

  useEffect(() => { load() }, [month])

  const save = async (categoryId, amount) => {
    await api.put('/budgets', { categoryId, month, amount: parseFloat(amount) })
    setEditId(null); setShowAdd(false); setNewCat(''); setNewAmt('')
    load()
  }

  const del = async (id) => {
    if (!confirm('Delete this budget?')) return
    await api.delete(`/budgets/${id}`)
    load()
  }

  const budgetedIds = new Set(budgets.map(b => b.categoryId))
  const unbudgeted  = categories.filter(c => !budgetedIds.has(c.id))

  const getActual = (catId) => actuals.find(a => a.categoryId === catId)

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
        <div className="flex items-center gap-3">
          <input type="month" className="input w-auto" value={month} onChange={e => setMonth(e.target.value)} />
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Add budget
          </button>
        </div>
      </div>

      <p className="text-gray-500 text-sm -mt-2">{formatMonth(month)}</p>

      {showAdd && (
        <div className="card border-blue-200 border-2 space-y-3">
          <h3 className="font-medium text-gray-900">New budget</h3>
          <div className="flex gap-3">
            <select className="input flex-1" value={newCat} onChange={e => setNewCat(e.target.value)}>
              <option value="">Select category…</option>
              {unbudgeted.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="input w-32" type="number" placeholder="Amount" value={newAmt} onChange={e => setNewAmt(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={!newCat || !newAmt} onClick={() => save(newCat, newAmt)}>Save</button>
            <button className="btn-secondary" onClick={() => { setShowAdd(false); setNewCat(''); setNewAmt('') }}>Cancel</button>
          </div>
        </div>
      )}

      {budgets.length === 0 && !showAdd && (
        <div className="card text-center py-16 border-dashed border-2 border-gray-200">
          <p className="text-gray-400 mb-3">No budgets set for {formatMonth(month)}</p>
          <button className="btn-primary" onClick={() => setShowAdd(true)}>Set your first budget</button>
        </div>
      )}

      <div className="space-y-3">
        {budgets.map(b => {
          const actual = getActual(b.categoryId)
          const spent  = actual?.actual ?? 0
          const pct    = b.amount > 0 ? Math.min((spent / b.amount) * 100, 100) : 0
          const over   = spent > b.amount

          return (
            <div key={b.id} className="card">
              {editId === b.id ? (
                <div className="flex items-center gap-3">
                  <span className="font-medium text-gray-900 flex-1">{b.category?.name}</span>
                  <input className="input w-32" type="number" value={editAmt} onChange={e => setEditAmt(e.target.value)} autoFocus />
                  <button onClick={() => save(b.categoryId, editAmt)} className="p-1.5 text-green-600 hover:bg-green-50 rounded"><Check size={16} /></button>
                  <button onClick={() => setEditId(null)} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded"><X size={16} /></button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ background: b.category?.color }} />
                      <span className="font-medium text-gray-900">{b.category?.name}</span>
                      {over && <span className="badge bg-red-100 text-red-600">Over budget</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-semibold ${over ? 'text-red-600' : 'text-gray-700'}`}>
                        {formatCurrency(spent)} <span className="font-normal text-gray-400">/ {formatCurrency(b.amount)}</span>
                      </span>
                      <button onClick={() => { setEditId(b.id); setEditAmt(b.amount) }} className="p-1 text-gray-300 hover:text-gray-600 rounded"><Pencil size={13} /></button>
                      <button onClick={() => del(b.id)} className="p-1 text-gray-300 hover:text-red-500 rounded"><Trash2 size={13} /></button>
                    </div>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${over ? 'bg-red-500' : pct >= 90 ? 'bg-orange-400' : 'bg-blue-500'}`}
                      style={{ width: `${pct}%`, transition: 'width 0.3s' }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{Math.round(pct)}% used · {formatCurrency(Math.max(b.amount - spent, 0))} remaining</p>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
