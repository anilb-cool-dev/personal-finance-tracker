import { useEffect, useState, useCallback } from 'react'
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, Pencil, Check, X } from 'lucide-react'
import api from '../utils/api'
import { formatCurrency, formatDate, currentMonth } from '../utils/format'

export default function TransactionsPage() {
  const [txs, setTxs]           = useState([])
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(1)
  const [pages, setPages]       = useState(1)
  const [categories, setCategories] = useState([])
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading]   = useState(true)

  const [filters, setFilters] = useState({
    search: '', accountId: '', categoryId: '',
    startDate: '', endDate: '', minAmount: '', maxAmount: '',
  })
  const [editId, setEditId]     = useState(null)
  const [editCat, setEditCat]   = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page, limit: 50 })
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v))
    const { data } = await api.get(`/transactions?${params}`)
    setTxs(data.transactions)
    setTotal(data.total)
    setPages(data.pages)
    setLoading(false)
  }, [page, filters])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data))
    api.get('/accounts').then(r => setAccounts(r.data))
  }, [])

  const saveCategory = async (id) => {
    await api.patch(`/transactions/${id}`, { categoryId: editCat || null })
    setEditId(null)
    load()
  }

  const setFilter = (key, val) => { setFilters(f => ({ ...f, [key]: val })); setPage(1) }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <span className="text-sm text-gray-400">{total.toLocaleString()} total</span>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9" placeholder="Search description…"
              value={filters.search} onChange={e => setFilter('search', e.target.value)} />
          </div>
          <select className="input w-auto" value={filters.accountId} onChange={e => setFilter('accountId', e.target.value)}>
            <option value="">All accounts</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select className="input w-auto" value={filters.categoryId} onChange={e => setFilter('categoryId', e.target.value)}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex gap-3 flex-wrap">
          <input className="input w-36" type="date" placeholder="From"
            value={filters.startDate} onChange={e => setFilter('startDate', e.target.value)} />
          <input className="input w-36" type="date" placeholder="To"
            value={filters.endDate} onChange={e => setFilter('endDate', e.target.value)} />
          <input className="input w-28" type="number" placeholder="Min $"
            value={filters.minAmount} onChange={e => setFilter('minAmount', e.target.value)} />
          <input className="input w-28" type="number" placeholder="Max $"
            value={filters.maxAmount} onChange={e => setFilter('maxAmount', e.target.value)} />
          <button className="btn-secondary text-sm" onClick={() => { setFilters({ search:'',accountId:'',categoryId:'',startDate:'',endDate:'',minAmount:'',maxAmount:'' }); setPage(1) }}>
            Clear
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading
          ? <div className="py-16 text-center text-gray-400">Loading…</div>
          : txs.length === 0
          ? <div className="py-16 text-center text-gray-400">No transactions found</div>
          : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Date','Description','Account','Category','Amount'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {txs.map(tx => (
                  <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(tx.date)}</td>
                    <td className="px-4 py-3 text-gray-900 max-w-xs truncate">{tx.description}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{tx.account?.name}</td>
                    <td className="px-4 py-3">
                      {editId === tx.id ? (
                        <div className="flex items-center gap-1">
                          <select className="input py-1 text-xs w-36"
                            value={editCat}
                            onChange={e => setEditCat(e.target.value)}
                            autoFocus>
                            <option value="">Uncategorized</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                          <button onClick={() => saveCategory(tx.id)} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check size={14} /></button>
                          <button onClick={() => setEditId(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded"><X size={14} /></button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setEditId(tx.id); setEditCat(tx.categoryId || '') }}
                          className="flex items-center gap-1.5 group"
                        >
                          {tx.category
                            ? <span className="badge text-white text-xs" style={{ background: tx.category.color }}>{tx.category.name}</span>
                            : <span className="badge bg-gray-100 text-gray-500">Uncategorized</span>
                          }
                          <Pencil size={11} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                        </button>
                      )}
                    </td>
                    <td className={`px-4 py-3 font-semibold whitespace-nowrap text-right ${tx.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <span className="text-sm text-gray-500">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button className="btn-secondary py-1 px-3 text-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft size={14} />
              </button>
              <button className="btn-secondary py-1 px-3 text-sm" disabled={page === pages} onClick={() => setPage(p => p + 1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
