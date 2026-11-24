import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Square } from 'lucide-react'
import { Button } from './ui'
import { useStore } from '../lib/store'
import { uid } from '../lib/id'
import { todayStr } from '../lib/date'
import { elapsedMs, fmtClock, focusStore, useFocus, type ActiveFocus } from '../lib/focus'

type Done = { minutes: number; completed: boolean; label: string; planned: number } | null

/** Full-screen focus ("trap") mode. Logs only time that really ran; an early stop logs what was done, under a minute logs nothing. */
export function FocusScreen() {
  const { update } = useStore()
  const active = useFocus()
  const [now, setNow] = useState(() => Date.now())
  const [done, setDone] = useState<Done>(null)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [expiredAtLoad] = useState(() => {
    const a = focusStore.get()
    return !!a && elapsedMs(a) >= a.totalMs
  })
  const handled = useRef(false)

  function log(a: ActiveFocus, minutes: number, completed: boolean) {
    if (minutes < 1) return
    update((d) => ({
      ...d,
      focusSessions: [
        ...d.focusSessions,
        { id: uid(), date: todayStr(), label: a.label, plannedMin: Math.round(a.totalMs / 60000), minutes, completed, startedAt: new Date(a.startedAt).toISOString() },
      ],
    }))
  }

  // Tick.
  useEffect(() => {
    if (!active) return
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [active])

  // Natural finish while the screen was open.
  useEffect(() => {
    if (!active || handled.current || expiredAtLoad) return
    if (elapsedMs(active, now) >= active.totalMs) {
      handled.current = true
      const minutes = Math.round(active.totalMs / 60000)
      log(active, minutes, true)
      setDone({ minutes, completed: true, label: active.label, planned: minutes })
      focusStore.clear()
      try {
        navigator.vibrate?.([220, 90, 220])
      } catch {
        /* ignore */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, active])

  // Keep the screen awake while a session runs.
  useEffect(() => {
    if (!active || active.pausedAt !== null) return
    let lock: { release: () => Promise<void> } | null = null
    const get = async () => {
      try {
        const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
        lock = (await nav.wakeLock?.request('screen')) ?? null
      } catch {
        /* not supported or denied */
      }
    }
    void get()
    const vis = () => document.visibilityState === 'visible' && void get()
    document.addEventListener('visibilitychange', vis)
    return () => {
      document.removeEventListener('visibilitychange', vis)
      void lock?.release().catch(() => undefined)
    }
  }, [active])

  // Tab title shows the clock.
  useEffect(() => {
    if (!active) return
    const prev = document.title
    document.title = `${fmtClock(active.totalMs - elapsedMs(active, now))} · PRIME`
    return () => {
      document.title = prev
    }
  }, [active, now])

  if (done) {
    return (
      <div className="focus-screen" role="dialog" aria-modal="true" aria-label="Focus session finished">
        <div className="focus-flash" aria-hidden />
        <div className="relative z-10 px-6 text-center">
          <div className="display text-[64px] text-fg">{done.completed ? 'Locked in.' : 'Logged.'}</div>
          <p className="mt-3 text-lg text-ice">
            {done.minutes} min{done.label ? ` · ${done.label}` : ''}
          </p>
          <p className="mt-1 text-sm text-muted">Saved to your week. Real minutes only.</p>
          <div className="mt-8 flex justify-center gap-3">
            <Button
              onClick={() => {
                setDone(null)
                handled.current = false
                focusStore.start(done.planned || 25, done.label)
              }}
            >
              Another {done.planned || 25}
            </Button>
            <Button variant="outline" onClick={() => setDone(null)}>
              Done
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!active) return null

  const elapsed = elapsedMs(active, now)
  const left = active.totalMs - elapsed
  const frac = Math.min(1, elapsed / active.totalMs)
  const paused = active.pausedAt !== null
  const minsDone = Math.floor(elapsed / 60000)

  if (expiredAtLoad && !handled.current) {
    const planned = Math.round(active.totalMs / 60000)
    return (
      <div className="focus-screen" role="dialog" aria-modal="true" aria-label="Focus session time is up">
        <div className="relative z-10 px-6 text-center">
          <div className="display text-[48px]">Time’s up.</div>
          <p className="mt-3 text-muted">The {planned}-minute session ended while the app was closed. Did you stay on it?</p>
          <div className="mt-8 flex justify-center gap-3">
            <Button
              onClick={() => {
                handled.current = true
                log(active, planned, true)
                focusStore.clear()
              }}
            >
              Yes, log {planned} min
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                handled.current = true
                focusStore.clear()
              }}
            >
              Discard
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="focus-screen" role="dialog" aria-modal="true" aria-label="Focus session">
      <div className="relative z-10 flex w-full max-w-md flex-col items-center px-6">
        <div className="mb-2 h-6 text-sm tracking-[0.3em] text-muted">{active.label ? active.label.toUpperCase() : 'FOCUS'}</div>
        <div className={paused ? 'focus-clock focus-paused' : 'focus-clock'} aria-live="off">
          {fmtClock(left)}
        </div>
        <div className="focus-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(frac * 100)}>
          <i style={{ width: `${frac * 100}%` }} />
        </div>
        <p className="mt-4 h-5 text-xs text-muted">{paused ? 'Paused.' : 'No noise. One thing.'}</p>

        {confirmEnd ? (
          <div className="mt-8 text-center">
            <p className="text-sm">{minsDone >= 1 ? `End now? ${minsDone} min will be logged.` : 'End now? Under a minute, so nothing is logged.'}</p>
            <div className="mt-3 flex justify-center gap-3">
              <Button
                variant="danger"
                onClick={() => {
                  handled.current = true
                  log(active, minsDone, false)
                  setDone(minsDone >= 1 ? { minutes: minsDone, completed: false, label: active.label, planned: Math.round(active.totalMs / 60000) } : null)
                  focusStore.clear()
                  setConfirmEnd(false)
                }}
              >
                End session
              </Button>
              <Button variant="outline" onClick={() => setConfirmEnd(false)}>
                Keep going
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 flex gap-3">
            <Button variant="outline" onClick={() => (paused ? focusStore.resume() : focusStore.pause())}>
              {paused ? <Play size={16} /> : <Pause size={16} />} {paused ? 'Resume' : 'Pause'}
            </Button>
            <Button variant="ghost" onClick={() => setConfirmEnd(true)}>
              <Square size={14} /> End
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
