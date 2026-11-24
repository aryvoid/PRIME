import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData } from '../types'
import { clearData, loadData, requestPersistence, saveData, getStorageMode } from './db'
import { defaultData } from './defaults'
import { hydrate } from './validate'
import { scheduleAutoPush } from './cloud'

export type SaveState = 'idle' | 'saving' | 'saved' | 'error'

interface Store {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
  replaceAll: (d: AppData) => void
  resetAll: () => Promise<void>
  saveState: SaveState
  storageMode: 'indexeddb' | 'localstorage'
  persisted: boolean
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [persisted, setPersisted] = useState(false)
  const latest = useRef<AppData | null>(null)
  const timer = useRef<number | null>(null)
  const dirty = useRef(false)
  const loaded = useRef(false)

  useEffect(() => {
    let alive = true
    loadData().then((raw) => {
      if (!alive) return
      const d = hydrate(raw)
      latest.current = d
      loaded.current = true
      setData(d)
    })
    requestPersistence().then((p) => alive && setPersisted(p))
    return () => {
      alive = false
    }
  }, [])

  const flush = useCallback(async () => {
    if (!dirty.current || !latest.current) return
    dirty.current = false
    setSaveState('saving')
    try {
      await saveData(latest.current)
      setSaveState('saved')
      scheduleAutoPush(latest.current)
    } catch {
      dirty.current = true
      setSaveState('error')
    }
  }, [])

  const schedule = useCallback(() => {
    dirty.current = true
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 250)
  }, [flush])

  useEffect(() => {
    const onHide = () => {
      if (timer.current) window.clearTimeout(timer.current)
      void flush()
    }
    const onVis = () => document.visibilityState === 'hidden' && onHide()
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [flush])

  const update = useCallback(
    (fn: (d: AppData) => AppData) => {
      if (!loaded.current || !latest.current) return
      const next = fn(latest.current)
      latest.current = next
      setData(next)
      schedule()
    },
    [schedule],
  )

  const replaceAll = useCallback(
    (d: AppData) => {
      latest.current = d
      loaded.current = true
      setData(d)
      schedule()
    },
    [schedule],
  )

  const resetAll = useCallback(async () => {
    if (timer.current) window.clearTimeout(timer.current)
    dirty.current = false
    await clearData()
    const d = defaultData()
    latest.current = d
    setData(d)
    setSaveState('idle')
    try {
      localStorage.removeItem('prime-theme')
    } catch {
      /* ignore */
    }
  }, [])

  // Keep theme in sync with settings.
  useEffect(() => {
    if (!data) return
    document.documentElement.setAttribute('data-theme', data.settings.theme)
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', data.settings.theme === 'dark' ? '#08070b' : '#f2f0f6')
    try {
      localStorage.setItem('prime-theme', data.settings.theme)
    } catch {
      /* ignore */
    }
  }, [data])

  const value = useMemo<Store | null>(
    () =>
      data
        ? { data, update, replaceAll, resetAll, saveState, storageMode: getStorageMode(), persisted }
        : null,
    [data, update, replaceAll, resetAll, saveState, persisted],
  )

  if (!value) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted text-sm">Loading PRIME…</div>
    )
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}
