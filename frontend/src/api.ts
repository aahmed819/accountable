import { useEffect, useRef, useState } from 'react'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message)
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: options.body
      ? { 'Content-Type': 'application/json', ...options.headers }
      : options.headers,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new ApiError(
      response.status,
      error.message ?? 'The request failed. Try again.',
      error.fields,
    )
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

export function save<T>(path: string, method: 'POST' | 'PUT', values: object) {
  return api<T>(path, { method, body: JSON.stringify(values) })
}

export function asApiError(error: unknown) {
  return error instanceof ApiError
    ? error
    : new ApiError(0, 'Could not connect to Accountable. Try again.')
}

export function useResource<T>(path: string | null) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ path: string; data?: T; error?: ApiError }>()
  const activeRequest = useRef<AbortController>(null)
  useEffect(() => {
    if (!path) return
    const request = new AbortController()
    activeRequest.current = request
    api<T>(path, { signal: request.signal }).then(
      (data) => {
        if (!request.signal.aborted) setResult({ path, data })
      },
      (error) => {
        if (!request.signal.aborted) setResult({ path, error: asApiError(error) })
      },
    )
    return () => request.abort()
  }, [path, version])
  return {
    ...(result?.path === path ? result : {}),
    reload: () => setVersion((current) => current + 1),
    replace: (data: T) => {
      if (!path) return
      // The saved response supersedes any read that was already in flight.
      activeRequest.current?.abort()
      setResult({ path, data })
    },
  }
}
