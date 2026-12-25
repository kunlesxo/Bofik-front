import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/client'
import { getProducts, type Product } from '../api/products'
import { getSalesOrders, getUnitCodes, type SalesOrder, type UnitCode } from '../api/unitcodes'

const naira = (v: string | number) => `₦${Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
const media = (path: string) => new URL(path, new URL(api.defaults.baseURL ?? '/', window.location.origin))
const image = (path: string) => new URL(media(path).pathname, media('/')).href

export default function ReceiptPage() {
  const { reference } = useParams()
  const [order, setOrder] = useState<SalesOrder | null>(null)
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    getSalesOrders()
      .then((all) => {
        const found = all.find((o) => o.reference === reference)
        if (found) setOrder(found)
        else setError('No order with that reference that you can see.')
      })
      .catch(() => setError('Could not load the order.'))
    // Names and pictures are extras: the receipt still prints without them.
    getUnitCodes().then(setCodes).catch(() => {})
    getProducts().then(setProducts).catch(() => {})
  }, [reference])

  if (!order) return <p className="p-8 text-center text-slate-600">{error || 'Loading receipt…'}</p>

  return (
    <main className="mx-auto max-w-md bg-white p-5 text-sm text-slate-900">
      <div className="mb-4 flex justify-between print:hidden">
        <Link to="/dashboard/sales-orders" className="font-semibold text-teal-700">Back to orders</Link>
        <button type="button" onClick={() => window.print()} className="rounded bg-teal-700 px-4 py-2 font-semibold text-white">Print</button>
      </div>
      <header className="border-b-2 border-slate-900 pb-3 text-center">
        <img src="/bnl.png" alt="BNL" className="mx-auto h-16 w-16" />
        <p className="mt-1 text-lg font-bold">BOFIK</p>
        <p>{order.payment_status === 'PAID' ? 'Payment receipt' : 'Invoice, awaiting payment'}</p>
      </header>
      <p className="my-3 text-center font-mono text-2xl font-bold">{order.reference}</p>
      <p>Customer: <strong>{order.customer_name}</strong></p>
      <p>Date: {new Date(order.created_at).toLocaleString('en-NG')}</p>
      <ul className="my-3 divide-y divide-slate-200 border-y border-slate-300">
        {order.lines.map((line) => {
          const code = codes.find((c) => c.code === line.unit_code)
          const product = products.find((p) => String(p.id) === String(code?.product.id))
          return (
            <li key={line.unit_code} className="flex items-center gap-3 py-2">
              {product?.image && <img src={image(product.image)} alt="" className="h-12 w-12 rounded object-cover" />}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{code?.product.name ?? 'Item'}</span>
                <span className="text-xs text-slate-500">{line.quantity} × {naira(line.unit_price)}</span>
              </span>
              <span className="font-semibold">{naira(line.line_total)}</span>
            </li>
          )
        })}
      </ul>
      <p className="flex justify-between text-lg font-bold"><span>Total</span><span>{naira(order.total_amount)}</span></p>
      <p className="flex justify-between"><span>Paid</span><span>{naira(order.amount_paid)}</span></p>
      {order.payment_status !== 'PAID' && order.virtual_account && (
        <p className="mt-2">Pay to {order.virtual_account.bank_name}, {order.virtual_account.account_number}</p>
      )}
      <p className="mt-4 text-center text-xs text-slate-500">Show the reference code to the stock officer to collect your goods.</p>
    </main>
  )
}
