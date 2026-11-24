import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, Card, Chip, Confirm, Field, IconButton, Input, Modal, SectionTitle, Select } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { DAY_NAMES } from '../../lib/date'
import type { DayKind, DayPlan, Exercise, Workout } from '../../types'

const KIND_LABEL: Record<DayKind, string> = { workout: 'Workout', mobility: 'Gentle day', rest: 'Rest' }

export function ScheduleEditor() {
  const { data, update } = useStore()
  const [idx, setIdx] = useState<number | null>(null)
  const [f, setF] = useState<DayPlan | null>(null)
  const [err, setErr] = useState('')

  function open(i: number) {
    setIdx(i)
    setF({ ...data.schedule[i] })
    setErr('')
  }
  function save() {
    if (idx === null || !f) return
    if (!f.label.trim()) return setErr('Give the day a label.')
    if (f.kind === 'workout' && !f.workoutId) return setErr('Choose which workout this day uses.')
    const next: DayPlan = { ...f, label: f.label.trim(), note: f.note.trim(), workoutId: f.kind === 'workout' ? f.workoutId : null }
    update((d) => ({ ...d, schedule: d.schedule.map((p, i) => (i === idx ? next : p)) }))
    setIdx(null)
  }

  return (
    <>
      <div className="divide-y divide-line">
        {data.schedule.map((p, i) => {
          const w = data.workouts.find((x) => x.id === p.workoutId)
          return (
            <div key={i} className="flex items-center gap-3 py-2.5">
              <div className="w-10 text-xs text-muted">{DAY_NAMES[i].slice(0, 3)}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{p.label}</div>
                <div className="text-xs text-muted">
                  {KIND_LABEL[p.kind]}
                  {w ? ` · ${w.exercises.length} exercises` : ''}
                </div>
              </div>
              <IconButton label={`Edit ${DAY_NAMES[i]}`} onClick={() => open(i)}>
                <Pencil size={16} />
              </IconButton>
            </div>
          )
        })}
      </div>
      <Modal
        open={idx !== null}
        onClose={() => setIdx(null)}
        title={idx !== null ? `Edit ${DAY_NAMES[idx]}` : ''}
        footer={
          <Button variant="primary" className="w-full" onClick={save}>
            Save day
          </Button>
        }
      >
        {f && (
          <>
            <Field label="Type of day">
              <Select
                value={f.kind}
                onChange={(e) => {
                  const kind = e.target.value as DayKind
                  setF({
                    ...f,
                    kind,
                    workoutId: kind === 'workout' ? (f.workoutId ?? data.workouts[0]?.id ?? null) : null,
                    label: f.label || KIND_LABEL[kind],
                  })
                }}
              >
                <option value="workout">Workout</option>
                <option value="mobility">Gentle mobility / walking</option>
                <option value="rest">Rest</option>
              </Select>
            </Field>
            {f.kind === 'workout' && (
              <Field label="Workout" error={!data.workouts.length ? 'Create a workout first.' : undefined}>
                <Select
                  value={f.workoutId ?? ''}
                  onChange={(e) => {
                    const w = data.workouts.find((x) => x.id === e.target.value)
                    setF({ ...f, workoutId: e.target.value, label: w ? w.name : f.label })
                  }}
                >
                  {data.workouts.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Label" error={err}>
              <Input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} maxLength={80} />
            </Field>
            <Field label="Note (optional)">
              <Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={200} />
            </Field>
          </>
        )}
      </Modal>
    </>
  )
}

export function WorkoutsEditor() {
  const { data, update } = useStore()
  const [editing, setEditing] = useState<Workout | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [delW, setDelW] = useState<Workout | null>(null)
  const [err, setErr] = useState('')

  function newWorkout() {
    setIsNew(true)
    setErr('')
    setEditing({ id: uid(), name: '', durationMin: 25, exercises: [] })
  }
  function edit(w: Workout) {
    setIsNew(false)
    setErr('')
    setEditing(structuredClone(w))
  }
  function save() {
    if (!editing) return
    const name = editing.name.trim()
    if (!name) return setErr('Workout needs a name.')
    if (!(editing.durationMin >= 1 && editing.durationMin <= 300)) return setErr('Duration must be 1–300 minutes.')
    if (editing.exercises.some((e) => !e.name.trim())) return setErr('Every exercise needs a name.')
    const clean: Workout = { ...editing, name, exercises: editing.exercises.map((e) => ({ ...e, name: e.name.trim() })) }
    update((d) => ({
      ...d,
      workouts: isNew ? [...d.workouts, clean] : d.workouts.map((w) => (w.id === clean.id ? clean : w)),
    }))
    setEditing(null)
  }
  function removeWorkout(w: Workout) {
    update((d) => ({
      ...d,
      workouts: d.workouts.filter((x) => x.id !== w.id),
      // Any day that used it becomes a rest day so the schedule never points at nothing.
      schedule: d.schedule.map((p) =>
        p.workoutId === w.id ? { kind: 'rest', workoutId: null, label: 'Rest', note: p.note } : p,
      ),
    }))
  }
  const patchEx = (id: string, patch: Partial<Exercise>) =>
    setEditing((w) => (w ? { ...w, exercises: w.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)) } : w))

  return (
    <>
      <div className="divide-y divide-line">
        {data.workouts.map((w) => (
          <div key={w.id} className="flex items-center gap-2 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-sm">{w.name}</div>
              <div className="truncate text-xs text-muted">
                {w.durationMin} min · {w.exercises.map((e) => e.name).join(', ') || 'no exercises'}
              </div>
            </div>
            <IconButton label={`Edit ${w.name}`} onClick={() => edit(w)}>
              <Pencil size={16} />
            </IconButton>
            <IconButton label={`Delete ${w.name}`} onClick={() => setDelW(w)}>
              <Trash2 size={16} />
            </IconButton>
          </div>
        ))}
        {data.workouts.length === 0 && <p className="py-3 text-sm text-muted">No workouts. Create one to assign it to a day.</p>}
      </div>
      <Button className="mt-3" size="sm" onClick={newWorkout}>
        <Plus size={14} /> New workout
      </Button>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={isNew ? 'New workout' : 'Edit workout'}
        footer={
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button className="flex-1" variant="primary" onClick={save}>
              Save workout
            </Button>
          </div>
        }
      >
        {editing && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Field label="Name">
                  <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={60} />
                </Field>
              </div>
              <Field label="Minutes">
                <Input
                  inputMode="numeric"
                  value={String(editing.durationMin || '')}
                  onChange={(e) => setEditing({ ...editing, durationMin: Number(e.target.value.replace(/\D/g, '')) })}
                />
              </Field>
            </div>
            <div className="mb-2 text-xs text-muted">Exercises</div>
            {editing.exercises.map((e) => (
              <div key={e.id} className="mb-3 rounded-[3px] border border-line p-3">
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="Exercise name"
                    placeholder="Exercise name"
                    value={e.name}
                    onChange={(ev) => patchEx(e.id, { name: ev.target.value })}
                    maxLength={60}
                  />
                  <IconButton
                    label="Remove exercise"
                    onClick={() => setEditing({ ...editing, exercises: editing.exercises.filter((x) => x.id !== e.id) })}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Input aria-label="Sets" placeholder="Sets" value={e.sets} onChange={(ev) => patchEx(e.id, { sets: ev.target.value })} maxLength={10} />
                  <Input aria-label="Reps" placeholder="Reps (e.g. 8 or 6 per side)" value={e.reps} onChange={(ev) => patchEx(e.id, { reps: ev.target.value })} maxLength={30} />
                </div>
                <Input
                  className="mt-2"
                  aria-label="Exercise note"
                  placeholder="Note (form cue, how it felt…)"
                  value={e.note}
                  onChange={(ev) => patchEx(e.id, { note: ev.target.value })}
                  maxLength={200}
                />
              </div>
            ))}
            <Button
              size="sm"
              onClick={() =>
                setEditing({ ...editing, exercises: [...editing.exercises, { id: uid(), name: '', sets: '2', reps: '8', note: '' }] })
              }
            >
              <Plus size={14} /> Add exercise
            </Button>
            {err && (
              <p role="alert" className="mt-3 text-xs text-danger">
                {err}
              </p>
            )}
          </>
        )}
      </Modal>
      <Confirm
        open={!!delW}
        title="Delete workout?"
        message={delW ? `“${delW.name}” will be removed. Days that used it become rest days. Past logs are kept.` : ''}
        onCancel={() => setDelW(null)}
        onConfirm={() => {
          if (delW) removeWorkout(delW)
          setDelW(null)
        }}
      />
    </>
  )
}

export function PlanTab() {
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle right={<Chip>Beginner foundation</Chip>}>Weekly schedule</SectionTitle>
        <ScheduleEditor />
      </Card>
      <Card>
        <SectionTitle>Workouts</SectionTitle>
        <WorkoutsEditor />
      </Card>
    </div>
  )
}
