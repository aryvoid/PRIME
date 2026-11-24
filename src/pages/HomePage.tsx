import { useState } from 'react'
import { ArrowRight, Flame, Plus } from 'lucide-react'
import { Button, Card, Chip, Empty, Ring, SectionTitle } from '../components/ui'
import { useStore } from '../lib/store'
import { dailyLine } from '../lib/aura'
import { DAY_NAMES, dayIndex, formatLong, formatShort, formatTime, greeting, todayStr, weekStart } from '../lib/date'
import {
  computeStreak,
  currentBook,
  mentalExerciseOfDay,
  overdueTasks,
  pct,
  readingTarget,
  routineProgress,
  tasksOnDate,
  todaysPlan,
} from '../lib/stats'
import { navigate } from '../hooks/useRoute'
import { weekReport } from '../lib/ego'
import { focusStore } from '../lib/focus'
import { TaskForm } from '../features/tasks/TaskForm'
import { TaskRow } from '../features/tasks/TaskRow'
import { ReflectionForm } from '../features/reflection/ReflectionForm'
import type { Task } from '../types'

export function HomePage() {
  const { data } = useStore()
  const today = todayStr()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)

  const t = tasksOnDate(data, today)
  const overdue = overdueTasks(data, today)
  const streak = computeStreak(data, today)
  const ego = weekReport(data, today)
  const { plan, workout } = todaysPlan(data, today)
  const loggedWorkout = data.workoutLogs.find((w) => w.date === today && w.exercises.some((e) => e.status === 'done'))
  const loggedActivity = data.workoutLogs.find((w) => w.date === today && w.kind === 'activity')
  const routine = routineProgress(data, today)
  const book = currentBook(data)
  const target = book ? readingTarget(book, today) : null
  const exercise = mentalExerciseOfDay(today)
  const exerciseDone = data.mentalLogs.some((m) => m.date === today && m.prompt === exercise.prompt)
  const wk = weekStart(today)
  const goals = data.weeklyGoals.filter((g) => g.weekStart === wk)
  const upcoming = data.events
    .filter((e) => e.status === 'planned' && e.date >= today)
    .sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')))
    .slice(0, 4)
  const name = data.profile.name.trim()
  const remaining = t.total - t.done

  return (
    <div>
      <header className="mb-5">
        <p className="text-sm text-muted">{formatLong(today)}</p>
        <h1 className="display mt-1 text-[38px]">
          {greeting()}
          {name ? `, ${name}` : ''}
        </h1>
        <p className="mt-2 flex items-center gap-2 text-sm text-ice">
          <span aria-hidden className="inline-block h-[3px] w-6 -skew-x-[28deg] bg-accent" />
          {dailyLine()}
        </p>
      </header>

      <Card>
        <div className="flex items-center gap-4">
          <Ring value={pct(t.done, t.total)} label="Today's completion" />
          <div className="grid flex-1 grid-cols-3 gap-2 text-center">
            <Stat label="Tasks" value={t.total} />
            <Stat label="Done" value={t.done} />
            <Stat
              label="Streak"
              value={streak}
              icon={<Flame size={13} className={streak ? 'text-accent' : 'text-muted'} />}
            />
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          {t.total === 0
            ? 'No tasks planned for today yet.'
            : remaining === 0
              ? 'Everything planned for today is done.'
              : `${remaining} left today.`}
          {overdue.length > 0 && <span className="text-danger"> {overdue.length} overdue.</span>}
        </p>
      </Card>

      <section className="mt-4">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <button className="press min-w-0 text-left" onClick={() => navigate('ego')} aria-label="Open Ego">
              <div className="text-[11px] tracking-[0.25em] text-muted">THIS WEEK</div>
              <div className="display text-[28px] text-accent">{ego.rank.name}</div>
              <div className="text-xs text-muted">{ego.hasData ? `${ego.points} pts · ${ego.focusMin} min focus` : 'Finish something to open the week.'}</div>
            </button>
            <Button onClick={() => focusStore.start(25, '')}>Focus 25</Button>
          </div>
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle
          right={
            <button className="text-xs text-accent" onClick={() => navigate('tasks')}>
              All tasks
            </button>
          }
        >
          Today
        </SectionTitle>
        <Card>
          {t.list.length === 0 ? (
            <Empty
              title="Nothing queued."
              hint="Pick one move. Make it specific."
              action={
                <Button size="sm" variant="primary" onClick={() => setFormOpen(true)}>
                  <Plus size={14} /> Add task
                </Button>
              }
            />
          ) : (
            [...t.list]
              .sort((a, b) => Number(a.done) - Number(b.done) || (a.time || '99').localeCompare(b.time || '99'))
              .map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onEdit={(x) => {
                    setEditing(x)
                    setFormOpen(true)
                  }}
                />
              ))
          )}
        </Card>
        {overdue.length > 0 && (
          <Card className="mt-3 border-danger/40">
            <div className="mb-1 text-xs font-medium text-danger">Overdue ({overdue.length})</div>
            {overdue.slice(0, 3).map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                showDate
                onEdit={(x) => {
                  setEditing(x)
                  setFormOpen(true)
                }}
              />
            ))}
            {overdue.length > 3 && (
              <button className="mt-1 text-xs text-accent" onClick={() => navigate('tasks')}>
                See all {overdue.length}
              </button>
            )}
          </Card>
        )}
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section>
          <SectionTitle>Nagi · today’s workout</SectionTitle>
          <Card onClick={() => navigate('nagi')}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-medium">{plan?.label ?? 'Not scheduled'}</div>
                <div className="text-xs text-muted">{DAY_NAMES[dayIndex(today)]}</div>
              </div>
              {loggedWorkout || loggedActivity ? <Chip tone="accent">Logged</Chip> : <Chip>{plan?.kind ?? 'rest'}</Chip>}
            </div>
            {workout ? (
              <ul className="mt-3 space-y-1 text-sm text-muted">
                {workout.exercises.map((e) => (
                  <li key={e.id}>
                    {e.name} <span className="text-xs">· {e.sets} × {e.reps}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted">
                {plan?.kind === 'rest' ? 'Rest is part of the plan. Recovery is when you adapt.' : 'Easy movement only — keep it gentle.'}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between text-xs text-muted">
              <span>
                Grooming routine {routine.done}/{routine.total}
              </span>
              <span className="inline-flex items-center gap-1 text-accent">
                Open <ArrowRight size={12} />
              </span>
            </div>
          </Card>
        </section>

        <section>
          <SectionTitle>Kiyotaka · learning target</SectionTitle>
          <Card onClick={() => navigate('kiyotaka')}>
            <div className="flex items-start justify-between gap-2">
              <div className="text-sm font-medium">{exercise.category}</div>
              {exerciseDone && <Chip tone="accent">Done</Chip>}
            </div>
            <p className="mt-1 text-sm text-muted">{exercise.prompt}</p>
            {book && target && (
              <div className="mt-3 border-t border-line pt-3 text-xs text-muted">
                Reading <span className="text-fg">{book.title}</span>
                {target.known
                  ? ` — about ${target.pagesPerDay} pages today to stay on schedule`
                  : ' — set total pages to see a daily page target'}
              </div>
            )}
            {goals.length > 0 && (
              <div className="mt-2 text-xs text-muted">
                Weekly goals: {goals.filter((g) => g.done).length}/{goals.length} done
              </div>
            )}
          </Card>
        </section>
      </div>

      <section className="mt-6">
        <SectionTitle
          right={
            <button className="text-xs text-accent" onClick={() => navigate('calendar')}>
              Calendar
            </button>
          }
        >
          Upcoming
        </SectionTitle>
        {upcoming.length === 0 ? (
          <Empty title="No upcoming events or outings" hint="Plan something to look forward to." />
        ) : (
          <Card>
            {upcoming.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
                <div className="min-w-0">
                  <div className="truncate text-sm">{e.title}</div>
                  <div className="truncate text-xs text-muted">{e.location || (e.type === 'outing' ? 'Outing' : 'Event')}</div>
                </div>
                <div className="shrink-0 text-right text-xs text-muted">
                  <div>{e.date === today ? 'Today' : formatShort(e.date)}</div>
                  {e.time && <div>{formatTime(e.time)}</div>}
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>

      <section className="mt-6">
        <SectionTitle>Daily reflection</SectionTitle>
        <Card>
          <ReflectionForm date={today} compact />
        </Card>
      </section>

      <button
        aria-label="Quick add task"
        onClick={() => {
          setEditing(null)
          setFormOpen(true)
        }}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center cut btn-sweep press bg-accent text-accent-fg drop-shadow-[0_6px_14px_rgba(255,45,70,0.35)] md:bottom-8 md:right-8"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={24} />
      </button>

      <TaskForm open={formOpen} onClose={() => setFormOpen(false)} task={editing} />
    </div>
  )
}

function Stat({ label, value, icon }: { label: string; value: number; icon?: React.ReactNode }) {
  return (
    <div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      <div className="flex items-center justify-center gap-1 text-[11px] text-muted">
        {icon}
        {label}
      </div>
    </div>
  )
}
