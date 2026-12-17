import { useEffect, useState, type FormEvent } from 'react'
import { MailPlus, RefreshCw } from 'lucide-react'

import {
  createInvitation,
  listInvitations,
  revokeInvitation,
  toFormError,
  type DirectorInvitation,
  type InvitationStatus,
} from '../api/directorInvitations'

const statusStyles: Record<InvitationStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700',
  ACCEPTED: 'bg-green-50 text-green-700',
  REVOKED: 'bg-gray-100 text-gray-600',
  EXPIRED: 'bg-gray-100 text-gray-600',
}

function formatDate(value: string | null) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function DirectorAccess() {
  const [invitations, setInvitations] = useState<
    DirectorInvitation[]
  >([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [email, setEmail] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [formMessage, setFormMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [revokingId, setRevokingId] = useState<string | null>(null)

  async function load() {
    try {
      setInvitations(await listInvitations())
      setLoadError('')
    } catch (error) {
      setLoadError(
        toFormError(error, 'Unable to load invitations.').message,
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    listInvitations()
      .then((data) => {
        if (!cancelled) setInvitations(data)
      })
      .catch((error) => {
        if (!cancelled) {
          setLoadError(
            toFormError(error, 'Unable to load invitations.')
              .message,
          )
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  async function handleInvite(event: FormEvent) {
    event.preventDefault()

    setFormMessage('')
    setFormError('')
    setIsSending(true)

    try {
      const invitation = await createInvitation(email.trim())

      setFormMessage(
        `Invitation sent to ${invitation.email}. The link works once and expires on ${formatDate(invitation.expires_at)}.`,
      )
      setEmail('')

      await load()
    } catch (error) {
      const result = toFormError(
        error,
        'Unable to send the invitation.',
      )

      setFormError(result.fields.email || result.message)
    } finally {
      setIsSending(false)
    }
  }

  async function handleRevoke(invitation: DirectorInvitation) {
    const confirmed = window.confirm(
      `Revoke the invitation sent to ${invitation.email}? The link will stop working immediately.`,
    )

    if (!confirmed) return

    setRevokingId(invitation.id)
    setFormMessage('')
    setFormError('')

    try {
      await revokeInvitation(invitation.id)
      await load()
    } catch (error) {
      setFormError(
        toFormError(error, 'Unable to revoke the invitation.')
          .message,
      )
    } finally {
      setRevokingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Director Access
        </h1>

        <p className="mt-2 text-sm text-gray-600">
          Bofik has two Directors with equal authority. A new
          Director joins through a single-use invitation sent by
          email. They set their own password, then sign in with
          their email and password.
        </p>
      </div>

      <form
        onSubmit={handleInvite}
        className="rounded-xl border border-gray-200 bg-white p-6"
      >
        <h2 className="text-lg font-semibold text-gray-900">
          Invite a Director
        </h2>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="director@example.com"
            className="h-11 flex-1 rounded-lg border border-gray-300 px-4 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10"
          />

          <button
            type="submit"
            disabled={isSending}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <MailPlus size={17} />
            {isSending ? 'Sending...' : 'Send invitation'}
          </button>
        </div>

        {formMessage && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            {formMessage}
          </p>
        )}

        {formError && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {formError}
          </p>
        )}
      </form>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Invitations
          </h2>

          <button
            type="button"
            onClick={() => {
              setIsLoading(true)
              void load()
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {isLoading && (
          <p className="px-6 py-8 text-sm text-gray-500">
            Loading invitations...
          </p>
        )}

        {!isLoading && loadError && (
          <p role="alert" className="px-6 py-8 text-sm text-red-700">
            {loadError}
          </p>
        )}

        {!isLoading && !loadError && invitations.length === 0 && (
          <p className="px-6 py-8 text-sm text-gray-500">
            No invitations yet.
          </p>
        )}

        {!isLoading && invitations.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Email</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Invited by</th>
                  <th className="px-6 py-3 font-medium">Sent</th>
                  <th className="px-6 py-3 font-medium">Expires</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {invitations.map((invitation) => (
                  <tr key={invitation.id}>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {invitation.email}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[invitation.status]}`}
                      >
                        {invitation.status.charAt(0) +
                          invitation.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {invitation.created_by_email}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {formatDate(invitation.created_at)}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {formatDate(invitation.expires_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {invitation.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={revokingId === invitation.id}
                          onClick={() => handleRevoke(invitation)}
                          className="text-sm font-medium text-red-600 hover:text-red-800 disabled:opacity-60"
                        >
                          {revokingId === invitation.id
                            ? 'Revoking...'
                            : 'Revoke'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
