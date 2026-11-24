import { useState } from 'react'
import { Check, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { Bar, Button, Card, Checkbox, Chip, Empty, IconButton, Input, SectionTitle, cx } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { DAY_SHORT, dayIndex, todayStr } from '../../lib/date'
import { pct, routineProgress, routinesForDate } from '../../lib/stats'
import { SUGGESTED_ROUTINES } from '../../lib/defaults'
import type { RoutineItem } from '../../types'

const daysLabel = (days?: number[]) =>
  !days || days.length === 0 || days.length === 7 ? 'Daily' : [...days].sort().map((d) => DAY_SHORT[d]).join(' · ')

function DayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const all = value.length === 0 || value.length === 7
  return (
    <div className="mt-2" role="group" aria-label="Days this step applies">
      <div className="mb-1 text-[11px] text-muted">Repeats: {all ? 'every day' : 'selected days only'}</div>
      <div className="flex gap-1">
        {DAY_SHORT.map((d, i) => {
          const on = value.includes(i)
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={d}
              onClick={() => onChange(on ? value.filter((x) => x !== i) : [...value, i])}
              className={cx(
                'h-9 flex-1 rounded-[3px] border text-[11px]',
                on ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted',
              )}
            >
              {d}
            </button>
          )
        })}
      </div>
      <p className="mt-1 text-[11px] text-muted">Leave all unselected for daily.</p>
    </div>
  )
}

