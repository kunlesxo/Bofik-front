import { Link } from 'react-router-dom'
import { Lock } from 'lucide-react'

export default function NotAvailable() {
  return (
    <div className="bf-pop mx-auto mt-16 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Lock size={22} />
      </div>

      <h1 className="mt-4 text-lg font-bold text-slate-900">
        Not part of your workspace
      </h1>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        This area is not available for your role. If you think you should
        have access, ask a Director.
      </p>

      <Link
        to="/dashboard"
        className="mt-6 inline-block text-sm font-semibold text-teal-700 hover:text-teal-900"
      >
        Back to your overview
      </Link>
    </div>
  )
}
