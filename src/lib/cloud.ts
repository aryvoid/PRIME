import type { AppData } from '../types'

/** Client for /api/sync (Supabase backup through the server). The Supabase key never reaches the browser. */

const CODE_KEY = 'prime-byte-code' // same access code as Byte
const AUTO_KEY = 'prime-cloud-auto'

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k)
      else localStorage.setItem(k, v)
    } catch {
      /* ignore */
    }
  },
}

export const getCode = () => ls.get(CODE_KEY) ?? ''
export const setCode = (c: string) => ls.set(CODE_KEY, c)
export const isAuto = () => ls.get(AUTO_KEY) === '1'
export const setAuto = (on: boolean) => ls.set(AUTO_KEY, on ? '1' : null)

export type CloudResult<T = object> = ({ ok: true } & T) | { ok: false; error: string }

async function call(init: RequestInit & { query?: string }): Promise<Response> {
  return fetch(`/api/sync${init.query ?? ''}`, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-byte-code': getCode(), ...(init.headers as Record<string, string> | undefined) },
  })
}

async function errorOf(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { error?: string }
    if (j.error) return j.error
  } catch {
    /* not JSON */
  }
  return res.status === 404 ? 'Cloud backup is only available on the deployed app.' : `Server error (${res.status}).`
}

export async function cloudConfigured(): Promise<boolean> {
  try {
    const res = await fetch('/api/sync?status=1', { cache: 'no-store' })
    if (!res.ok) return false
    return !!((await res.json()) as { configured?: boolean }).configured
  } catch {
    return false
  }
}

export async function pushBackup(data: AppData): Promise<CloudResult<{ updatedAt: string }>> {
  try {
    const res = await call({ method: 'POST', body: JSON.stringify({ data }) })
    if (!res.ok) return { ok: false, error: await errorOf(res) }
    return { ok: true, updatedAt: ((await res.json()) as { updatedAt: string }).updatedAt }
  } catch {
    return { ok: false, error: 'No connection. It will work again when you are online.' }
  }
}

export async function pullBackup(version: 'main' | 'prev' = 'main'): Promise<CloudResult<{ empty: boolean; updatedAt?: string; data?: unknown }>> {
  try {
    const res = await call({ method: 'GET', query: `?version=${version}`, cache: 'no-store' })
    if (!res.ok) return { ok: false, error: await errorOf(res) }
    const j = (await res.json()) as { empty: boolean; updatedAt?: string; data?: unknown }
    return { ok: true, ...j }
  } catch {
    return { ok: false, error: 'No connection. It will work again when you are online.' }
  }
}

// Auto-backup: only runs after the user explicitly turned it on on THIS device
// (so a fresh, empty device can never overwrite the cloud copy by accident).
let timer: number | null = null
export const lastAuto: { at: string; error: string } = { at: '', error: '' }

export function scheduleAutoPush(data: AppData) {
  if (!isAuto() || !getCode()) return
  if (timer) window.clearTimeout(timer)
  timer = window.setTimeout(async () => {
    const r = await pushBackup(data)
    if (r.ok) {
      lastAuto.at = r.updatedAt
      lastAuto.error = ''
    } else lastAuto.error = r.error
  }, 5000)
}
