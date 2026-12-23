import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react'
import { login, saveTokens } from '../auth/auth'

interface LoginProps {
  portal: 'executive' | 'staff'
}

const portalCopy = {
  executive: {
    label: 'Executive portal',
    helper: 'Directors join by invitation only.',
  },
  staff: {
    label: 'Staff portal',
    helper: null,
  },
}

const fieldRow =
  'flex items-center gap-3 border-b border-slate-300 py-2.5 transition-colors focus-within:border-teal-600'

const fieldInput =
  'w-full bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-50'

// The global :focus-visible outline in index.css beats Tailwind's outline-none.
// The underline already turns teal on focus, so the outline is dropped here.
const noOutline = { outline: 'none', boxShadow: 'none', borderRadius: 0 } as const

export default function Login({ portal }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')

  const navigate = useNavigate()
  const copy = portalCopy[portal]

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setIsLoading(true)

    try {
      // 1. Authenticate and get tokens
      const tokens = await login({ email, password, portal })

      // 2. Save tokens first so the API client can read them
      saveTokens(tokens, rememberMe)

      // 3. Now it is safe to fetch the profile
      const { getMyStaffProfile } = await import('../api/profile')
      const { landingPath } = await import('../roles/registry')

      const profile = await getMyStaffProfile()

      // 4. Navigate
      navigate(landingPath(profile), { replace: true })
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please verify your credentials.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      {/* Photo header with an inclined lower edge */}
      <div className="relative h-72 overflow-hidden bg-[#0B3B45] sm:h-80">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('/images/warehouse-rack.jpg')",
            clipPath: 'polygon(0 0, 100% 0, 100% 74%, 0 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-linear-to-br from-[#0B7A72]/85 via-[#0B5C66]/80 to-[#0B3B45]/90"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 74%, 0 100%)' }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto flex h-full max-w-md flex-col justify-end px-6 pb-16">
          <h1 className="text-2xl font-bold tracking-[0.2em] text-white">
            BOFIK
          </h1>
          <p className="mt-1 text-[10px] font-semibold tracking-[0.4em] text-teal-200">
            ELEVATE
          </p>
          <p className="mt-6 text-sm font-medium text-teal-50">
            {copy.label}
          </p>
        </div>
      </div>

      {/* Form, sitting on the white panel below the angled edge */}
      <div className="relative z-10 mx-auto w-full max-w-md px-6 pt-10 pb-12">
        <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
          Sign in
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Use your Bofik email and password.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-7" noValidate>
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-700"
            >
              Email
            </label>
            <div className={`mt-1 ${fieldRow}`}>
              <Mail size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@bofik.com"
                autoComplete="username"
                autoFocus
                required
                disabled={isLoading}
                className={fieldInput} style={noOutline}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <div className={`mt-1 ${fieldRow}`}>
              <Lock size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                disabled={isLoading}
                className={fieldInput} style={noOutline}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="shrink-0 text-slate-400 transition hover:text-slate-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Remember me and reset */}
          <div className="flex items-center justify-between text-sm">
            <label
              htmlFor="remember-me"
              className="flex cursor-pointer items-center gap-2 text-slate-600"
            >
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                disabled={isLoading}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              Remember me
            </label>
            <a
              href="mailto:support@bofik.com?subject=Password%20Reset%20Request"
              className="font-medium text-teal-700 hover:text-teal-900"
            >
              Forgot password?
            </a>
          </div>

          {/* Error */}
          <div aria-live="polite">
            {message && (
              <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {message}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading || !email || !password}
            aria-busy={isLoading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0B7A72] text-sm font-semibold text-white shadow-md shadow-teal-900/10 transition hover:bg-[#096760] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Signing in
              </>
            ) : (
              <>
                Sign in
                <ArrowRight size={18} className="opacity-80" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-slate-500">
          {portal === 'staff' ? (
            <p>
              Don&apos;t have an account?{' '}
              <Link
                to="/staff/sign-up"
                className="font-semibold text-teal-700 hover:text-teal-900"
              >
                Sign up
              </Link>
            </p>
          ) : (
            <p>{copy.helper}</p>
          )}
        </div>

        <p className="mt-12 text-[11px] leading-relaxed text-slate-400">
          By signing in, you agree to Bofik&apos;s security and acceptable use
          policies. © {new Date().getFullYear()} Bofik Ecosystem.
        </p>
      </div>
    </main>
  )
}
