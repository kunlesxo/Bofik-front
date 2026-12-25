import { useState } from 'react'
import type { SalesOrder } from '../api/unitcodes'

const day = (value: string | null) => (value ? new Date(value).toLocaleDateString('en-CA') : '')
// Quote every cell, and stop Excel running typed names as formulas.
const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`

// One day's orders and money received, as a sheet Excel opens.
export default function DailySheet({ orders }: { orders: SalesOrder[] }) {
  const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA'))

  function download() {
    const rows = orders.filter((o) => day(o.created_at) === date || day(o.paid_at) === date)
    const live = rows.filter((o) => o.status !== 'CANCELLED')
    const sum = (list: SalesOrder[], pick: (o: SalesOrder) => number) => list.reduce((t, o) => t + pick(o), 0)
    const table: (string | number)[][] = [
      ['Reference', 'Ordered on', 'Paid on', 'Customer', 'Items', 'Total', 'Paid', 'Balance', 'Payment', 'Status'],
      ...rows.map((o) => [
        o.reference, day(o.created_at), day(o.paid_at), o.customer_name,
        o.lines.reduce((t, l) => t + l.quantity, 0), Number(o.total_amount), Number(o.amount_paid),
        o.status === 'CANCELLED' ? 0 : Number(o.total_amount) - Number(o.amount_paid), o.payment_status, o.status,
      ]),
      [],
      ['Orders raised on this day', sum(live.filter((o) => day(o.created_at) === date), (o) => Number(o.total_amount))],
      ['Fully paid on this day', sum(live.filter((o) => day(o.paid_at) === date), (o) => Number(o.amount_paid))],
      ['Outstanding on listed orders', sum(live, (o) => Number(o.total_amount) - Number(o.amount_paid))],
    ]
    const csv = '\uFEFF' + table.map((r) => r.map(cell).join(',')).join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = `bofik-sales-${date}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <span className="flex gap-2">
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Sheet date" className="form-input !w-40" />
      <button type="button" onClick={download} className="rounded bg-teal-700 px-3 py-2 text-sm font-semibold text-white">Download Excel sheet</button>
    </span>
  )
}
