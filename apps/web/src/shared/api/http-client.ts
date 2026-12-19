type Options = { signal?: AbortSignal } & (
  | { method: 'GET' }
  | { method: 'POST'; proof: string; body: object }
)

type Reply = { status: number; data: unknown; headers: Headers }

export class HttpError extends Error {
  constructor(readonly kind: 'cancelled' | 'timeout' | 'network' | 'invalid-response') {
    super(kind)
    this.name = 'HttpError'
  }
}

// Keep the timeout active through body consumption. Never propagate raw Fetch or
// schema errors, which may contain request URLs or untrusted response values.
export async function request<T>(
  path: `/api/${string}`,
  options: Options,
  decode: (reply: Reply) => T,
): Promise<T> {
  const deadline = AbortSignal.timeout(10_000)
  const signal = options.signal ? AbortSignal.any([options.signal, deadline]) : deadline
  let received = false
  try {
    signal.throwIfAborted()
    const response = await fetch(path, {
      method: options.method,
      signal,
      mode: 'same-origin',
      credentials: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      ...(options.method === 'POST' && {
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': options.proof },
        body: JSON.stringify(options.body),
      }),
    })
    received = true
    const { status, headers } = response
    let data: unknown
    if (status === 204) {
      const length = headers.get('Content-Length')
      if (length !== null && length !== '0') throw new Error()
      // Fetch may expose an empty stream for a network 204. Check its bytes.
      if ((await response.arrayBuffer()).byteLength !== 0) throw new Error()
    } else {
      const mediaType = headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
      if (mediaType !== 'application/json') throw new Error()
      data = await response.json()
    }
    signal.throwIfAborted()
    return decode({ status, data, headers })
  } catch {
    if (options.signal?.aborted) throw new HttpError('cancelled')
    if (deadline.aborted) throw new HttpError('timeout')
    throw new HttpError(received ? 'invalid-response' : 'network')
  }
}
