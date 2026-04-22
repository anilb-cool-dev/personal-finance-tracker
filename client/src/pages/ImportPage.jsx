import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react'
import api from '../utils/api'

const STEPS = ['Upload', 'Map columns', 'Import']

export default function ImportPage() {
  const [step, setStep]           = useState(0)
  const [file, setFile]           = useState(null)
  const [preview, setPreview]     = useState(null)
  const [accounts, setAccounts]   = useState([])
  const [accountId, setAccountId] = useState('')
  const [columnMap, setColumnMap] = useState({ date: '', description: '', amount: '' })
  const [result, setResult]       = useState(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')

  const onDrop = useCallback(async (files) => {
    const f = files[0]
    if (!f) return
    setFile(f); setError('')

    // Load accounts
    const { data: accs } = await api.get('/accounts')
    setAccounts(accs)
    if (accs.length === 1) setAccountId(accs[0].id)

    // Preview
    setLoading(true)
    try {
      const fd = new FormData(); fd.append('file', f)
      const { data } = await api.post('/import/preview', fd)
      setPreview(data)
      setStep(1)
    } catch (err) {
      setError(err.response?.data?.error || 'Could not parse file')
    } finally {
      setLoading(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'], 'application/octet-stream': ['.ofx', '.qfx'] }, maxFiles: 1
  })

  const commit = async () => {
    if (!accountId) return setError('Please select an account')
    setLoading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('accountId', accountId)
      if (preview.type === 'csv') fd.append('columnMap', JSON.stringify(columnMap))
      const { data } = await api.post('/import/commit', fd)
      setResult(data)
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => { setStep(0); setFile(null); setPreview(null); setResult(null); setError(''); setColumnMap({ date:'',description:'',amount:'' }) }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Import Transactions</h1>

      {/* Stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`flex items-center gap-2 text-sm font-medium ${i === step ? 'text-blue-600' : i < step ? 'text-green-600' : 'text-gray-400'}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                ${i === step ? 'bg-blue-600 text-white' : i < step ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-400'}`}>
                {i < step ? '✓' : i + 1}
              </span>
              {s}
            </div>
            {i < STEPS.length - 1 && <ChevronRight size={14} className="text-gray-300" />}
          </div>
        ))}
      </div>

      {error && <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3 text-sm"><AlertCircle size={15} />{error}</div>}

      {/* Step 0: Upload */}
      {step === 0 && (
        <div {...getRootProps()} className={`card border-2 border-dashed cursor-pointer transition-colors text-center py-16
          ${isDragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'}`}>
          <input {...getInputProps()} />
          <Upload size={36} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-700 font-medium">Drop your file here, or click to browse</p>
          <p className="text-gray-400 text-sm mt-1">Supports CSV, OFX, QFX</p>
          {loading && <p className="text-blue-500 text-sm mt-3 animate-pulse">Parsing file…</p>}
        </div>
      )}

      {/* Step 1: Map & confirm */}
      {step === 1 && preview && (
        <div className="space-y-5">
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FileText size={16} /> {file?.name}
              {preview.type === 'ofx'
                ? <span className="badge bg-blue-100 text-blue-700 ml-1">OFX — auto-mapped</span>
                : <span className="badge bg-gray-100 text-gray-600 ml-1">CSV — map columns below</span>
              }
            </h2>

            <div className="mb-4">
              <label className="label">Import to account *</label>
              {accounts.length === 0
                ? <p className="text-sm text-orange-600">No accounts found. <a href="/accounts" className="underline">Create one first.</a></p>
                : <select className="input" value={accountId} onChange={e => setAccountId(e.target.value)}>
                    <option value="">Select account…</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.name} — {a.institution}</option>)}
                  </select>
              }
            </div>

            {preview.type === 'csv' && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-gray-700">Map your CSV columns:</p>
                {['date', 'description', 'amount'].map(field => (
                  <div key={field} className="flex items-center gap-3">
                    <label className="label w-28 mb-0 capitalize">{field} *</label>
                    <select className="input flex-1"
                      value={columnMap[field]}
                      onChange={e => setColumnMap(m => ({ ...m, [field]: e.target.value }))}>
                      <option value="">Select column…</option>
                      {preview.columns.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                ))}

                {/* Preview rows */}
                {preview.preview?.length > 0 && (
                  <div className="mt-4 overflow-x-auto rounded-lg border border-gray-100">
                    <table className="text-xs w-full">
                      <thead><tr className="bg-gray-50">{preview.columns.map(c => <th key={c} className="px-3 py-2 text-left text-gray-500">{c}</th>)}</tr></thead>
                      <tbody>{preview.preview.map((row, i) => (
                        <tr key={i} className="border-t border-gray-50">
                          {preview.columns.map(c => <td key={c} className="px-3 py-1.5 text-gray-700 truncate max-w-32">{row[c]}</td>)}
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {preview.type === 'ofx' && (
              <p className="text-sm text-gray-500">{preview.totalFound} transactions found and ready to import.</p>
            )}
          </div>

          <div className="flex gap-3">
            <button className="btn-secondary" onClick={reset}>Start over</button>
            <button className="btn-primary flex items-center gap-2" onClick={commit} disabled={loading || !accountId ||
              (preview.type === 'csv' && (!columnMap.date || !columnMap.description || !columnMap.amount))}>
              {loading ? 'Importing…' : 'Import transactions'}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Result */}
      {step === 2 && result && (
        <div className="card text-center py-12 space-y-4">
          <CheckCircle size={48} className="text-green-500 mx-auto" />
          <h2 className="text-xl font-bold text-gray-900">Import complete!</h2>
          <div className="flex justify-center gap-8 text-sm">
            <div><p className="text-2xl font-bold text-green-600">{result.imported}</p><p className="text-gray-500">Imported</p></div>
            <div><p className="text-2xl font-bold text-gray-400">{result.skipped}</p><p className="text-gray-500">Duplicates skipped</p></div>
            {result.errors?.length > 0 && <div><p className="text-2xl font-bold text-red-500">{result.errors.length}</p><p className="text-gray-500">Errors</p></div>}
          </div>
          <div className="flex justify-center gap-3">
            <button className="btn-secondary" onClick={reset}>Import another file</button>
            <a href="/transactions" className="btn-primary">View transactions</a>
          </div>
        </div>
      )}
    </div>
  )
}
