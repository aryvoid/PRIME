import { useSyncExternalStore } from 'react'

/** Active focus session, kept outside React so the timer survives navigation and reloads. Time is timestamp-based, never tick-counted. */
export interface ActiveFocus {
  label: string
  totalMs: number
  startedAt: number
  pausedAt: number | null
  pausedMs: number
}

const KEY = 'prime-focus-active'
let active: ActiveFocus | null = load()
const subs = new Set<() => void>()

function load(): ActiveFocus | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const a = JSON.parse(raw) as ActiveFocus
    if (typeof a.totalMs === 'number' && typeof a.startedAt === 'number' && a.totalMs > 0) return a
  } catch {
    /* ignore */
  }
  return null
}

function set(a: ActiveFocus | null) {
  active = a
  try {
    if (a) localStorage.setItem(KEY, JSON.stringify(a))
    else localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f())
}

export const focusStore = {
  get: () => active,
  subscribe(f: () => void) {
    subs.add(f)
    return () => {
      subs.delete(f)
    }
  },
  start(minutes: number, label: string) {
    const m = Math.min(180, Math.max(1, Math.round(minutes)))
    set({ label: label.trim().slice(0, 80), totalMs: m * 60_000, startedAt: Date.now(), pausedAt: null, pausedMs: 0 })
  },
  pause() {
    if (active && active.pausedAt === null) set({ ...active, pausedAt: Date.now() })
  },
  resume() {
    if (active && active.pausedAt !== null) set({ ...active, pausedMs: active.pausedMs + (Date.now() - active.pausedAt), pausedAt: null })
  },
  clear() {
    set(null)
  },
}

export const useFocus = () => useSyncExternalStore(focusStore.subscribe, focusStore.get)

export const elapsedMs = (a: ActiveFocus, now = Date.now()) => Math.max(0, (a.pausedAt ?? now) - a.startedAt - a.pausedMs)
export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
