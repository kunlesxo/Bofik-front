import { useState, type FormEvent } from 'react'

import { resolveInvoice } from '../api/procurement'
import { BUTTON_PRIMARY, BUTTON_SECONDARY, errorText, INPUT } from './shared'

interface ResolveDisputeProps {
  invoice: { id: string; invoice_number: string }
  onResolved: (message: string) => Promise<void>
}

/**
 * Finance accepts a disputed invoice. The reason is stored on the invoice,
 * so it is required. Once resolved, the invoice can be approved.
 */
export function ResolveDispute({ invoice, onResolved }: ResolveDisputeProps) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function close() {
    setOpen(false)
    setNote('')
    setError(null)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!note.trim()) {
      setError('Write why the difference is accepted.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await resolveInvoice(invoice.id, note.trim())
      close()
      await onResolved(`Invoice ${invoice.invoice_number} resolved. It can now be approved.`)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={BUTTON_SECONDARY}>
        Resolve dispute
      </button>
    )
  }

  return (
    <form onSubmit={submit} className="ml-auto w-72 space-y-2 text-left">
      <label className="block text-xs font-medium text-slate-600">
        Why is this difference accepted?
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          placeholder="e.g. The supplier agreed the new price by phone"
          className={`${INPUT} mt-1`}
        />
      </label>
      {error && <p className="text-xs text-rose-700">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={close} disabled={busy} className={BUTTON_SECONDARY}>
          Cancel
        </button>
        <button type="submit" disabled={busy} className={BUTTON_PRIMARY}>
          {busy ? 'Saving…' : 'Mark resolved'}
        </button>
      </div>
    </form>
  )
}
