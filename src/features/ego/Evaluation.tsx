import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui'
import { navigate } from '../../hooks/useRoute'
import { formatShort } from '../../lib/date'
import { verdict, type WeekReport } from '../../lib/ego'

function useCountUp(target: number, on: boolean, ms = 700) {
  const [v, setV] = useState(on ? 0 : target)
  useEffect(() => {
    if (!on) return setV(target)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || target === 0) return setV(target)
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, on, ms])
  return v
}

function Row({ label, value, unit, sub, shown }: { label: string; value: number; unit?: string; sub?: string; shown: boolean }) {
  const n = useCountUp(value, shown)
  return (
    <div className={shown ? 'eval-row eval-row-on' : 'eval-row'}>
      <div className="eval-slash" aria-hidden />
      <div className="flex items-baseline justify-between gap-3 border-b border-line py-3">
        <div>
          <div className="text-sm text-fg">{label}</div>
          {sub && <div className="text-xs text-muted">{sub}</div>}
        </div>
        <div className="num text-4xl text-fg">
          {n}
          {unit && <span className="ml-1 text-base text-muted">{unit}</span>}
        </div>
      </div>
    </div>
  )
}

/** Match-report style weekly evaluation: rows land one by one, then the rank stamps in. Real numbers only. */
export function Evaluation({ report, previous, onClose }: { report: WeekReport; previous: WeekReport | null; onClose: () => void }) {
  const rows = [
    { label: 'Tasks done', value: report.tasks.done, sub: report.tasks.planned ? `of ${report.tasks.planned} planned` : 'none planned' },
    { label: 'Focus', value: report.focusMin, unit: 'min', sub: `${report.focusSessions} session(s)` },
    { label: 'Body', value: report.workouts.done, sub: report.workouts.planned ? `of ${report.workouts.planned} planned workout days` : 'no workout days planned' },
    { label: 'Learning', value: report.learningMin, unit: 'min', sub: `${report.pagesRead} pages read` },
    { label: 'Reflection', value: report.reflectionDays, sub: `day(s) written of ${report.elapsedDays}` },
    { label: 'Active days', value: report.activeDays, sub: `of ${report.elapsedDays} · streak ${report.streak}` },
  ]
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [stage, setStage] = useState(reduce ? rows.length + 3 : 0)
  const timer = useRef<number | undefined>(undefined)
  const total = rows.length + 3 // rows, rank stamp, verdict, actions

  useEffect(() => {
    if (stage >= total) return
    timer.current = window.setTimeout(() => setStage((s) => s + 1), stage === 0 ? 500 : stage === rows.length ? 900 : 480)
    return () => window.clearTimeout(timer.current)
  }, [stage, total, rows.length])

  const v = verdict(report)
  const pts = useCountUp(report.points, stage > rows.length)
  const delta = previous && previous.points > 0 ? report.points - previous.points : null

  return (
    <div className="eval-screen" role="dialog" aria-modal="true" aria-label="Weekly evaluation" onClick={() => setStage(total)}>
      <div className="mx-auto w-full max-w-md px-6 pb-16 pt-12">
        <div className="text-xs tracking-[0.3em] text-muted">WEEKLY EVALUATION</div>
        <h2 className="display mt-1 text-[44px]">
          {formatShort(report.from)} – {formatShort(report.to)}
        </h2>
        <div className="mt-4">
          {rows.map((r, i) => (
            <Row key={r.label} {...r} shown={stage > i} />
          ))}
        </div>

        {stage > rows.length && (
          <div className="eval-stamp mt-8 text-center">
            <div className="text-xs tracking-[0.3em] text-muted">RANK</div>
            <div className="display text-[72px] leading-none text-accent">{report.rank.name}</div>
            <div className="num mt-1 text-2xl">{pts} pts</div>
            {delta !== null && delta !== 0 && <div className="mt-1 text-xs text-muted">{delta > 0 ? `+${delta}` : delta} vs last week</div>}
            {report.rank.next && <div className="mt-1 text-xs text-muted">{report.rank.next.at - report.points} pts to {report.rank.next.name}</div>}
          </div>
        )}

        {stage > rows.length + 1 && (
          <div className="eval-verdict mt-8 border-l-2 border-accent pl-4">
            {v.gap && <p className="text-sm text-fg">{v.gap}</p>}
            <p className={v.gap ? 'mt-2 text-sm text-ice' : 'text-sm text-ice'}>Next move: {v.move}</p>
          </div>
        )}

        {stage >= total && (
          <div className="eval-verdict mt-8 flex gap-3">
            <Button onClick={onClose}>Close</Button>
            <Button
              variant="outline"
              onClick={() => {
                onClose()
                navigate('byte')
              }}
            >
              Ask Byte
            </Button>
          </div>
        )}
        {stage < total && <p className="mt-8 text-center text-xs text-muted">Tap anywhere to skip.</p>}
      </div>
    </div>
  )
}
