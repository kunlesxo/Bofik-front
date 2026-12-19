import api from './client'

export interface BankPayment {
  id: string
  provider_reference: string
  amount: string
  account_number: string
  status: 'MATCHED' | 'UNMATCHED' | 'REVERSED'
  order: string | null
  received_at: string
}

export interface StatementLine {
  provider_reference: string
  amount: string
}

export interface Reconciliation {
  id: string
  run_date: string
  statement_total: string
  system_total: string
  difference: string
  missing_in_system: string[]
  missing_in_statement: string[]
  amount_mismatches: Array<{ provider_reference: string; system: string; statement: string }>
  created_at: string
}

export async function getUnmatchedPayments(): Promise<BankPayment[]> {
  return (await api.get<BankPayment[]>('payments/unmatched/')).data
}

export async function matchPayment(paymentId: string, salesOrderReference: string): Promise<BankPayment> {
  return (await api.post<BankPayment>(`payments/${paymentId}/match/`, { sales_order_reference: salesOrderReference })).data
}

export async function getReconciliations(): Promise<Reconciliation[]> {
  return (await api.get<Reconciliation[]>('payments/reconciliations/')).data
}

export async function runReconciliation(runDate: string, lines: StatementLine[]): Promise<Reconciliation> {
  return (await api.post<Reconciliation>('payments/reconciliations/', { run_date: runDate, lines })).data
}
