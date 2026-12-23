import { useEffect, useId, useState, type ChangeEvent } from 'react'
import { ImagePlus, X } from 'lucide-react'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

interface ImageUploadProps {
  label: string
  /** URL of the image already saved on the server, if any. */
  currentUrl?: string | null
  /** Chosen file. `null` means the user cleared the image. */
  onChange: (file: File | null) => void
  /** Round crop for people, square for products, brands and logos. */
  shape?: 'round' | 'square'
  helper?: string
  error?: string
  disabled?: boolean
}

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return 'Use a PNG, JPG or WebP image.'
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Choose an image under 5 MB.'
  }

  return null
}

export default function ImageUpload({
  label,
  currentUrl,
  onChange,
  shape = 'square',
  helper,
  error,
  disabled = false,
}: ImageUploadProps) {
  const inputId = useId()
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [localError, setLocalError] = useState('')

  // Preview a chosen file, and release its object URL when it changes.
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const problem = validateImageFile(file)
    if (problem) {
      setLocalError(problem)
      return
    }

    setLocalError('')
    setPreviewUrl(URL.createObjectURL(file))
    onChange(file)
  }

  function clear() {
    setLocalError('')
    setPreviewUrl(null)
    onChange(null)
  }

  const shownUrl = previewUrl ?? currentUrl ?? null
  const shapeClass = shape === 'round' ? 'rounded-full' : 'rounded-lg'
  const message = error || localError

  return (
    <div>
      <span className="block text-sm font-medium text-slate-700">{label}</span>

      <div className="mt-2 flex items-center gap-4">
        <div
          className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-dashed border-slate-300 bg-slate-50 ${shapeClass}`}
        >
          {shownUrl ? (
            <img src={shownUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus size={22} className="text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-col items-start gap-2">
          <label
            htmlFor={inputId}
            className={`cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-within:ring-2 focus-within:ring-teal-600 ${
              disabled ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {shownUrl ? 'Replace image' : 'Choose image'}
            <input
              id={inputId}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(',')}
              onChange={handleFile}
              disabled={disabled}
              className="sr-only"
            />
          </label>

          {/* Only a newly chosen file can be dropped here. Removing a saved image needs a server change. */}
          {previewUrl && (
            <button
              type="button"
              onClick={clear}
              disabled={disabled}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 disabled:opacity-60"
            >
              <X size={14} aria-hidden="true" />
              Remove
            </button>
          )}

          {helper && !message && (
            <p className="text-xs text-slate-500">{helper}</p>
          )}
        </div>
      </div>

      {message && <p className="mt-1.5 text-xs text-red-600">{message}</p>}
    </div>
  )
}
