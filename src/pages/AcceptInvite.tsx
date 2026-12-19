import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react'

import {
  acceptInvitation,
  toFormError,
  verifyInvitation,
} from '../api/directorInvitations'

type Stage = 'loading' | 'invalid' | 'ready' | 'done'

const MIN_PASSWORD_LENGTH = 10

const inputClass =
  'h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10'

function readToken(): string {
  return (
    new URLSearchParams(window.location.search).get('token') || ''
  )
}

export default function AcceptInvite() {
  const [token] = useState(readToken)
  const [stage, setStage] = useState<Stage>(
    token ? 'loading' : 'invalid',
  )
  const [email, setEmail] = useState('')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string>
  >({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Take the code out of the address bar so it does not linger in
  // browser history or get copied by accident.
  useEffect(() => {
    if (token) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [token])

  useEffect(() => {
    if (!token) return

    let cancelled = false

    verifyInvitation(token)
      .then((invitation) => {
        if (cancelled) return

        setEmail(invitation.email)
        setStage('ready')
      })
      .catch(() => {
        if (!cancelled) setStage('invalid')
      })

    return () => {
      cancelled = true
    }
  }, [token])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setMessage('')
    setFieldErrors({})

    const errors: Record<string, string> = {}

    if (!firstName.trim()) errors.first_name = 'Enter your first name.'
    if (!lastName.trim()) errors.last_name = 'Enter your last name.'

    if (password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
    }

    if (password !== confirm) {
      errors.confirm = 'The passwords do not match.'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)

    try {
      await acceptInvitation({
        token,
        password,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone_number: phone.trim() || undefined,
      })

      setStage('done')
    } catch (error) {
      const formError = toFormError(
        error,
        'Unable to activate your account. Please try again.',
      )

      setMessage(formError.message)
      setFieldErrors(formError.fields)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold tracking-[0.15em] text-[#102c3b]">
            BOFIK
          </h1>
          <p className="mt-1 text-[10px] font-bold tracking-[0.4em] text-teal-700">
            ELEVATE
          </p>
        </div>

        {stage === 'loading' && (
          <p className="text-sm text-slate-500">
            Checking your invitation...
          </p>
        )}

        {stage === 'invalid' && (
          <div>
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <LockKeyhole size={23} />
            </div>

            <h2 className="text-2xl font-bold text-slate-900">
              Invitation unavailable
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              This invitation link is invalid, has expired, or has
              already been used. Ask a Bofik Director to send you a
              new invitation.
            </p>

            <Link
              to="/executive/login"
              className="mt-6 inline-block text-sm font-semibold text-teal-700 hover:text-teal-900"
            >
              Go to sign in
            </Link>
          </div>
        )}

        {stage === 'done' && (
          <div>
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <CheckCircle2 size={23} />
            </div>

            <h2 className="text-2xl font-bold text-slate-900">
              Your Director account is ready
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              You can now sign in with {email} and the password you
              just set.
            </p>

            <Link
              to="/executive/login"
              className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#087f78] text-sm font-bold text-white transition hover:bg-[#066b65]"
            >
              Go to sign in
              <ArrowRight size={18} />
            </Link>
          </div>
        )}

        {stage === 'ready' && (
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
              Director invitation
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              Set up your account
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              You were invited as a Bofik Director. Create your
              password to activate your account.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-8 space-y-5"
              noValidate
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  readOnly
                  className={`${inputClass} bg-slate-100 text-slate-500`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    First name
                  </label>
                  <input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    autoComplete="given-name"
                    className={inputClass}
                  />
                  {fieldErrors.first_name && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.first_name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Last name
                  </label>
                  <input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    autoComplete="family-name"
                    className={inputClass}
                  />
                  {fieldErrors.last_name && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.last_name}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Phone number{' '}
                  <span className="font-normal text-slate-400">
                    (optional)
                  </span>
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  className={inputClass}
                />
                {fieldErrors.phone_number && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.phone_number}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  At least {MIN_PASSWORD_LENGTH} characters. Avoid
                  common or all-number passwords.
                </p>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Confirm password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  className={inputClass}
                />
                {fieldErrors.confirm && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.confirm}
                  </p>
                )}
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
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#087f78] text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-[#066b65] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Activating...' : 'Activate account'}
                {!isSubmitting && <ArrowRight size={18} />}
              </button>
            </form>
          </div>
        )}

        <div className="mt-10 flex items-center justify-center gap-2 border-t border-slate-200 pt-6 text-xs text-slate-400">
          <ShieldCheck size={15} />
          Protected Bofik Executive Access
        </div>
      </div>
    </main>
  )
}
