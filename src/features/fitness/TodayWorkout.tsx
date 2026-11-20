import { useEffect, useMemo, useState } from 'react'
import { Check, SkipForward, Undo2 } from 'lucide-react'
import { Button, Card, Chip, Field, Input, SectionTitle, Select, cx } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { DAY_NAMES, dayIndex, todayStr } from '../../lib/date'
import { todaysPlan } from '../../lib/stats'
import type { ExerciseStatus, WorkoutLog } from '../../types'

export function SafetyCard() {
  return (
    <Card>
      <SectionTitle>Safety and recovery</SectionTitle>
      <ul className="space-y-1.5 text-sm text-muted">
        <li>Move slowly. Stop an exercise if you feel sharp pain, dizziness or anything that feels wrong.</li>
        <li>Slight muscle tiredness is normal; pain in joints is not. Skip that move and note it.</li>
        <li>Warm up with 2–3 minutes of easy movement. Drink water. Sleep is part of training.</li>
        <li>Rest days are part of the plan, and a skipped session is not a failure. Pick it up next time.</li>
        <li>This is a beginner foundation plan, not medical advice. If you have a health concern, check with a doctor.</li>
      </ul>
    </Card>
  )
}

export function TodayWorkout() {
  const { data, update } = useStore()
  const today = todayStr()
  const { plan, workout: planned } = todaysPlan(data, today)
  const [workoutId, setWorkoutId] = useState<string | null>(planned?.id ?? null)
  const workout = data.workouts.find((w) => w.id === workoutId) ?? null
  const existing = data.workoutLogs.find((l) => l.date === today && l.kind === 'workout' && l.workoutId === workoutId)

  const [status, setStatus] = useState<Record<string, ExerciseStatus>>({})
  const [note, setNote] = useState('')
  const [minutes, setMinutes] = useState('')
  const [justSaved, setJustSaved] = useState(false)

  // Activity (mobility / walk) logging
  const [actName, setActName] = useState('')
  const [actMin, setActMin] = useState('15')
  const [actNote, setActNote] = useState('')
  const [actErr, setActErr] = useState('')

  useEffect(() => {
    setWorkoutId(planned?.id ?? null)
  }, [planned?.id])

  useEffect(() => {
    const s: Record<string, ExerciseStatus> = {}
    workout?.exercises.forEach((e) => {
      s[e.id] = existing?.exercises.find((x) => x.exerciseId === e.id)?.status ?? 'pending'
    })
    setStatus(s)
    setNote(existing?.note ?? '')
    setMinutes(String(existing?.durationMin ?? workout?.durationMin ?? ''))
    setJustSaved(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workoutId, existing?.id, workout?.id])

  const counts = useMemo(() => {
    const v = Object.values(status)
    return {
      done: v.filter((x) => x === 'done').length,
      skipped: v.filter((x) => x === 'skipped').length,
      total: v.length,
    }
  }, [status])

  function saveWorkout() {
    if (!workout) return
    const log: WorkoutLog = {
      id: existing?.id ?? uid(),
      date: today,
      workoutId: workout.id,
      name: workout.name,
      kind: 'workout',
      durationMin: Math.max(0, Math.round(Number(minutes) || 0)),
      exercises: workout.exercises.map((e) => ({
        exerciseId: e.id,
        name: e.name,
        detail: `${e.sets} × ${e.reps}`,
        status: status[e.id] ?? 'pending',
      })),
      note: note.trim(),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    }
    update((d) => ({
      ...d,
      workoutLogs: existing ? d.workoutLogs.map((l) => (l.id === log.id ? log : l)) : [...d.workoutLogs, log],
    }))
    setJustSaved(true)
  }

  function saveActivity() {
    const name = (actName || plan?.label || 'Activity').trim()
    const m = Math.round(Number(actMin))
    if (!Number.isFinite(m) || m < 1 || m > 600) {
      setActErr('Enter minutes between 1 and 600.')
      return
    }
    setActErr('')
    const log: WorkoutLog = {
      id: uid(),
      date: today,
      workoutId: null,
      name,
      kind: 'activity',
      durationMin: m,
      exercises: [],
      note: actNote.trim(),
      createdAt: new Date().toISOString(),
    }
    update((d) => ({ ...d, workoutLogs: [...d.workoutLogs, log] }))
    setActName('')
    setActNote('')
  }

  const todaysActivities = data.workoutLogs.filter((l) => l.date === today && l.kind === 'activity')
  const set = (id: string, s: ExerciseStatus) => {
    setStatus((p) => ({ ...p, [id]: s }))
    setJustSaved(false)
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-muted">{DAY_NAMES[dayIndex(today)]}</div>
            <div className="mt-0.5 text-lg font-semibold">{plan?.label ?? 'No plan'}</div>
            {plan?.note && <p className="mt-1 text-sm text-muted">{plan.note}</p>}
          </div>
          <Chip tone={plan?.kind === 'workout' ? 'accent' : 'default'}>
            {plan?.kind === 'workout' ? 'Workout' : plan?.kind === 'mobility' ? 'Gentle day' : 'Rest'}
          </Chip>
        </div>
        {plan?.kind === 'rest' && (
          <p className="mt-3 text-sm text-muted">Rest is when your body adapts. Nothing is required today.</p>
        )}
      </Card>

      {plan?.kind === 'workout' && data.workouts.length > 1 && (
        <Field label="Workout for today">
          <Select value={workoutId ?? ''} onChange={(e) => setWorkoutId(e.target.value || null)}>
            {data.workouts.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
                {w.id === planned?.id ? ' (planned)' : ''}
              </option>
            ))}
          </Select>
        </Field>
      )}

      {workout ? (
        <Card>
          <SectionTitle
            right={
              <span className="text-xs text-muted">
                {counts.done} done · {counts.skipped} skipped · {counts.total} total
              </span>
            }
          >
            {workout.name} · ~{workout.durationMin} min
          </SectionTitle>
          {workout.exercises.length === 0 && <p className="py-3 text-sm text-muted">No exercises yet. Add some in the Plan tab.</p>}
          {workout.exercises.map((e) => {
            const s = status[e.id] ?? 'pending'
            return (
              <div key={e.id} className="border-b border-line py-3 last:border-b-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className={cx('text-sm font-medium', s === 'skipped' && 'text-muted line-through')}>{e.name}</div>
                    <div className="text-xs text-muted">
                      {e.sets} × {e.reps}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {s === 'pending' ? (
                      <>
                        <Button size="sm" variant="primary" onClick={() => set(e.id, 'done')} aria-label={`Mark ${e.name} done`}>
                          <Check size={15} /> Done
                        </Button>
                        <Button size="sm" onClick={() => set(e.id, 'skipped')} aria-label={`Skip ${e.name}`}>
                          <SkipForward size={14} /> Skip
                        </Button>
                      </>
                    ) : (
                      <>
                        <Chip tone={s === 'done' ? 'accent' : 'default'}>{s === 'done' ? 'Done' : 'Skipped'}</Chip>
                        <Button size="sm" variant="ghost" onClick={() => set(e.id, 'pending')} aria-label={`Undo ${e.name}`}>
                          <Undo2 size={14} />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                {e.note && <p className="mt-1 text-xs text-muted">{e.note}</p>}
              </div>
            )
          })}
          <div className="mt-3 grid grid-cols-3 gap-3">
            <Field label="Minutes">
              <Input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))} />
            </Field>
            <div className="col-span-2">
              <Field label="Notes (how did it feel?)">
                <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
              </Field>
            </div>
          </div>
          <Button variant="primary" className="w-full" onClick={saveWorkout} disabled={counts.done + counts.skipped === 0}>
            {existing ? 'Update session log' : 'Save session'}
          </Button>
          {(justSaved || existing) && (
            <p className="mt-2 text-center text-xs text-muted">
              {justSaved ? 'Saved. Skipped exercises are fine — they never count against you.' : 'A session is already logged today.'}
            </p>
          )}
        </Card>
      ) : (
        <Card>
          <SectionTitle>Log gentle activity</SectionTitle>
          <p className="mb-3 text-sm text-muted">A walk, stretching or mobility work counts. Log it if you want to see it in your history.</p>
          <Field label="What did you do?">
            <Input value={actName} onChange={(e) => setActName(e.target.value)} placeholder={plan?.label ?? 'Walk'} maxLength={80} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Minutes" error={actErr}>
              <Input inputMode="numeric" value={actMin} onChange={(e) => setActMin(e.target.value.replace(/\D/g, ''))} />
            </Field>
            <div className="col-span-2">
              <Field label="Note">
                <Input value={actNote} onChange={(e) => setActNote(e.target.value)} maxLength={300} />
              </Field>
            </div>
          </div>
          <Button variant="primary" className="w-full" onClick={saveActivity}>
            Log activity
          </Button>
          {todaysActivities.length > 0 && (
            <div className="mt-3 text-xs text-muted">
              Logged today: {todaysActivities.map((a) => `${a.name} (${a.durationMin} min)`).join(', ')}
            </div>
          )}
        </Card>
      )}

      <SafetyCard />
    </div>
  )
}
