import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, CreditCard, Building2 } from 'lucide-react'
import api from '../utils/api'

const TYPES = ['checking', 'savings', 'credit_card']

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId]     = useState(null)
  const [form, setForm]         = useState({ name: '', type: 'checking', institution: '' })

  const load = () => api.get('/accounts').then(r => setAccounts(r.data))
  useEffect(() => { load() }, [])

  const save = async () => {
    if (editId) {
      await api.put(`/accounts/${editId}`, form)
    } else {
      await api.post('/accounts', form)
    }
    setShowForm(false); setEditId(null); setForm({ name: '', type: 'checking', institution: '' })
    load()
  }

  const del = async (id) => {
    if (!confirm('Delete account and all its transactions?')) return
    await api.delete(`/accounts/${id}`)
    load()
  }

  const edit = (a) => {
    setEditId(a.id); setForm({ name: a.name, type: a.type, institution: a.institution })
    setShowForm(true)
  }

  const typeLabel = (t) => ({ checking: 'Checking', savings: 'Savings', credit_card: 'Credit Card' }[t] || t)

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Accounts</h1>
        <button className="btn-primary flex items-center gap-2" onClick={() => { setShowForm(true); setEditId(null); setForm({ name:'', type:'checking', institution:'' }) }}>
          <Plus size={15} /> Add account
        </button>
      </div>

      {showForm && (
        <div className="card border-blue-200 border-2 space-y-4">
          <h3 className="font-medium text-gray-900">{editId ? 'Edit account' : 'New account'}</h3>
          <div>
            <label className="label">Account name *</label>
            <input className="input" placeholder="e.g. Chase Checking" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="label">Type *</label>
              <select className="input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {TYPES.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="label">Institution</label>
              <input className="input" placeholder="e.g. Chase Bank" value={form.institution} onChange={e => setForm(f => ({ ...f, institution: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={!form.name} onClick={save}>Save</button>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditId(null) }}>Cancel</button>
          </div>
        </div>
      )}

      {accounts.length === 0 && !showForm && (
        <div className="card text-center py-16 border-dashed border-2 border-gray-200">
          <CreditCard size={36} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 mb-3">No accounts yet</p>
          <button className="btn-primary" onClick={() => setShowForm(true)}>Add your first account</button>
        </div>
      )}

      <div className="space-y-3">
        {accounts.map(a => (
          <div key={a.id} className="card flex items-center gap-4">
            <div className="p-2.5 bg-blue-50 rounded-lg">
              {a.type === 'credit_card' ? <CreditCard className="text-blue-600" size={20} /> : <Building2 className="text-blue-600" size={20} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900">{a.name}</p>
              <p className="text-sm text-gray-500">{a.institution} · {typeLabel(a.type)}</p>
            </div>
            <span className="text-sm text-gray-400">{a._count?.transactions?.toLocaleString() ?? 0} txns</span>
            <div className="flex gap-1">
              <button onClick={() => edit(a)} className="p-2 text-gray-300 hover:text-gray-600 rounded-lg hover:bg-gray-50"><Pencil size={15} /></button>
              <button onClick={() => del(a.id)} className="p-2 text-gray-300 hover:text-red-500 rounded-lg hover:bg-red-50"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
