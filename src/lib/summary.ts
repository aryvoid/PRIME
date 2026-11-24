import type { AppData } from '../types'
import { addDays, DAY_NAMES, dayIndex, formatLong, formatShort, formatTime, todayStr } from './date'
import {
  computeStreak,
  currentBook,
  mentalExerciseOfDay,
  overdueTasks,
  pct,
  plannedWorkoutDays,
  readingTarget,
  routineProgress,
  taskRate,
  tasksOnDate,
  todaysPlan,
  workoutDoneDays,
  minutesLearned,
} from './stats'
import { verdict, weekReport } from './ego'

/**
 * Plain-text snapshot of the user's real data. Used in two places:
 *  1. copied by the user into ChatGPT (fallback mode), and
 *  2. optionally sent to the Byte backend with a chat message (the user can turn this off).
 */
export function buildSummary(d: AppData, today = todayStr()): string {
  const L: string[] = []
  const name = d.profile.name.trim() || 'the user'
  L.push(`PRIME snapshot for ${name} — ${formatLong(today)} (${today})`)
  L.push('')

  const t = tasksOnDate(d, today)
  const od = overdueTasks(d, today)
  L.push(`TASKS TODAY: ${t.done}/${t.total} done (${pct(t.done, t.total)}%)`)
  t.list.forEach((x) =>
    L.push(`- [${x.done ? 'x' : ' '}] ${x.title} (${x.category}, ${x.priority}${x.time ? ', ' + formatTime(x.time) : ''})`),
  )
  if (od.length) {
    L.push(`OVERDUE (${od.length}):`)
    od.slice(0, 10).forEach((x) => L.push(`- ${x.title} (was due ${formatShort(x.date)}, ${x.priority})`))
  }
  const upcoming = d.tasks
    .filter((x) => !x.done && x.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6)
  if (upcoming.length) {
    L.push('UPCOMING TASKS:')
    upcoming.forEach((x) => L.push(`- ${x.title} (${formatShort(x.date)}, ${x.priority})`))
  }
  L.push('')

  const { plan, workout } = todaysPlan(d, today)
  L.push(`WORKOUT TODAY (${DAY_NAMES[dayIndex(today)]}): ${plan?.label ?? 'none'}`)
  if (workout) {
    workout.exercises.forEach((e) => L.push(`- ${e.name}: ${e.sets} × ${e.reps}`))
    const logged = d.workoutLogs.find((w) => w.date === today && w.workoutId === workout.id)
    L.push(logged ? 'Logged today.' : 'Not logged yet.')
  }
  const r = routineProgress(d, today)
  L.push(`GROOMING ROUTINE TODAY: ${r.done}/${r.total} steps done`)
  L.push('')

  const book = currentBook(d)
  if (book) {
    const rt = readingTarget(book, today)
    L.push(
      `READING: "${book.title}" — page ${book.currentPage}${book.totalPages ? '/' + book.totalPages : ''}` +
        (rt.known ? `, about ${rt.pagesPerDay} pages/day to finish on schedule` : ', total pages not set'),
    )
  }
  const me = mentalExerciseOfDay(today)
  L.push(`TODAY'S MENTAL EXERCISE (${me.category}): ${me.prompt}`)
  const wg = d.weeklyGoals.filter((g) => g.weekStart === addDays(today, -dayIndex(today)))
  if (wg.length) {
    L.push('WEEKLY LEARNING GOALS:')
    wg.forEach((g) => L.push(`- [${g.done ? 'x' : ' '}] ${g.text}`))
  }
  L.push('')

  const ev = d.events
    .filter((e) => e.status === 'planned' && e.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 5)
  if (ev.length) {
    L.push('UPCOMING EVENTS:')
    ev.forEach((e) =>
      L.push(`- ${e.title} (${e.type}) ${formatShort(e.date)}${e.time ? ' ' + formatTime(e.time) : ''}${e.location ? ' @ ' + e.location : ''}`),
    )
    L.push('')
  }

  const from7 = addDays(today, -6)
  const planned = plannedWorkoutDays(d, from7, today)
  const doneDays = workoutDoneDays(d, from7, today)
  const tr = taskRate(d, from7, today)
  L.push('LAST 7 DAYS (real data):')
  L.push(`- Consistency streak: ${computeStreak(d, today)} day(s) (planned rest days do not break it)`)
  L.push(`- Tasks: ${tr.done}/${tr.total} due tasks completed${tr.rate === null ? '' : ` (${tr.rate}%)`}`)
  L.push(`- Planned workout days: ${planned.length}; workouts done on ${planned.filter((x) => doneDays.has(x)).length} of them (skipping is fine, not a failure)`)
  L.push(`- Learning/study minutes: ${minutesLearned(d, from7, today)}`)

  const wr = weekReport(d, today)
  L.push(`THIS WEEK (Mon–today): ${wr.points} ego points, rank ${wr.rank.name}; focus ${wr.focusMin} min in ${wr.focusSessions} session(s); tasks ${wr.tasks.done}/${wr.tasks.planned}`)
  const vd = verdict(wr)
  if (vd.gap) L.push(`- Weakest area (rule-based): ${vd.gap}`)
  if (d.ego.declaration) L.push(`USER'S OWN DECLARATION: "${d.ego.declaration}"${d.ego.rules.length ? ' Rules: ' + d.ego.rules.map((r) => `"${r}"`).join('; ') : ''}`)

  const refl = d.reflections[today] ?? d.reflections[addDays(today, -1)]
  if (refl && refl.improve) L.push(`- Latest reflection says to improve: ${refl.improve}`)
  return L.join('\n')
}
