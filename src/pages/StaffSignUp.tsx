import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Ticket, User } from 'lucide-react'

import { toFormError } from '../api/directorInvitations'
import {
  acceptStaffInvitation,
  verifyStaffInvitation,
} from '../api/staffInvitations'
import ImageUpload from '../components/ImageUpload'

type Stage = 'code' | 'details' | 'done'

const MIN_PASSWORD_LENGTH = 10

const fieldRow =
  'flex items-center gap-3 border-b border-slate-300 py-2.5 transition-colors focus-within:border-teal-600'

const fieldInput =
  'w-full bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-50'

// The global :focus-visible outline in index.css beats Tailwind's outline-none.
// The underline already turns teal on focus, so the outline is dropped here.
const noOutline = { outline: 'none', boxShadow: 'none', borderRadius: 0 } as const

function readCodeFromUrl(): string {
  return new URLSearchParams(window.location.search).get('token') || ''
}

export default function StaffSignUp() {
  const [stage, setStage] = useState<Stage>('code')
  const [code, setCode] = useState(readCodeFromUrl)

  const [email, setEmail] = useState('')
  const [roleName, setRoleName] = useState('')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [photo, setPhoto] = useState<File | null>(null)

  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Keep the code out of the address bar and browser history once it is read.
  useEffect(() => {
    if (readCodeFromUrl()) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])

  async function handleCodeSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage('')

    const trimmed = code.trim()
    if (!trimmed) {
      setFieldErrors({ code: 'Enter the sign-up code you were given.' })
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const invitation = await verifyStaffInvitation(trimmed)
      setCode(trimmed)
      setEmail(invitation.email)
      setRoleName(invitation.role_name)
      setStage('details')
    } catch (error) {
      const formError = toFormError(
        error,
        'This code is invalid, has expired, or has already been used.',
      )
      setMessage(formError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDetailsSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage('')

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

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const form = new FormData()
      form.append('token', code)
      form.append('first_name', firstName.trim())
      form.append('last_name', lastName.trim())
      form.append('password', password)
      if (phone.trim()) form.append('phone_number', phone.trim())
      if (photo) form.append('photo', photo)

      await acceptStaffInvitation(form)
      setStage('done')
    } catch (error) {
      const formError = toFormError(
        error,
        'Unable to create your account. Please try again.',
      )
      setMessage(formError.message)
      setFieldErrors(formError.fields)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <div className="relative h-56 overflow-hidden bg-[#0B3B45] sm:h-64">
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

        <div className="relative z-10 mx-auto flex h-full max-w-md flex-col justify-end px-6 pb-14">
          <h1 className="text-2xl font-bold tracking-[0.2em] text-white">BOFIK</h1>
          <p className="mt-1 text-[10px] font-semibold tracking-[0.4em] text-teal-200">
            ELEVATE
          </p>
          <p className="mt-6 text-sm font-medium text-teal-50">Staff sign up</p>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md px-6 pt-10 pb-12">
        {stage === 'code' && (
          <>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              Create your account
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Enter the one-time code your manager shared with you. It works once.
            </p>

            <form onSubmit={handleCodeSubmit} className="mt-8 space-y-7" noValidate>
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-slate-700">
                  Sign-up code
                </label>
                <div className={`mt-1 ${fieldRow}`}>
                  <Ticket size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
                  <input
                    id="code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="Paste your code"
                    autoComplete="one-time-code"
                    autoFocus
                    disabled={isSubmitting}
                    className={fieldInput} style={noOutline}
                  />
                </div>
                {fieldErrors.code && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.code}</p>
                )}
              </div>

              {message && (
                <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !code.trim()}
                aria-busy={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0B7A72] text-sm font-semibold text-white shadow-md shadow-teal-900/10 transition hover:bg-[#096760] disabled:opacity-60"
              >
                {isSubmitting ? 'Checking code' : 'Continue'}
                <ArrowRight size={18} className="opacity-80" />
              </button>
            </form>
          </>
        )}

        {stage === 'details' && (
          <>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              Your details
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              You are joining as {roleName || 'staff'}.
            </p>

            <form onSubmit={handleDetailsSubmit} className="mt-8 space-y-6" noValidate>
              <div>
                <span className="block text-sm font-medium text-slate-700">Email</span>
                <div className="mt-1 border-b border-slate-200 py-2.5 text-slate-500">{email}</div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label htmlFor="first-name" className="block text-sm font-medium text-slate-700">
                    First name
                  </label>
                  <div className={`mt-1 ${fieldRow}`}>
                    <User size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
                    <input
                      id="first-name"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      autoComplete="given-name"
                      disabled={isSubmitting}
                      className={fieldInput} style={noOutline}
                    />
                  </div>
                  {fieldErrors.first_name && (
                    <p className="mt-1.5 text-xs text-red-600">{fieldErrors.first_name}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="last-name" className="block text-sm font-medium text-slate-700">
                    Last name
                  </label>
                  <div className={`mt-1 ${fieldRow}`}>
                    <input
                      id="last-name"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      autoComplete="family-name"
                      disabled={isSubmitting}
                      className={fieldInput} style={noOutline}
                    />
                  </div>
                  {fieldErrors.last_name && (
                    <p className="mt-1.5 text-xs text-red-600">{fieldErrors.last_name}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                  Phone (optional)
                </label>
                <div className={`mt-1 ${fieldRow}`}>
                  <input
                    id="phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    autoComplete="tel"
                    disabled={isSubmitting}
                    className={fieldInput} style={noOutline}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className={`mt-1 ${fieldRow}`}>
                  <Lock size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    disabled={isSubmitting}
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
                <p className="mt-1.5 text-xs text-slate-500">
                  At least {MIN_PASSWORD_LENGTH} characters.
                </p>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700">
                  Confirm password
                </label>
                <div className={`mt-1 ${fieldRow}`}>
                  <input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="new-password"
                    disabled={isSubmitting}
                    className={fieldInput} style={noOutline}
                  />
                </div>
                {fieldErrors.confirm && (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.confirm}</p>
                )}
              </div>

              <ImageUpload
                label="Profile photo (optional)"
                shape="round"
                onChange={setPhoto}
                disabled={isSubmitting}
                helper="A clear face photo helps your team recognise you."
              />

              {message && (
                <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0B7A72] text-sm font-semibold text-white shadow-md shadow-teal-900/10 transition hover:bg-[#096760] disabled:opacity-60"
              >
                {isSubmitting ? 'Creating account' : 'Create account'}
                <ArrowRight size={18} className="opacity-80" />
              </button>
            </form>
          </>
        )}

        {stage === 'done' && (
          <div>
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <CheckCircle2 size={24} aria-hidden="true" />
            </div>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              Your account is ready
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Sign in with {email} and the password you just set.
            </p>
            <Link
              to="/staff/login"
              className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0B7A72] text-sm font-semibold text-white transition hover:bg-[#096760]"
            >
              Go to sign in
              <ArrowRight size={18} />
            </Link>
          </div>
        )}

        {stage !== 'done' && (
          <p className="mt-10 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/staff/login" className="font-semibold text-teal-700 hover:text-teal-900">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </main>
  )
}
