import { useMemo, useState } from 'react'
import { Pencil, Play, Trash2 } from 'lucide-react'
import { Bar, Button, Card, Chip, Empty, IconButton, Input, PageHeader, SectionTitle, cx } from '../components/ui'
import { useStore } from '../lib/store'
import { todayStr, dayIndex, formatShort } from '../lib/date'
import { RANKS, weekReport } from '../lib/ego'
import { focusStore } from '../lib/focus'
import { Evaluation } from '../features/ego/Evaluation'

const PRESETS = [15, 25, 45, 60]

function Declaration() {
  const { data, update } = useStore()
  const ego = data.ego
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(ego.declaration)
  const [rules, setRules] = useState<string[]>([...ego.rules, '', '', ''].slice(0, 3))
  const [err, setErr] = useState('')

  function save() {
    const t = text.trim()
    if (!t) return setErr('Write your declaration first.')
    update((d) => ({ ...d, ego: { declaration: t.slice(0, 140), rules: rules.map((r) => r.trim()).filter(Boolean).slice(0, 3), updatedAt: new Date().toISOString() } }))
    setEditing(false)
    setErr('')
  }

  if (!editing && ego.declaration)
    return (
      <Card>
        <div className="flex items-start justify-between gap-2">
          <p className="display text-[30px]">{ego.declaration}</p>
          <IconButton
            label="Edit declaration"
            onClick={() => {
              setText(ego.declaration)
              setRules([...ego.rules, '', '', ''].slice(0, 3))
              setEditing(true)
            }}
          >
            <Pencil size={16} />
          </IconButton>
        </div>
        {ego.rules.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {ego.rules.map((r, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-ice">
                <span aria-hidden className="inline-block h-[3px] w-4 -skew-x-[28deg] bg-accent" />
                {r}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] text-muted">Shown every time PRIME opens.</p>
      </Card>
    )

  return (
    <Card>
      <p className="text-sm text-muted">{editing ? 'Edit your declaration.' : 'One sentence that says what you are here to become. It opens the app every time.'}</p>
      <div className="mt-3 space-y-2">
        <Input aria-label="Declaration" placeholder="e.g. I build calm, sharp, dangerous skill." maxLength={140} value={text} onChange={(e) => setText(e.target.value)} />
        {rules.map((r, i) => (
          <Input
            key={i}
            aria-label={`Rule ${i + 1}`}
            placeholder={`Rule ${i + 1} (optional)`}
            maxLength={80}
            value={r}
            onChange={(e) => setRules(rules.map((x, j) => (j === i ? e.target.value : x)))}
          />
        ))}
      </div>
      {err && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {err}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button onClick={save}>Save declaration</Button>
        {editing && (
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>
    </Card>
  )
}

export function EgoPage() {
  const { data, update } = useStore()
  const today = todayStr()
  const [minutes, setMinutes] = useState(25)
  const [custom, setCustom] = useState('')
  const [label, setLabel] = useState('')
  const [evalOpen, setEvalOpen] = useState(false)
  const [explain, setExplain] = useState(false)

  const report = useMemo(() => weekReport(data, today), [data, today])
  const previous = useMemo(() => weekReport(data, today, -1), [data, today])
  const openTasks = data.tasks.filter((t) => t.date === today && !t.done).slice(0, 3)
  const todayFocus = data.focusSessions.filter((f) => f.date === today).reduce((s, f) => s + f.minutes, 0)
  const recent = [...data.focusSessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 5)
  const rank = report.rank
  const span = rank.next ? rank.next.at - rank.from : 1
  const prog = rank.next ? Math.round(((report.points - rank.from) / span) * 100) : 100
  const isSunday = dayIndex(today) === 6

  const chosen = custom.trim() ? Math.round(Number(custom)) : minutes
  const validMin = Number.isFinite(chosen) && chosen >= 1 && chosen <= 180

  return (
    <div>
      <PageHeader title="Ego" subtitle="Your declaration, your focus, your week. Real data only." />

      <Declaration />

      <div className="mt-6">
        <SectionTitle>Focus</SectionTitle>
        <Card>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Session length">
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={!custom.trim() && minutes === m}
                onClick={() => {
                  setMinutes(m)
                  setCustom('')
                }}
                className={cx(
                  'press min-h-10 min-w-16 rounded-[3px] border px-3 text-sm',
                  !custom.trim() && minutes === m ? 'border-accent bg-accent-soft text-fg' : 'border-line text-muted',
                )}
              >
                {m} min
              </button>
            ))}
            <Input
              aria-label="Custom minutes"
              inputMode="numeric"
              placeholder="Custom"
              className="!w-24"
              value={custom}
              onChange={(e) => setCustom(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
            />
          </div>
          <div className="mt-3">
            <Input aria-label="What are you focusing on" placeholder="Focus on… (optional)" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} />
            {openTasks.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {openTasks.map((t) => (
                  <button key={t.id} type="button" onClick={() => setLabel(t.title.slice(0, 80))} className="press">
                    <Chip>{t.title.length > 28 ? t.title.slice(0, 28) + '…' : t.title}</Chip>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <Button disabled={!validMin} onClick={() => focusStore.start(chosen, label)}>
              <Play size={16} /> Start {validMin ? chosen : ''} min
            </Button>
            <span className="text-xs text-muted">Today: {todayFocus} min</span>
          </div>
          {!validMin && <p className="mt-2 text-xs text-danger">Choose 1–180 minutes.</p>}
        </Card>

        {recent.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {recent.map((f) => (
              <div key={f.id} className="flex items-center gap-2 rounded-[3px] border border-line px-3 py-1.5 text-sm">
                <span className="num text-xl">{f.minutes}</span>
                <span className="text-xs text-muted">min</span>
                <span className="min-w-0 flex-1 truncate text-muted">{f.label || 'Focus'}</span>
                <span className="text-[11px] text-muted">{formatShort(f.date)}{f.completed ? '' : ' · ended early'}</span>
                <IconButton label={`Delete session ${f.minutes} min`} onClick={() => update((d) => ({ ...d, focusSessions: d.focusSessions.filter((x) => x.id !== f.id) }))}>
                  <Trash2 size={15} />
                </IconButton>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6">
        <SectionTitle>This week</SectionTitle>
        <Card>
          {report.hasData ? (
            <>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[11px] tracking-[0.25em] text-muted">RANK</div>
                  <div className="display text-[44px] text-accent">{rank.name}</div>
                </div>
                <div className="text-right">
                  <div className="num text-4xl">{report.points}</div>
                  <div className="text-xs text-muted">points</div>
                </div>
              </div>
              <div className="mt-3">
                <Bar value={prog} />
                <div className="mt-1 text-[11px] text-muted">{rank.next ? `${rank.next.at - report.points} pts to ${rank.next.name}` : 'Top rank reached this week.'}</div>
              </div>
            </>
          ) : (
            <Empty title="Unranked" hint="Finish a task, run a focus session or log a workout. Your first points open the week." />
          )}
          <button type="button" className="press mt-3 text-xs text-muted underline" aria-expanded={explain} onClick={() => setExplain((x) => !x)}>
            How points work
          </button>
          {explain && (
            <div className="mt-2 space-y-1 text-xs text-muted">
              {report.parts.map((p) => (
                <div key={p.key} className="flex justify-between gap-3">
                  <span>
                    {p.label} <span className="opacity-70">({p.detail})</span>
                  </span>
                  <span className="text-fg">
                    {p.points}/{p.cap}
                  </span>
                </div>
              ))}
              <p className="pt-1">
                Ranks: {RANKS.slice(1).map((r) => `${r.name} ${r.min}+`).join(', ')}. Nothing is ever subtracted. Rest days and skipped workouts never cost points.
              </p>
            </div>
          )}
        </Card>
        <Button className="mt-3 w-full" variant={isSunday ? 'primary' : 'outline'} onClick={() => setEvalOpen(true)}>
          {isSunday ? 'Run this week’s evaluation' : 'Run evaluation (week so far)'}
        </Button>
      </div>

      {evalOpen && <Evaluation report={report} previous={previous} onClose={() => setEvalOpen(false)} />}
    </div>
  )
}
