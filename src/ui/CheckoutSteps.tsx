import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'

import { stagger } from './stagger'

export interface FlowStep {
  key: string
  title: string
  // Shown in the box once the step is finished.
  summary?: ReactNode
  // Shown only while this step is the active one.
  body: ReactNode
}

const STATE_LABEL = { done: 'Done', active: 'Now', next: 'Up next' } as const

const MARKER = {
  done: 'bg-[var(--surface-accent-solid)] text-white',
  active: 'bg-[var(--surface-primary)] text-white ring-4 ring-[var(--surface-soft)]',
  next: 'bg-slate-100 text-slate-400',
} as const

// Connected step boxes. The active box slides in from the side it came
// from, earlier boxes collapse into a summary, and later boxes wait.
// The page decides which step is active.
export default function CheckoutSteps({ steps, active }: { steps: FlowStep[]; active: number }) {
  const previous = useRef(active)
  const direction = active >= previous.current ? 1 : -1

  useEffect(() => {
    previous.current = active
  }, [active])

  return (
    <ol className="space-y-4" aria-label="Checkout steps">
      {steps.map((step, index) => {
        const state = index < active ? 'done' : index === active ? 'active' : 'next'
        const last = index === steps.length - 1

        return (
          <li key={step.key} data-state={state} style={stagger(index)} className="bf-rise flex gap-3">
            <div className="relative flex w-8 shrink-0 flex-col items-center">
              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-bold transition-colors duration-300 ${MARKER[state]} ${state === 'active' ? 'bf-live-dot' : ''}`}
              >
                {state === 'done' ? <Check size={15} /> : index + 1}
              </span>

              {!last && (
                <span
                  aria-hidden="true"
                  data-done={index < active}
                  className="bf-connector absolute left-1/2 top-8 -bottom-4 w-0.5 -translate-x-1/2 bg-[var(--surface-accent-solid)]"
                />
              )}
            </div>

            <section
              className={`min-w-0 flex-1 rounded-xl border bg-white transition-[border-color,box-shadow,opacity] duration-300 ${
                state === 'active'
                  ? 'border-[var(--surface-accent-solid)] shadow-[0_8px_24px_-14px_rgb(15_23_42/30%)]'
                  : 'border-slate-200'
              } ${state === 'next' ? 'opacity-60' : ''}`}
            >
              <header className="flex items-center justify-between gap-3 px-4 py-3">
                <h3 className="text-[14px] font-semibold text-[var(--surface-ink)]">{step.title}</h3>
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {STATE_LABEL[state]}
                </span>
              </header>

              {state === 'done' && step.summary && (
                <div
                  key={`${step.key}-summary`}
                  className="bf-fade border-t border-slate-100 px-4 py-2.5 text-[12px] text-slate-600"
                >
                  {step.summary}
                </div>
              )}

              <div className="bf-collapse" data-open={state === 'active'}>
                <div>
                  {state === 'active' && (
                    <div
                      key={step.key}
                      className="bf-step-in border-t border-slate-100 p-4"
                      style={{ '--dir': direction } as CSSProperties}
                    >
                      {step.body}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </li>
        )
      })}
    </ol>
  )
}

// Copies a value to the clipboard and confirms it for a moment.
export function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-[var(--surface-accent-solid)] hover:text-[var(--surface-ink)] active:scale-95"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

// The bank account a customer pays into for a placed order.
export function BankAccountCard({ accountNumber, bankName }: { accountNumber: string; bankName: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--surface-accent-solid)] bg-[var(--surface-soft)] px-4 py-3">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--surface-accent-strong)]">
          Customer pays into
        </p>
        <p className="mt-0.5 font-mono text-[15px] font-semibold tracking-wider text-[var(--surface-ink)]">
          {accountNumber}
        </p>
        <p className="text-[11px] text-slate-500">{bankName}</p>
      </div>
      <CopyValue value={accountNumber} label="account number" />
    </div>
  )
}
