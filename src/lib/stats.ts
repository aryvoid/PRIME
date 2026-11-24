import type { AppData, Book } from '../types'
import { MENTAL_CATEGORIES } from '../types'
import { MENTAL_EXERCISES } from './defaults'
import { addDays, dayIndex, dayOfYear, daysBetween, parseDate, toStr, todayStr, weekStart } from './date'

export const localDateOf = (iso: string): string => toStr(new Date(iso))

/** Every date on which the user actually did something (skipped workouts don't count, but don't hurt either). */
export function activityDates(d: AppData): Set<string> {
  const s = new Set<string>()
  d.tasks.forEach((t) => t.done && t.doneAt && s.add(localDateOf(t.doneAt)))
  d.workoutLogs.forEach((w) => {
    if (w.kind === 'activity' || w.exercises.some((e) => e.status === 'done')) s.add(w.date)
  })
  Object.entries(d.routineLogs).forEach(([date, ids]) => {
    if (ids.some((id) => d.routines.some((r) => r.id === id))) s.add(date)
  })
  d.mentalLogs.forEach((m) => s.add(m.date))
  d.learningSessions.forEach((l) => s.add(l.date))
  d.recallAttempts.forEach((r) => s.add(r.date))
  d.readingLogs.forEach((r) => s.add(r.date))
  d.studySessions.forEach((x) => s.add(x.date))
  d.focusSessions.forEach((x) => x.minutes > 0 && s.add(x.date))
  Object.entries(d.reflections).forEach(([date, r]) => {
    if (r.accomplished || r.learned || r.wentWrong || r.distracted || r.improve) s.add(date)
  })
  return s
}

/**
 * Consistency streak: consecutive days with activity, ending today (or yesterday if today
 * hasn't had any yet). Planned rest days in the weekly schedule never break the streak.
 */
export function computeStreak(d: AppData, today = todayStr()): number {
  const acts = activityDates(d)
  if (acts.size === 0) return 0
  const earliest = [...acts].sort()[0]
  let day = acts.has(today) ? today : addDays(today, -1)
  let streak = 0
  for (let i = 0; i < 3650; i++) {
    if (day < earliest) break
    if (acts.has(day)) streak++
    else if (d.schedule[dayIndex(day)]?.kind === 'rest') {
      /* planned rest: bridge */
    } else break
    day = addDays(day, -1)
  }
  return streak
}

export function tasksOnDate(d: AppData, date: string) {
  const list = d.tasks.filter((t) => t.date === date)
  return { list, total: list.length, done: list.filter((t) => t.done).length }
}

export function pct(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100)
}

export function overdueTasks(d: AppData, today = todayStr()) {
  return d.tasks.filter((t) => !t.done && t.date < today)
}

export function lastNDates(n: number, today = todayStr()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i)))
}

export function lastNWeekStarts(n: number, today = todayStr()): string[] {
  const ws = weekStart(today)
  return Array.from({ length: n }, (_, i) => addDays(ws, -7 * (n - 1 - i)))
}

export function taskRate(d: AppData, from: string, to: string) {
  const list = d.tasks.filter((t) => t.date >= from && t.date <= to)
  const done = list.filter((t) => t.done).length
  return { total: list.length, done, rate: list.length ? Math.round((done / list.length) * 100) : null }
}

export function monthRange(monthOffset: number, today = todayStr()): { from: string; to: string; label: string } {
  const t = parseDate(today)
  const first = new Date(t.getFullYear(), t.getMonth() + monthOffset, 1)
  const last = new Date(t.getFullYear(), t.getMonth() + monthOffset + 1, 0)
  return {
    from: toStr(first),
    to: toStr(last),
    label: first.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }),
  }
}

/** Routine steps that apply on a given date (day-specific steps only on their days). */
export function routinesForDate(d: AppData, date: string) {
  const di = dayIndex(date)
  return d.routines.filter((r) => !r.days || r.days.length === 0 || r.days.includes(di))
}

export function routineProgress(d: AppData, date: string) {
  const ids = new Set(d.routineLogs[date] ?? [])
  const items = routinesForDate(d, date)
  return { total: items.length, done: items.filter((r) => ids.has(r.id)).length }
}

export function plannedWorkoutDays(d: AppData, from: string, to: string): string[] {
  const out: string[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (d.schedule[dayIndex(day)]?.kind === 'workout') out.push(day)
  }
  return out
}

export function workoutDoneDays(d: AppData, from: string, to: string): Set<string> {
  const s = new Set<string>()
  d.workoutLogs.forEach((w) => {
    if (w.date >= from && w.date <= to && w.kind === 'workout' && w.exercises.some((e) => e.status === 'done')) {
      s.add(w.date)
    }
  })
  return s
}

export function bookEnd(b: Book): string {
  return addDays(b.startDate, b.weeks * 7 - 1)
}

export function readingTarget(b: Book, today = todayStr()) {
  const daysLeft = Math.max(1, daysBetween(today, bookEnd(b)) + 1)
  if (b.totalPages > 0) {
    const remaining = Math.max(0, b.totalPages - b.currentPage)
    return { pagesPerDay: Math.ceil(remaining / daysLeft), daysLeft, remaining, known: true }
  }
  return { pagesPerDay: 0, daysLeft, remaining: 0, known: false }
}

export function currentBook(d: AppData): Book | undefined {
  return d.books.find((b) => b.status === 'reading')
}

export function mentalExerciseOfDay(today = todayStr()) {
  const doy = dayOfYear(today)
  const category = MENTAL_CATEGORIES[doy % MENTAL_CATEGORIES.length]
  const list = MENTAL_EXERCISES[category]
  return { category, prompt: list[Math.floor(doy / MENTAL_CATEGORIES.length) % list.length] }
}

export function todaysPlan(d: AppData, today = todayStr()) {
  const plan = d.schedule[dayIndex(today)]
  const workout = plan?.kind === 'workout' ? d.workouts.find((w) => w.id === plan.workoutId) : undefined
  return { plan, workout }
}

export function minutesLearned(d: AppData, from: string, to: string): number {
  const a = d.learningSessions.filter((l) => l.date >= from && l.date <= to).reduce((s, l) => s + l.minutes, 0)
  const b = d.studySessions.filter((l) => l.date >= from && l.date <= to).reduce((s, l) => s + l.minutes, 0)
  return a + b
}