export function RoutineEditor() {
  const { data, update } = useStore()
  const [editId, setEditId] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [days, setDays] = useState<number[]>([])
  const [adding, setAdding] = useState<'morning' | 'night' | null>(null)
  const [err, setErr] = useState('')
  const [addedMsg, setAddedMsg] = useState('')

  function commit() {
    const label = text.trim()
    if (!label) return setErr('Write the step first.')
    if (label.length > 90) return setErr('Max 90 characters.')
    const d = days.length === 7 ? [] : [...days].sort()
    if (adding) update((s) => ({ ...s, routines: [...s.routines, { id: uid(), period: adding, label, days: d }] }))
    else if (editId) update((s) => ({ ...s, routines: s.routines.map((r) => (r.id === editId ? { ...r, label, days: d } : r)) }))
    cancel()
  }
  function cancel() {
    setEditId(null)
    setAdding(null)
    setText('')
    setDays([])
    setErr('')
  }
  const remove = (id: string) =>
    update((d) => ({
      ...d,
      routines: d.routines.filter((r) => r.id !== id),
      routineLogs: Object.fromEntries(Object.entries(d.routineLogs).map(([k, v]) => [k, v.filter((x) => x !== id)])),
    }))

  function addSuggested() {
    let added = 0
    update((d) => {
      const have = new Set(d.routines.map((r) => `${r.period}|${r.label.toLowerCase()}`))
      const fresh: RoutineItem[] = SUGGESTED_ROUTINES.filter((r) => !have.has(`${r.period}|${r.label.toLowerCase()}`)).map((r) => ({ ...r, id: uid() }))
      added = fresh.length
      return fresh.length ? { ...d, routines: [...d.routines, ...fresh] } : d
    })
    setAddedMsg(added ? `Added ${added} suggested steps.` : 'You already have all suggested steps.')
  }

  const form = (
    <div className="mt-1">
      <EditRow text={text} setText={setText} err={err} onSave={commit} onCancel={cancel} />
      <DayPicker value={days} onChange={setDays} />
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={addSuggested}>
          <Sparkles size={14} /> Add suggested daily/weekly steps
        </Button>
        <span className="text-[11px] text-muted" aria-live="polite">
          {addedMsg}
        </span>
      </div>
      {(['morning', 'night'] as const).map((period) => (
        <div key={period}>
          <div className="mb-1 text-xs text-muted">{period === 'night' ? 'Evening / night' : 'Morning'}</div>
          {data.routines
            .filter((r) => r.period === period)
            .map((r) => (
              <div key={r.id} className="border-b border-line py-1 last:border-b-0">
                {editId === r.id ? (
                  form
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="flex-1 px-1 text-sm">
                      {r.label}
                      <span className="ml-2 text-[11px] text-muted">{daysLabel(r.days)}</span>
                    </span>
                    <IconButton
                      label={`Edit ${r.label}`}
                      onClick={() => {
                        cancel()
                        setEditId(r.id)
                        setText(r.label)
                        setDays(r.days ?? [])
                      }}
                    >
                      <Pencil size={16} />
                    </IconButton>
                    <IconButton label={`Delete ${r.label}`} onClick={() => remove(r.id)}>
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                )}
              </div>
            ))}
          {adding === period ? (
            form
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="mt-1"
              onClick={() => {
                cancel()
                setAdding(period)
              }}
            >
              <Plus size={14} /> Add step
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}

function EditRow({
  text,
  setText,
  err,
  onSave,
  onCancel,
}: {
  text: string
  setText: (s: string) => void
  err: string
  onSave: () => void
  onCancel: () => void
}) {
  return (
    <div className="flex-1">
      <div className="flex items-center gap-1">
        <Input
          autoFocus
          aria-label="Routine step"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSave()
            if (e.key === 'Escape') onCancel()
          }}
          maxLength={90}
        />
        <IconButton label="Save step" onClick={onSave}>
          <Check size={16} />
        </IconButton>
        <IconButton label="Cancel" onClick={onCancel}>
          <X size={16} />
        </IconButton>
      </div>
      {err && (
        <p role="alert" className="mt-1 text-xs text-danger">
          {err}
        </p>
      )}
    </div>
  )
}

export function GroomingTab() {
  const { data, update } = useStore()
  const [editing, setEditing] = useState(false)
  const today = todayStr()
  const done = new Set(data.routineLogs[today] ?? [])
  const prog = routineProgress(data, today)
  const todays = routinesForDate(data, today)
  const weekly = data.routines.filter((r) => r.days && r.days.length > 0 && r.days.length < 7)
  const todayIdx = dayIndex(today)

  const toggle = (id: string, v: boolean) =>
    update((d) => {
      const cur = new Set(d.routineLogs[today] ?? [])
      if (v) cur.add(id)
      else cur.delete(id)
      return { ...d, routineLogs: { ...d.routineLogs, [today]: [...cur] } }
    })

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle
          right={
            <Button size="sm" variant="ghost" onClick={() => setEditing((e) => !e)}>
              {editing ? 'Done editing' : 'Edit routine'}
            </Button>
          }
        >
          Grooming today
        </SectionTitle>
        {editing ? (
          <RoutineEditor />
        ) : data.routines.length === 0 ? (
          <Empty title="No routine steps" hint="Tap Edit routine, then “Add suggested steps” to start with a gentle plan." />
        ) : todays.length === 0 ? (
          <Empty title="Nothing scheduled today" hint="A free day. Your daily steps appear here when you add them." />
        ) : (
          <>
            <div className="mb-3">
              <Bar value={pct(prog.done, prog.total)} />
              <div className="mt-1 text-[11px] text-muted">
                {prog.done}/{prog.total} steps done today
              </div>
            </div>
            {(['morning', 'night'] as const).map((period) => {
              const items = todays.filter((r) => r.period === period)
              if (!items.length) return null
              return (
                <div key={period} className="mb-2">
                  <div className="text-xs text-muted">{period === 'morning' ? 'Morning' : 'Evening / night'}</div>
                  {items.map((r) => (
                    <div key={r.id} className="flex items-center gap-1">
                      <Checkbox checked={done.has(r.id)} onChange={(v) => toggle(r.id, v)} label={r.label} />
                      <span className={cx('flex-1 text-sm', done.has(r.id) && 'text-muted line-through')}>{r.label}</span>
                      {r.days && r.days.length > 0 && r.days.length < 7 && <Chip>today only</Chip>}
                    </div>
                  ))}
                </div>
              )
            })}
          </>
        )}
      </Card>

      {!editing && weekly.length > 0 && (
        <Card>
          <SectionTitle>Weekly rhythm</SectionTitle>
          <div className="space-y-1.5">
            {DAY_SHORT.map((d, i) => {
              const items = weekly.filter((r) => r.days!.includes(i))
              return (
                <div key={d} className={cx('flex gap-3 text-xs', i === todayIdx ? 'text-fg' : 'text-muted')}>
                  <span className={cx('w-8 shrink-0', i === todayIdx && 'text-accent')}>{d}</span>
                  <span>{items.length ? items.map((r) => r.label.replace(/ \(.*\)$/, '')).join(' · ') : '—'}</span>
                </div>
              )
            })}
          </div>
          <p className="mt-2 text-[11px] text-muted">Daily steps happen every day; this shows the extra steps for specific days.</p>
        </Card>
      )}

      <p className="px-1 text-xs text-muted">
        A simple, gentle routine done regularly beats a complicated one. If a product irritates your skin, stop using it. For persistent skin problems or any
        prescription treatment, see a dermatologist.
      </p>
    </div>
  )
}
