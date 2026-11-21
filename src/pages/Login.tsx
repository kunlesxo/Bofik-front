
import { useNavigate } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { login, saveTokens } from '../auth/auth'

interface LoginProps {
  portal: 'executive' | 'staff'
}

export default function Login({ portal }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')

  const navigate = useNavigate()

  const isExecutive = portal === 'executive'

  const portalTitle = isExecutive
    ? 'Executive Portal'
    : 'Staff Portal'

  const portalDescription = isExecutive
    ? 'Secure access for the authorised Owner / Director.'
    : 'Sign in with your authorised Bofik staff credentials.'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setIsLoading(true)

    try {
      const tokens = await login({ email, password, portal })
      saveTokens(tokens, rememberMe)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f7f9] lg:grid lg:grid-cols-2">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#102c3b] p-12 text-white lg:flex xl:p-16">
        <div className="absolute -right-40 top-20 h-96 w-96 rounded-full border border-teal-400/10" />
        <div className="absolute -right-20 top-40 h-72 w-72 rounded-full border border-teal-400/10" />

        <div className="relative z-10">
          <h1 className="text-4xl font-extrabold tracking-[0.15em]">
            BOFIK
          </h1>
          <p className="mt-1 text-xs font-semibold tracking-[0.45em] text-teal-400">
            ELEVATE
          </p>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-400">
            <ShieldCheck size={30} />
          </div>

          <h2 className="text-5xl font-bold leading-tight tracking-tight">
            Manage your business.
            <span className="block text-teal-400">
              Move forward.
            </span>
          </h2>

          <p className="mt-6 max-w-md text-base leading-8 text-slate-300">
            A centralized platform for managing Bofik operations,
            inventory, merchants, finance and business performance.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-xs text-slate-400">
          <LockKeyhole size={15} className="text-teal-400" />
          Secure {portalTitle} Access
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-12 lg:hidden">
            <h1 className="text-3xl font-extrabold tracking-[0.15em] text-[#102c3b]">
              BOFIK
            </h1>
            <p className="mt-1 text-[10px] font-bold tracking-[0.4em] text-teal-700">
              ELEVATE
            </p>
          </div>

          <div className="mb-9">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <LockKeyhole size={23} />
            </div>

            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
              {portalTitle}
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              Welcome back
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {portalDescription}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <div className="flex h-12 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/10">
                <Mail size={17} className="text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email address"
                  autoComplete="username"
                  required
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="flex h-12 items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/10">
                <LockKeyhole size={17} className="text-slate-400" />

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 accent-teal-700"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() =>
                  setMessage(
                    'Please contact your system administrator for password assistance.',
                  )
                }
                className="text-sm font-semibold text-teal-700 hover:text-teal-900"
              >
                Forgot password?
              </button>
            </div>

            {message && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#087f78] text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-[#066b65] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? 'Signing in...' : 'Sign in'}

              {!isLoading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="mt-10 border-t border-slate-200 pt-6">
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck size={15} />
              Protected Bofik {portalTitle} Access
            </div>

            <p className="mt-4 text-center text-[11px] text-slate-400">
              © 2026 Bofik Ecosystem. All rights reserved.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}