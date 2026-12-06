// Small fetch wrapper: HTTP errors throw, and a timeout aborts hanging requests.
// A caller-supplied signal (effect cleanup) aborts the request as well.
export async function fetchJson<T>(url: string, signal?: AbortSignal, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status} (${new URL(url).host})`)
    return (await response.json()) as T
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}
