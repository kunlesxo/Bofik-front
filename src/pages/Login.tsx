import { Link, useNavigate } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import {
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2,
  ArrowRight,
} from 'lucide-react'
import { login, saveTokens } from '../auth/auth'

interface LoginProps {
  portal: 'executive' | 'staff'
}

const theme = {
  executive: {
    title: 'Executive Portal',
    badgeClass: 'border-white/20 text-white',
    btnClass: 'bg-white text-slate-900 hover:bg-slate-200',
    focusClass: 'focus-within:border-white',
  },
  staff: {
    title: 'Staff Portal',
    badgeClass: 'border-white/20 text-white',
    btnClass: 'bg-[#0f766e] text-white hover:bg-[#115e59]',
    focusClass: 'focus-within:border-[#14b8a6]',
  }
}

export default function Login({ portal }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')

  const navigate = useNavigate()
  const styles = theme[portal]

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  setMessage('')
  setIsLoading(true)

  try {
    // 1. Authenticate and get tokens
    const tokens = await login({ email, password, portal })
    
    // 2. Save tokens FIRST so the API client can read them
    saveTokens(tokens, rememberMe)
    
    // 3. Now it's safe to fetch the profile
    const { getMyStaffProfile } = await import('../api/profile')
    const { landingPath } = await import('../roles/registry')
    
    const profile = await getMyStaffProfile()
    const targetPath = landingPath(profile)
    
    // 4. Navigate
    navigate(targetPath, { replace: true })
    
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
    <div className="relative flex min-h-screen bg-slate-950">
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/warehouse-rack.jpg')" }}
        aria-hidden="true"
      />
      
      {/* Heavy Gradient Overlay */}
      <div className="absolute inset-0 bg-linear-to-r from-slate-950/30 via-slate-950/70 to-slate-950/95 lg:from-slate-950/20 lg:via-slate-950/80 lg:to-slate-950/95" />

      {/* Main Layout */}
      <div className="relative z-10 flex w-full max-w-350 flex-col justify-center px-6 py-12 mx-auto lg:flex-row lg:items-center lg:justify-between lg:px-16 xl:px-24">
        
        {/* Left Side Branding */}
        <div className="hidden flex-1 flex-col justify-center lg:flex pr-12 max-w-2xl">
          <h1 className="text-4xl font-bold tracking-[0.2em] text-white">
            BOFIK
          </h1>
          <p className="mt-2 text-sm font-semibold tracking-[0.4em] text-teal-400">
            ELEVATE
          </p>
          <div className="mt-16">
            <h2 className="text-4xl font-semibold leading-tight text-white tracking-tight">
              Centralized operations.<br />
              Absolute control.
            </h2>
            <p className="mt-6 text-base leading-relaxed text-slate-300 max-w-md">
              Manage inventory, procurement, sales, and financial performance 
              across the entire Bofik network from a single secure terminal.
            </p>
          </div>
        </div>

        {/* Right Side - Tight, Clean Form */}
        <div className="w-full max-w-90 shrink-0 lg:mx-0">
          
          {/* Mobile Logo */}
          <div className="mb-12 lg:hidden">
            <h1 className="text-2xl font-bold tracking-[0.2em] text-white">
              BOFIK
            </h1>
            <p className="mt-1 text-[10px] font-semibold tracking-[0.4em] text-teal-400">
              ELEVATE
            </p>
          </div>

          {/* Header */}
          <div className="mb-10">
            <div className={`inline-flex items-center gap-2 border-b border-transparent pb-1 text-xs font-semibold uppercase tracking-widest ${styles.badgeClass}`}>
              <ShieldCheck size={14} />
              {styles.title}
            </div>
            <h2 className="mt-4 text-3xl font-medium tracking-tight text-white">
              Sign in
            </h2>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8" noValidate>
            
            {/* Email */}
            <div className={`relative border-b border-slate-600 py-2 transition-colors ${styles.focusClass}`}>
              <label htmlFor="email" className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                Email address
              </label>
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
                className="w-full bg-transparent text-base text-white outline-none placeholder:text-slate-600 disabled:opacity-50"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Password
                </label>
                <a 
                  href="mailto:support@bofik.com?subject=Password%20Reset%20Request" 
                  className="text-[11px] font-medium text-slate-500 hover:text-white transition"
                >
                  Forgot password?
                </a>
              </div>
              <div className={`relative flex items-center border-b border-slate-600 py-2 transition-colors ${styles.focusClass}`}>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  className="w-full bg-transparent text-base text-white outline-none placeholder:text-slate-600 disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-500 hover:text-white transition shrink-0 ml-2"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                disabled={isLoading}
                className="h-4 w-4 rounded-sm border-slate-600 bg-transparent text-teal-500 focus:ring-0 focus:ring-offset-0"
              />
              <label htmlFor="remember-me" className="ml-2.5 block text-sm text-slate-400 cursor-pointer">
                Remember this device
              </label>
            </div>

            {/* Error Message */}
            <div aria-live="polite">
              {message && (
                <div role="alert" className="rounded bg-red-900/40 p-3 text-sm text-red-200">
                  {message}
                </div>
              )}
            </div>

            {/* Submit Button - Professional Curve */}
            <button
              type="submit"
              disabled={isLoading || !email || !password}
              aria-busy={isLoading}
              className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold shadow-xl transition-all focus:outline-none disabled:opacity-60 ${styles.btnClass}`}
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Authenticating...
                </>
              ) : (
                <>
                  Sign in securely
                  <ArrowRight size={18} className="opacity-70" />
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-16 pt-6 border-t border-white/10">
            {portal === 'staff' && (
              <p className="mb-4 text-sm text-slate-400">
                Have a one-time code?{' '}
                <Link to="/staff/sign-up" className="font-semibold text-teal-300 hover:text-white">Sign up</Link>
              </p>
            )}
            <p className="text-[11px] text-slate-500 leading-relaxed">
              By signing in, you agree to Bofik's security and acceptable use policies.
            </p>
            <p className="mt-3 text-[10px] text-slate-600">
              © {new Date().getFullYear()} Bofik Ecosystem. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}