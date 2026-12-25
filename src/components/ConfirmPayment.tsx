import { useState, type FormEvent } from 'react'
import api from '../api/client'

// Development mode: the sales rep confirms a payment with a code.
export default function ConfirmPayment({ reference }: { reference: string }) {
  const [code, setCode] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'paid'>('idle')
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setState('busy')
    setError('')
    try {
      await api.post(`unitcodes/sales-orders/${reference}/confirm-payment/`, { confirmation_code: code })
      setState('paid')
    } catch (err) {
      const data = (err as { response?: { data?: Record<string, unknown> } }).response?.data
      setError(data ? Object.values(data).flat().join(' ') : 'Could not reach the server.')
      setState('idle')
    }
  }

  if (state === 'paid') {
    return (
      <p role="status" className="text-sm font-semibold text-emerald-700">
        Payment confirmed for {reference}.{' '}
        <a href={`/receipt/${reference}`} className="mr-3 underline">Print receipt</a>
        <button type="button" onClick={() => window.location.reload()} className="underline">Refresh list</button>
      </p>
    )
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-wrap items-center gap-2">
      <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} placeholder="Payment code" aria-label={`Payment code for ${reference}`} className="form-input !w-36" />
      <button type="submit" disabled={state === 'busy' || code.length < 6} className="rounded bg-teal-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirm</button>
      {error && <span role="alert" className="w-full text-xs text-red-700">{error}</span>}
    </form>
  )
}
