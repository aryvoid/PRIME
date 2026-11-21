/**
 * Cloud backup core (server-side only). Stores ONE JSON snapshot of the app in Supabase.
 * The browser never sees the Supabase key; every call is gated by BYTE_ACCESS_CODE.
 *
 * Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BYTE_ACCESS_CODE (required — sync is disabled without it).
 * Table: public.prime_backup(id text pk, data jsonb, updated_at timestamptz) with RLS on and no policies.
 * Rows: id='main' (latest) and id='prev' (the version before the last overwrite — a safety net).
 */

type Env = Record<string, string | undefined>

const MAX_BYTES = 3_000_000

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
}

function rest(env: Env, path: string, init: RequestInit = {}): Promise<Response> {
  const base = env.SUPABASE_URL!.replace(/\/+$/, '')
  return fetch(`${base}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
      authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY!}`,
      'content-type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    },
  })
}

async function getRow(env: Env, id: string): Promise<{ data: unknown; updated_at: string } | null> {
  const res = await rest(env, `prime_backup?id=eq.${id}&select=data,updated_at`)
  if (!res.ok) throw new Error(`db ${res.status}`)
  const rows = (await res.json()) as { data: unknown; updated_at: string }[]
  return rows[0] ?? null
}

async function putRow(env: Env, id: string, data: unknown): Promise<void> {
  const res = await rest(env, 'prime_backup', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id, data, updated_at: new Date().toISOString() }),
  })
  if (!res.ok) throw new Error(`db ${res.status}`)
}

export async function handleSync(request: Request, env: Env): Promise<Response> {
  const configured = !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.BYTE_ACCESS_CODE)
  if (request.method === 'GET' && new URL(request.url).searchParams.has('status')) return json({ configured })
  if (!configured) return json({ configured: false, error: 'Cloud backup is not configured on the server.', code: 'not_configured' }, 503)
  if (request.headers.get('x-byte-code') !== env.BYTE_ACCESS_CODE) return json({ error: 'Access code missing or incorrect.', code: 'bad_code' }, 401)

  try {
    if (request.method === 'GET') {
      const which = new URL(request.url).searchParams.get('version') === 'prev' ? 'prev' : 'main'
      const row = await getRow(env, which)
      if (!row) return json({ configured: true, empty: true })
      return json({ configured: true, empty: false, updatedAt: row.updated_at, data: row.data })
    }
    if (request.method === 'POST') {
      const text = await request.text()
      if (text.length > MAX_BYTES) return json({ error: 'Backup is too large.' }, 413)
      let body: unknown
      try {
        body = JSON.parse(text)
      } catch {
        return json({ error: 'Request body is not valid JSON.' }, 400)
      }
      const data = (body as { data?: unknown } | null)?.data
      if (typeof data !== 'object' || data === null || (data as { app?: unknown }).app !== 'prime') return json({ error: 'Not a PRIME backup.' }, 400)
      const current = await getRow(env, 'main')
      if (current) await putRow(env, 'prev', current.data)
      await putRow(env, 'main', data)
      return json({ ok: true, updatedAt: new Date().toISOString() })
    }
    return json({ error: 'Method not allowed.' }, 405)
  } catch {
    return json({ error: 'Cloud backup failed. Check the Supabase URL, key and table.' }, 502)
  }
}
