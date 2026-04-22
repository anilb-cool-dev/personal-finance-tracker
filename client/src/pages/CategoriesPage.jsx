import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../utils/api'

const COLORS = ['#f97316','#84cc16','#3b82f6','#ec4899','#a855f7','#06b6d4','#10b981','#f59e0b','#6366f1','#8b5cf6','#22c55e','#94a3b8','#64748b']

export default function CategoriesPage() {
  const [categories, setCategories] = useState([])
  const [showForm, setShowForm]     = useState(false)
  const [editId, setEditId]         = useState(null)
  const [form, setForm]             = useState({ name: '', color: COLORS[0], icon: '' })

  const load = () => api.get('/categories').then(r => setCategories(r.data))
  useEffect(() => { load() }, [])

  const save = async () => {
    if (editId) { await api.put(`/categories/${editId}`, form) }
    else { await api.post('/categories', form) }
    setShowForm(false); setEditId(null); setForm({ name: '', color: COLORS[0], icon: '' })
    load()
  }

  const del = async (id) => {
    if (!confirm('Delete this category?')) return
    await api.delete(`/categories/${id}`)
    load()
  }

  const edit = (c) => {
    setEditId(c.id); setForm({ name: c.name, color: c.color, icon: c.icon || '' }); setShowForm(true)
  }

  const defaults  = categories.filter(c => c.isDefault)
  const custom    = categories.filter(c => !c.isDefault)

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
        <button className="btn-primary flex items-center gap-2" onClick={() => { setShowForm(true); setEditId(null); setForm({ name:'', color: COLORS[0], icon:'' }) }}>
          <Plus size={15} /> Add category
        </button>
      </div>

      {showForm && (
        <div className="card border-blue-200 border-2 space-y-4">
          <h3 className="font-medium text-gray-900">{editId ? 'Edit category' : 'New category'}</h3>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="label">Name *</label>
              <input className="input" placeholder="e.g. Gym" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
            </div>
            <div className="w-20">
              <label className="label">Icon</label>
              <input className="input text-center text-lg" placeholder="🏋️" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(c => (
                <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                  className={`w-7 h-7 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''}`}
                  style={{ background: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={!form.name} onClick={save}>Save</button>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditId(null) }}>Cancel</button>
          </div>
        </div>
      )}

      {custom.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Custom</h2>
          <div className="space-y-2">
            {custom.map(c => (
              <div key={c.id} className="card flex items-center gap-3 py-3">
                <span className="text-xl w-7 text-center">{c.icon || '📌'}</span>
                <span className="w-3 h-3 rounded-full shrink-0" style={{ background: c.color }} />
                <span className="flex-1 font-medium text-gray-900">{c.name}</span>
                <button onClick={() => edit(c)} className="p-1.5 text-gray-300 hover:text-gray-600 rounded"><Pencil size={14} /></button>
                <button onClick={() => del(c.id)} className="p-1.5 text-gray-300 hover:text-red-500 rounded"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Default categories</h2>
        <div className="grid grid-cols-2 gap-2">
          {defaults.map(c => (
            <div key={c.id} className="card flex items-center gap-3 py-3">
              <span className="text-lg w-6 text-center">{c.icon}</span>
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.color }} />
              <span className="text-gray-700 text-sm">{c.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
