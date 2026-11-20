import { Card, Empty, PageHeader, SectionTitle, Bar } from '../components/ui'
import { ActivityGrid, BarChart, type BarDatum } from '../components/charts'
import { useStore } from '../lib/store'
import { DAY_SHORT, addDays, formatShort, parseDate, todayStr } from '../lib/date'
import {
  activityDates,
  computeStreak,
  lastNDates,
  lastNWeekStarts,
  minutesLearned,
  monthRange,
  pct,
  plannedWorkoutDays,
  routineProgress,
  taskRate,
  workoutDoneDays,
} from '../lib/stats'

export function ProgressPage() {
  const { data } = useStore()
  const today = todayStr()

  const hasAnything =
    data.tasks.length +
      data.workoutLogs.length +
      data.learningSessions.length +
      data.studySessions.length +
      data.readingLogs.length +
      Object.keys(data.routineLogs).length >
    0

  const weeks = lastNWeekStarts(8, today)
  const wkLabel = (w: string) => formatShort(w)
  const weekEnd = (w: string) => (addDays(w, 6) > today ? today : addDays(w, 6))

  const taskWeekly: BarDatum[] = weeks.map((w) => {
    const r = taskRate(data, w, addDays(w, 6))
    return { label: wkLabel(w), value: r.rate, title: `Week of ${wkLabel(w)}: ${r.done}/${r.total} tasks done` }
  })
  const months = [-5, -4, -3, -2, -1, 0].map((o) => monthRange(o, today))
  const taskMonthly: BarDatum[] = months.map((m) => {
    const r = taskRate(data, m.from, m.to)
    return { label: m.label.split(' ')[0], value: r.rate, title: `${m.label}: ${r.done}/${r.total} tasks done` }
  })

  const workoutWeekly: BarDatum[] = weeks.map((w) => {
    const done = workoutDoneDays(data, w, weekEnd(w)).size
    return { label: wkLabel(w), value: done, title: `Week of ${wkLabel(w)}: ${done} workout days` }
  })
  const learnWeekly: BarDatum[] = weeks.map((w) => {
    const m = minutesLearned(data, w, weekEnd(w))
    return { label: wkLabel(w), value: m, title: `Week of ${wkLabel(w)}: ${m} min` }
  })

  const days14 = lastNDates(14, today)
  const groomDays: BarDatum[] = days14.map((d) => {
    const r = routineProgress(data, d)
    return {
      label: String(parseDate(d).getDate()),
      value: r.total ? pct(r.done, r.total) : null,
      title: `${formatShort(d)}: ${r.done}/${r.total} steps`,
    }
  })
  const groomTracked = groomDays.filter((g) => g.value !== null && g.value > 0)
  const groomAvg = groomTracked.length ? Math.round(groomTracked.reduce((s, g) => s + (g.value ?? 0), 0) / groomTracked.length) : null

  const start56 = addDays(weekStartOf(today), -49)
  const gridDays = Array.from({ length: 56 }, (_, i) => addDays(start56, i))
  const acts = activityDates(data)
  const activeDays56 = gridDays.filter((d) => d <= today && acts.has(d)).length

  // Neutral week-over-week comparison.
  const thisW = weeks[weeks.length - 1]
  const lastW = weeks[weeks.length - 2]
  const tasksThis = taskRate(data, thisW, addDays(thisW, 6)).done
  const tasksLast = taskRate(data, lastW, addDays(lastW, 6)).done
  const minsThis = minutesLearned(data, thisW, today)
  const minsLast = minutesLearned(data, lastW, addDays(lastW, 6))
  const wkPlanned = plannedWorkoutDays(data, thisW, today).length
  const wkDone = workoutDoneDays(data, thisW, today).size

  const totalDone = data.tasks.filter((t) => t.done).length
  const sessionsDone = data.workoutLogs.filter((w) => w.kind === 'workout' && w.exercises.some((e) => e.status === 'done')).length
  const pagesRead = data.readingLogs.reduce((s, l) => s + l.pages, 0)
  const streak = computeStreak(data, today)
  const booksProgress = data.books.filter((b) => b.totalPages > 0)

  return (
    <div>
      <PageHeader title="Progress" subtitle="Real data only — trends, not judgement" />
      {!hasAnything && (
        <div className="mb-4">
          <Empty title="Nothing to chart yet" hint="Complete a task, log a workout or finish a learning session and your trends will appear here." />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Tile label="Tasks completed" value={totalDone} />
        <Tile label="Workout sessions" value={sessionsDone} />
        <Tile label="Learning sessions" value={data.learningSessions.length + data.studySessions.length} />
        <Tile label="Pages read" value={pagesRead} />
      </div>

      <section className="mt-6">
        <SectionTitle>This week vs last week</SectionTitle>
        <Card>
          <Row label="Tasks completed" a={tasksThis} b={tasksLast} />
          <Row label="Minutes learned" a={minsThis} b={minsLast} />
          <div className="flex items-center justify-between py-2 text-sm">
            <span className="text-muted">Workouts done / planned so far</span>
            <span className="tabular-nums">
              {wkDone} / {wkPlanned}
            </span>
          </div>
          <div className="flex items-center justify-between py-2 text-sm">
            <span className="text-muted">Consistency streak</span>
            <span className="tabular-nums">{streak} {streak === 1 ? 'day' : 'days'}</span>
          </div>
          <p className="mt-1 text-[11px] text-muted">Planned rest days never break the streak, and skipped workouts are not counted as failures.</p>
        </Card>
      </section>

      <Chart title="Weekly task completion (%)" note="Share of tasks due that week that were completed. Empty slot = no tasks were due.">
        <BarChart data={taskWeekly} max={100} unit="%" />
      </Chart>
      <Chart title="Monthly task completion (%)" note="Same measure by calendar month.">
        <BarChart data={taskMonthly} max={100} unit="%" />
      </Chart>
      <Chart title="Workout days per week" note="Days with at least one exercise marked done.">
        <BarChart data={workoutWeekly} unit="" />
      </Chart>
      <Chart title="Learning minutes per week" note="Learning protocol + Study Room sessions.">
        <BarChart data={learnWeekly} unit=" min" />
      </Chart>

      <Chart
        title="Grooming routine · last 14 days"
        note={groomAvg === null ? 'No routine steps checked in this period.' : `Average ${groomAvg}% on days you tracked it.`}
      >
        <BarChart data={groomDays} max={100} unit="%" />
      </Chart>

      <section className="mt-6">
        <SectionTitle>Reading progress</SectionTitle>
        <Card>
          {booksProgress.length === 0 ? (
            <p className="text-sm text-muted">Set total pages on a book (Kiyotaka → Reading) to track progress here.</p>
          ) : (
            booksProgress.map((b) => (
              <div key={b.id} className="mb-3 last:mb-0">
                <div className="mb-1 flex justify-between text-sm">
                  <span className="truncate pr-2">{b.title}</span>
                  <span className="text-xs text-muted tabular-nums">{pct(b.currentPage, b.totalPages)}%</span>
                </div>
                <Bar value={pct(b.currentPage, b.totalPages)} />
              </div>
            ))
          )}
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Active days · last 8 weeks</SectionTitle>
        <Card>
          <ActivityGrid days={gridDays} active={acts} />
          <div className="mt-2 flex justify-between text-[11px] text-muted">
            <span>{DAY_SHORT[0]}–{DAY_SHORT[6]} per column</span>
            <span>{activeDays56} active days</span>
          </div>
        </Card>
      </section>
    </div>
  )
}

function weekStartOf(s: string) {
  const d = parseDate(s)
  const dow = (d.getDay() + 6) % 7
  return addDays(s, -dow)
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </Card>
  )
}

function Chart({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <SectionTitle>{title}</SectionTitle>
      <Card>
        {children}
        {note && <p className="mt-2 text-[11px] text-muted">{note}</p>}
      </Card>
    </section>
  )
}

function Row({ label, a, b }: { label: string; a: number; b: number }) {
  const diff = a - b
  return (
    <div className="flex items-center justify-between border-b border-line py-2 text-sm">
      <span className="text-muted">{label}</span>
      <span className="tabular-nums">
        {a} <span className="text-xs text-muted">vs {b} ({diff === 0 ? 'same' : diff > 0 ? `+${diff}` : diff})</span>
      </span>
    </div>
  )
}
