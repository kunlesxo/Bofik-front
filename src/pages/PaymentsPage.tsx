import { useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'

import {
  getReconciliations,
  getUnmatchedPayments,
  matchPayment,
  runReconciliation,
  type BankPayment,
  type Reconciliation,
  type StatementLine,
} from '../api/payments'
import { getMyStaffProfile } from '../api/profile'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'

const FINANCE_ROLES = ['Finance Manager', 'Owner / Director']
const RECONCILE_ROLES = ['Finance Manager', 'Accountant', 'Owner / Director']

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail && typeof detail === 'object') {
      return Object.values(detail as Record<string, unknown>).flat().map(String).join(' ')
    }
  }
  return 'Something went wrong. Please try again.'
}

function naira(value: string | number): string {
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// One line per statement entry: "provider reference, amount"
function parseStatement(text: string): StatementLine[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [reference, amount] = line.split(/[,\t]/).map((part) => part.trim())
      return { provider_reference: reference ?? '', amount: amount ?? '' }
    })
}

export default function PaymentsPage() {
  const [role, setRole] = useState('')
  const [queue, setQueue] = useState<BankPayment[]>([])
  const [runs, setRuns] = useState<Reconciliation[]>([])
  const [matchRefs, setMatchRefs] = useState<Record<string, string>>({})
  const [runDate, setRunDate] = useState(new Date().toISOString().slice(0, 10))
  const [statementText, setStatementText] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const canMatch = FINANCE_ROLES.includes(role)
  const canReconcile = RECONCILE_ROLES.includes(role)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const profile = await getMyStaffProfile()
        const [q, r] = await Promise.all([
          FINANCE_ROLES.includes(profile.primary_role) ? getUnmatchedPayments() : Promise.resolve([] as BankPayment[]),
          RECONCILE_ROLES.includes(profile.primary_role) ? getReconciliations() : Promise.resolve([] as Reconciliation[]),
        ])
        if (cancelled) return
        setRole(profile.primary_role)
        setQueue(q)
        setRuns(r)
      } catch (err) {
        if (!cancelled) setError(errorText(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function run(action: () => Promise<unknown>, message: string, after?: () => void) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      if (canMatch) setQueue(await getUnmatchedPayments())
      if (canReconcile) setRuns(await getReconciliations())
      setNotice(message)
      after?.()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function submitRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run(
      () => runReconciliation(runDate, parseStatement(statementText)),
      'Reconciliation saved. Any differences have been sent to Finance.',
      () => setStatementText(''),
    )
  }

  const queueColumns: Column<BankPayment>[] = [
    {
      header: 'Bank reference',
      cell: (p) => (
        <div>
          <p className="font-semibold text-slate-800">{p.provider_reference}</p>
          <p className="text-[11px] text-slate-400">Account {p.account_number || '—'} · {new Date(p.received_at).toLocaleString('en-NG')}</p>
        </div>
      ),
    },
    { header: 'Amount', cell: (p) => naira(p.amount) },
    {
      header: 'Attach to order',
      cell: (p) => (
        <div className="flex gap-2">
          <input className="form-input w-36" placeholder="SO-…" value={matchRefs[p.id] ?? ''}
            onChange={(e) => setMatchRefs({ ...matchRefs, [p.id]: e.target.value })} />
          <button type="button" disabled={busy || !(matchRefs[p.id] ?? '').trim()}
            onClick={() => run(() => matchPayment(p.id, matchRefs[p.id].trim()), 'Payment attached to the order.', () => setMatchRefs({ ...matchRefs, [p.id]: '' }))}
            className="rounded-md bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">
            Match
          </button>
        </div>
      ),
    },
  ]

  const runColumns: Column<Reconciliation>[] = [
    { header: 'Day', cell: (r) => r.run_date },
    { header: 'Statement', cell: (r) => naira(r.statement_total) },
    { header: 'System', cell: (r) => naira(r.system_total) },
    {
      header: 'Difference',
      cell: (r) => <Badge tone={Number(r.difference) === 0 ? 'emerald' : 'rose'}>{naira(r.difference)}</Badge>,
    },
    {
      header: 'Issues',
      cell: (r) => {
        const count = r.missing_in_system.length + r.missing_in_statement.length + r.amount_mismatches.length
        return count ? `${count} to check` : 'None'
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Payments and reconciliation"
        subtitle="Attach bank credits that did not match an order, and check each day's bank statement against the system."
      />

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">{notice}</div>}

      {canMatch && (
        <Panel title="Waiting to be matched" subtitle="Bank credits that did not match any order account">
          {loading ? <EmptyNote text="Loading…" /> : (
            <DataTable columns={queueColumns} rows={queue} rowKey={(p) => p.id} empty="Nothing waiting. Every bank credit has been matched." />
          )}
        </Panel>
      )}

      {canReconcile && (
        <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
          <Panel title="Reconciliations" subtitle="Each run is kept as a record">
            <DataTable columns={runColumns} rows={runs} rowKey={(r) => r.id} empty="No reconciliations yet." />
          </Panel>

          <Panel title="Run a reconciliation" subtitle="Paste the bank statement: one line per credit, as 'reference, amount'">
            <form onSubmit={submitRun} className="space-y-3">
              <label className="block text-[11px] font-semibold text-slate-500">
                Day
                <input type="date" required className="form-input mt-1" value={runDate} onChange={(e) => setRunDate(e.target.value)} />
              </label>
              <label className="block text-[11px] font-semibold text-slate-500">
                Statement lines
                <textarea required className="form-input mt-1 min-h-[160px] font-mono text-[12px]"
                  placeholder={'BANK-0001, 5000.00\nBANK-0002, 1200.00'}
                  value={statementText} onChange={(e) => setStatementText(e.target.value)} />
              </label>
              <button type="submit" disabled={busy || !statementText.trim()}
                className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">
                Run reconciliation
              </button>
            </form>
          </Panel>
        </div>
      )}

      {!canMatch && !canReconcile && (
        <EmptyNote text="Payments and reconciliation are handled by Finance and the Accountant." />
      )}
    </div>
  )
}
