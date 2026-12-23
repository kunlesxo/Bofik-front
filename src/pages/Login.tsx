import { useNavigate } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import {
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2,
  ArrowRight,
  LockKeyhole,
  Mail,
} from 'lucide-react'
import { login, saveTokens } from '../auth/auth'

interface LoginProps {
  portal: 'executive' | 'staff'
}

const theme = {
  executive: {
    title: 'Executive Portal',
    button: 'bg-white text-slate-950 hover:bg-teal-50',
    accent: 'text-teal-300',
    focus: 'focus-within:border-teal-300',
  },
  staff: {
    title: 'Staff Portal',
    button: 'bg-teal-500 text-white hover:bg-teal-400',
    accent: 'text-teal-300',
    focus: 'focus-within:border-teal-300',
  },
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
      const tokens = await login({ email, password, portal })
      saveTokens(tokens, rememberMe)

      const { getMyStaffProfile } = await import('../api/profile')
      const { landingPath } = await import('../roles/registry')
      const profile = await getMyStaffProfile()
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

  function handleGoogleSignIn() {
    const googleAuthUrl = import.meta.env.VITE_GOOGLE_AUTH_URL as string | undefined
    if (!googleAuthUrl) {
      setMessage('Google sign-in is not connected yet. Configure VITE_GOOGLE_AUTH_URL with the backend Google authentication URL.')
      return
    }
    window.location.assign(googleAuthUrl)
  }

  return (
    <main className="relative isolate flex min-h-screen overflow-hidden bg-[#07131a] text-white">
      {/* Keep the original warehouse image as the visual foundation. */}
      <div
        className="absolute inset-0 -z-30 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/warehouse-rack.jpg')" }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 -z-20 bg-slate-950/55" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#06131a]/75 via-[#07131a]/35 to-[#06131a]/85" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-40 top-[-15rem] -z-10 h-[38rem] w-[38rem] rounded-full bg-teal-400/10 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-64 right-[18%] -z-10 h-[34rem] w-[34rem] rounded-full bg-cyan-300/10 blur-[120px]" />

      <div className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-6 py-7 sm:px-10 lg:px-16">
        <header className="flex items-center justify-between">
          <a href="/" className="group inline-flex items-center gap-3" aria-label="Bofik home">
            <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/10 text-sm font-black tracking-tight shadow-lg shadow-black/10 backdrop-blur-xl transition group-hover:bg-white/15">
              B
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-[0.22em]">BOFIK</span>
              <span className="mt-0.5 block text-[9px] font-bold tracking-[0.38em] text-teal-300">ELEVATE</span>
            </span>
          </a>
          <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-xs text-white/75 backdrop-blur-xl sm:flex">
            <ShieldCheck size={14} className="text-teal-300" />
            Secure enterprise access
          </div>
        </header>

        <div className="grid flex-1 items-center gap-14 py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(390px,0.85fr)] lg:gap-20 lg:py-20">
          <section className="max-w-2xl animate-[fadeUp_.8s_ease-out_both]">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-300/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-100 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-300 shadow-[0_0_12px_#5eead4]" />
              One connected operation
            </div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.34em] text-white/55">Bofik operations platform</p>
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.12] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Clarity across
              <span className="block text-teal-200">every operation.</span>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-8 text-slate-200/80 sm:text-lg">
              Bring your teams, inventory, sales and business performance into one connected workspace.
            </p>
            <div className="mt-12 hidden max-w-lg grid-cols-3 gap-5 border-t border-white/15 pt-7 sm:grid">
              <div>
                <p className="text-2xl font-semibold tracking-tight">01</p>
                <p className="mt-1 text-[11px] text-white/55">Unified workflows</p>
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-tight">02</p>
                <p className="mt-1 text-[11px] text-white/55">Live operations</p>
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-tight">03</p>
                <p className="mt-1 text-[11px] text-white/55">Secure access</p>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-[480px] animate-[fadeUp_.9s_.08s_ease-out_both] lg:ml-auto lg:mr-0">
            <div className="mb-7">
              <div className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-200">
                <ShieldCheck size={15} />
                {styles.title}
              </div>
              <h2 className="text-3xl font-semibold tracking-[-0.035em] sm:text-[2.15rem]">Welcome back.</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300/75">Sign in to continue to your Bofik workspace.</p>
            </div>

            <div className="rounded-[28px] border border-white/15 bg-slate-950/35 p-6 shadow-[0_30px_100px_-35px_rgba(0,0,0,.8)] backdrop-blur-2xl sm:p-8">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/20 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-slate-100 hover:shadow-lg disabled:opacity-50"
              >
                <svg viewBox="0 0 48 48" aria-hidden="true" className="h-[18px] w-[18px]">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.99 46.98 31.83 46.98 24.55Z" />
                  <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.44-4.88 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
                </svg>
                Continue with Google
              </button>

              <div className="my-6 flex items-center gap-4">
                <span className="h-px flex-1 bg-white/12" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Or continue with email</span>
                <span className="h-px flex-1 bg-white/12" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="email" className="mb-2 block text-xs font-medium text-slate-200/85">Work email</label>
                  <div className={`group flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-4 transition duration-200 focus-within:border-teal-300/70 focus-within:bg-white/[0.09] focus-within:ring-4 focus-within:ring-teal-300/10 ${styles.focus}`}>
                    <Mail size={17} className="shrink-0 text-white/40 transition group-focus-within:text-teal-200" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="name@company.com"
                      autoComplete="username"
                      autoFocus
                      required
                      disabled={isLoading}
                      className="h-12 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/30 disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label htmlFor="password" className="text-xs font-medium text-slate-200/85">Password</label>
                    <a href="mailto:support@bofik.com?subject=Password%20Reset%20Request" className="text-xs font-medium text-teal-200/80 transition hover:text-teal-100">Forgot password?</a>
                  </div>
                  <div className="group flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.06] px-4 transition duration-200 focus-within:border-teal-300/70 focus-within:bg-white/[0.09] focus-within:ring-4 focus-within:ring-teal-300/10">
                    <LockKeyhole size={17} className="shrink-0 text-white/40 transition group-focus-within:text-teal-200" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      disabled={isLoading}
                      className="h-12 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/30 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="shrink-0 text-white/45 transition hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-300/75">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    disabled={isLoading}
                    className="h-4 w-4 rounded border-white/25 bg-white/10 text-teal-500 accent-teal-400 focus:ring-teal-400/30"
                  />
                  Keep me signed in on this device
                </label>

                {message && (
                  <div role="alert" aria-live="polite" className="rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-xs leading-5 text-rose-100">
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading || !email || !password}
                  aria-busy={isLoading}
                  className={`group flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold shadow-lg shadow-black/15 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-teal-300/20 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 ${styles.button}`}
                >
                  {isLoading ? (
                    <><Loader2 size={17} className="animate-spin" /> Signing you in...</>
                  ) : (
                    <>Sign in to workspace <ArrowRight size={17} className="transition group-hover:translate-x-1" /></>
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-white/40">
                <LockKeyhole size={12} />
                Your session is protected with secure authentication.
              </div>
            </div>

            <p className="mt-6 text-center text-[11px] leading-5 text-white/45">
              By continuing, you agree to Bofik's security and acceptable use policies.
            </p>
          </section>
        </div>

        <footer className="flex flex-col gap-2 border-t border-white/10 py-5 text-[10px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Bofik Ecosystem. All rights reserved.</span>
          <span className="tracking-[0.12em]">BUILT FOR CONNECTED OPERATIONS</span>
        </footer>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
        }
      `}</style>
    </main>
  )
}
