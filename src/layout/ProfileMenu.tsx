import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import type { StaffProfile } from '../api/profile'

type Person = { id: string; name: string; role: string; photo: string | null }

// Media paths come back relative to the API server, not to this page.
const media = (path: string) => new URL(path, new URL(api.defaults.baseURL ?? '/', window.location.origin)).href

function Avatar({ name, photo, size = 'h-10 w-10' }: { name: string; photo: string | null; size?: string }) {
  const [broken, setBroken] = useState(false)
  return (
    <span className={`relative inline-flex shrink-0 ${size}`}>
      {photo && !broken
        ? <img src={media(photo)} alt="" className="h-full w-full rounded-full object-cover" onError={() => setBroken(true)} />
        : <span className="flex h-full w-full items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">{name.charAt(0).toUpperCase()}</span>}
      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500" title="Online" />
    </span>
  )
}

export default function ProfileMenu({ profile }: { profile: StaffProfile }) {
  const [open, setOpen] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
  const [online, setOnline] = useState<Person[]>([])
  const [error, setError] = useState('')
  const name = profile.full_name || profile.email

  const refresh = useCallback(() => {
    api.get<Person[]>('accounts/staff/online/').then((r) => setOnline(r.data)).catch(() => setOnline([]))
  }, [])

  useEffect(() => {
    api.get<{ photo: string | null }>('accounts/staff/me/photo/').then((r) => setPhoto(r.data.photo)).catch(() => {})
    refresh()
    const timer = setInterval(refresh, 30000)
    return () => clearInterval(timer)
  }, [refresh])

  async function upload(file?: File) {
    if (!file) return
    const body = new FormData()
    body.append('photo', file)
    try {
      const r = await api.post<{ photo: string }>('accounts/staff/me/photo/', body, { headers: { 'Content-Type': 'multipart/form-data' } })
      setPhoto(r.data.photo)
      setError('')
      refresh()
    } catch {
      setError('Upload failed. Use a PNG, JPG or WebP under 5 MB.')
    }
  }

  return (
    <div className="relative flex items-center gap-2">
      {online.length > 0 && <span className="hidden text-xs font-semibold text-green-700 sm:inline">{online.length} online</span>}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Your profile">
        <Avatar name={name} photo={photo} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-72 max-w-[85vw] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="flex items-center gap-3">
            <Avatar name={name} photo={photo} size="h-14 w-14" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">{name}</p>
              <p className="text-sm text-teal-700">{profile.primary_role || profile.job_title}</p>
              <p className="truncate text-xs text-slate-500">{profile.email}</p>
              {profile.department && <p className="text-xs text-slate-500">{profile.department}</p>}
            </div>
          </div>
          <label className="mt-3 block cursor-pointer rounded-full border border-slate-300 py-2 text-center text-sm font-semibold text-slate-700">
            Change photo
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
          <p className="mt-4 text-xs font-semibold text-slate-500">Online now ({online.length})</p>
          <ul className="mt-1 max-h-48 overflow-y-auto">
            {online.map((p) => (
              <li key={p.id} className="flex items-center gap-2 py-1.5">
                <Avatar name={p.name} photo={p.photo} size="h-8 w-8" />
                <span className="min-w-0"><span className="block truncate text-sm text-slate-900">{p.name}</span><span className="text-xs text-slate-500">{p.role}</span></span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
