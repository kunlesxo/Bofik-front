import type { AxiosRequestConfig } from 'axios'

/** True when a payload holds a file, so it has to go as multipart form data. */
export function hasFile(payload: object): boolean {
  return Object.values(payload).some((value) => value instanceof File)
}

/**
 * Returns the body to send. JSON payloads pass through unchanged. Payloads
 * with a file become FormData. Null and undefined values are left out.
 */
export function toRequestBody<T extends object>(payload: T): T | FormData {
  if (!hasFile(payload)) return payload

  const form = new FormData()

  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined || value === null) continue

    if (value instanceof File) {
      form.append(key, value)
    } else {
      form.append(key, String(value))
    }
  }

  return form
}

/**
 * The shared API client sends JSON by default. Left alone, that turns a
 * FormData body into a JSON string, so multipart requests need their own header.
 */
export function requestConfig(body: unknown): AxiosRequestConfig | undefined {
  return body instanceof FormData
    ? { headers: { 'Content-Type': 'multipart/form-data' } }
    : undefined
}
