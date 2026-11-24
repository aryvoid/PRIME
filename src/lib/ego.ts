import type { AppData } from '../types'
import { addDays, todayStr, weekStart } from './date'
import { activityDates, computeStreak, localDateOf, minutesLearned, plannedWorkoutDays, routineProgress, workoutDoneDays } from './stats'

/**
 * Ego score = a transparent weekly tally of what you actually did (Mon–Sun).
 * Every part is capped so grinding one thing can't carry the week, nothing is ever subtracted,
 * and rest days or skipped workouts never cost points. Zero data means no rank.
 */
export const RANKS = [
  { min: 0, name: 'Unranked' },
  { min: 1, name: 'Reserve' },
  { min: 30, name: 'Challenger' },
  { min: 70, name: 'Striker' },
  { min: 110, name: 'Egoist' },
  { min: 140, name: 'Monster' },
] as const

export function rankFor(points: number) {
  let idx = 0
  RANKS.forEach((r, i) => {
    if (points >= r.min) idx = i
  })
  const next = RANKS[idx + 1]
  return { name: RANKS[idx].name, index: idx, next: next ? { name: next.name, at: next.min } : null, from: RANKS[idx].min }
}

export interface Part {
  key: string
  label: string
  points: number
  cap: number
  detail: string
}

export interface WeekReport {
  from: string
  to: string // last day counted (today for the current week)
  elapsedDays: number
  points: number
  parts: Part[]
  rank: ReturnType<typeof rankFor>
  tasks: { planned: number; done: number }
  focusMin: number
  focusSessions: number
  workouts: { planned: number; done: number }
  learningMin: number
  pagesRead: number
  reflectionDays: number
  activeDays: number
  streak: number
  hasData: boolean
}

export function weekReport(d: AppData, today = todayStr(), weekOffset = 0): WeekReport {
  const from = addDays(weekStart(today), weekOffset * 7)
  const end = addDays(from, 6)
  const to = end > today ? today : end
  const elapsedDays = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1)
  const days: string[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day)
  const inRange = (date: string) => date >= from && date <= to

  const planned = d.tasks.filter((t) => inRange(t.date))
  const tasksDoneInWeek = d.tasks.filter((t) => t.done && t.doneAt && inRange(localDateOf(t.doneAt))).length
  const focus = d.focusSessions.filter((f) => inRange(f.date))
  const focusMin = focus.reduce((s, f) => s + f.minutes, 0)
  const wPlanned = plannedWorkoutDays(d, from, to)
  const wDone = workoutDoneDays(d, from, to)
  const bodyDays = new Set<string>()
  d.workoutLogs.forEach((w) => {
    if (inRange(w.date) && (w.kind === 'activity' || w.exercises.some((e) => e.status === 'done'))) bodyDays.add(w.date)
  })
  const routineDays = days.filter((x) => {
    const p = routineProgress(d, x)
    return p.total > 0 && p.done / p.total >= 0.5
  }).length
  const learnMin = minutesLearned(d, from, to)
  const readDays = new Set(d.readingLogs.filter((r) => inRange(r.date)).map((r) => r.date)).size
  const pages = d.readingLogs.filter((r) => inRange(r.date)).reduce((s, r) => s + r.pages, 0)
  const recalls = d.recallAttempts.filter((r) => inRange(r.date)).length
  const mentalDays = new Set(d.mentalLogs.filter((m) => inRange(m.date)).map((m) => m.date)).size
  const reflDays = Object.entries(d.reflections).filter(([date, r]) => inRange(date) && (r.accomplished || r.learned || r.wentWrong || r.distracted || r.improve)).length

  const parts: Part[] = [
    { key: 'tasks', label: 'Tasks finished', cap: 30, points: Math.min(30, tasksDoneInWeek * 3), detail: `${tasksDoneInWeek} × 3` },
    { key: 'focus', label: 'Focus time', cap: 40, points: Math.min(40, Math.ceil(focusMin / 5)), detail: `${focusMin} min ÷ 5, rounded up` },
    { key: 'body', label: 'Nagi: body', cap: 24, points: Math.min(24, bodyDays.size * 8), detail: `${bodyDays.size} active day(s) × 8` },
    { key: 'routine', label: 'Grooming routine', cap: 14, points: Math.min(14, routineDays * 2), detail: `${routineDays} day(s) ≥ half done × 2` },
    {
      key: 'mind',
      label: 'Kiyotaka: mind',
      cap: 49,
      points:
        Math.min(20, Math.floor(learnMin / 10)) + Math.min(10, readDays * 2) + Math.min(10, recalls * 2) + Math.min(9, mentalDays * 3),
      detail: `${learnMin} min learned, ${readDays} reading day(s), ${recalls} recall(s), ${mentalDays} exercise day(s)`,
    },
    { key: 'reflect', label: 'Reflection', cap: 20, points: Math.min(20, reflDays * 4), detail: `${reflDays} day(s) × 4` },
  ]
  const points = parts.reduce((s, p) => s + p.points, 0)
  const act = activityDates(d)
  const activeDays = days.filter((x) => act.has(x)).length
  return {
    from,
    to,
    elapsedDays,
    points,
    parts,
    rank: rankFor(points),
    tasks: { planned: planned.length, done: planned.filter((t) => t.done).length },
    focusMin,
    focusSessions: focus.length,
    workouts: { planned: wPlanned.length, done: wPlanned.filter((x) => wDone.has(x)).length },
    learningMin: learnMin,
    pagesRead: pages,
    reflectionDays: reflDays,
    activeDays,
    streak: computeStreak(d, today),
    hasData: points > 0 || activeDays > 0 || planned.length > 0,
  }
}

export interface Verdict {
  gap: string | null
  move: string
}

/** Rule-based (no AI): finds the weakest area that has something to compare, and suggests one small next move. */
export function verdict(r: WeekReport): Verdict {
  if (!r.hasData) return { gap: null, move: 'Nothing logged this week yet. Run one 25-minute focus session to open the week.' }
  const c: { ratio: number; gap: string; move: string }[] = []
  if (r.tasks.planned > 0)
    c.push({
      ratio: r.tasks.done / r.tasks.planned,
      gap: `Tasks: ${r.tasks.done} of ${r.tasks.planned} planned tasks done.`,
      move: 'Plan 3 tasks a day, not 8. Finish the hardest one first.',
    })
  if (r.workouts.planned > 0)
    c.push({
      ratio: r.workouts.done / r.workouts.planned,
      gap: `Body: ${r.workouts.done} of ${r.workouts.planned} planned workout days done. Rest and skipped days are not failures.`,
      move: 'Keep it light: one short mobility or walking session counts.',
    })
  if (r.elapsedDays >= 3)
    c.push({
      ratio: r.reflectionDays / r.elapsedDays,
      gap: `Reflection: written on ${r.reflectionDays} of ${r.elapsedDays} days.`,
      move: 'Write three lines tonight: what moved, what stalled, what you change.',
    })
  if (r.elapsedDays >= 3)
    c.push({
      ratio: r.focusMin === 0 ? 0 : Math.min(1, r.focusMin / (r.elapsedDays * 25)),
      gap: r.focusMin === 0 ? 'Focus: no focus sessions this week.' : `Focus: ${r.focusMin} min across ${r.focusSessions} session(s).`,
      move: 'Book two 25-minute focus sessions on your two best days.',
    })
  const weak = c.filter((x) => x.ratio < 0.6).sort((a, b) => a.ratio - b.ratio)[0]
  if (!weak) return { gap: null, move: 'No weak spot found. Hold the pace and do not add more.' }
  return { gap: weak.gap, move: weak.move }
}
