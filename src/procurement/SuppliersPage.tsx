import { useState, type FormEvent } from 'react'

import { createSupplier } from '../api/purchases'
import { useProcurement } from './ProcurementFrame'
import { BUTTON_PRIMARY, CARD, errorText, INPUT } from './shared'

const EMPTY = { name: '', code: '', phone: '', email: '' }

export default function SuppliersPage() {
  const { suppliers, reload } = useProcurement()
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!form.name.trim() || !form.code.trim()) {
      setError('Supplier name and code are required.')
      return
    }
    setBusy(true)
    try {
      await createSupplier({
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
      })
      await reload()
      setForm(EMPTY)
      setNotice('Supplier added.')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className={`${CARD} lg:col-span-2`}>
        <div className="flex items-baseline justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Suppliers</h2>
          <p className="text-xs text-slate-500">{suppliers.length} registered</p>
        </div>
        {suppliers.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-500">No suppliers yet. Add the first one here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Code</th>
                  <th className="px-3 py-2.5 font-medium">Name</th>
                  <th className="px-3 py-2.5 font-medium">Phone</th>
                  <th className="px-3 py-2.5 font-medium">Email</th>
                  <th className="px-5 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {suppliers.map((supplier) => (
                  <tr key={supplier.id}>
                    <td className="px-5 py-3 font-mono text-xs text-slate-700">{supplier.code}</td>
                    <td className="px-3 py-3 font-medium text-slate-900">{supplier.name}</td>
                    <td className="px-3 py-3 tabular-nums text-slate-600">{supplier.phone || '—'}</td>
                    <td className="px-3 py-3 text-slate-600">{supplier.email || '—'}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-medium ${supplier.is_active ? 'text-teal-800' : 'text-slate-500'}`}>
                        {supplier.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <form onSubmit={submit} className={`${CARD} h-fit space-y-4 p-5`}>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Add a supplier</h2>
          <p className="mt-1 text-xs text-slate-500">Suppliers are needed before a purchase order can be raised.</p>
        </div>
        <label className="block text-xs font-medium text-slate-600">
          Name
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${INPUT} mt-1`} />
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Code
          <input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="e.g. SUP-001"
            className={`${INPUT} mt-1 font-mono`}
          />
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Phone
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`${INPUT} mt-1`} />
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={`${INPUT} mt-1`}
          />
        </label>
        {error && <p className="text-sm text-rose-700">{error}</p>}
        {notice && <p className="text-sm text-teal-800">{notice}</p>}
        <button type="submit" disabled={busy} className={`${BUTTON_PRIMARY} w-full`}>
          {busy ? 'Adding…' : 'Add supplier'}
        </button>
      </form>
    </div>
  )
}
