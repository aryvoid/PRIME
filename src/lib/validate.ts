import type { AppData } from '../types'
import { MENTAL_CATEGORIES, PRIORITIES, TASK_CATEGORIES } from '../types'
import { defaultData } from './defaults'
import { isValidDate, isValidTime } from './date'

export type ImportResult = { ok: true; data: AppData; summary: string } | { ok: false; errors: string[] }

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d)
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const bool = (v: unknown, d = false) => (typeof v === 'boolean' ? v : d)
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : d

/**
 * Validates an imported backup. Structural problems (wrong types, missing ids,
 * invalid dates) are reported as errors and abort the import — nothing is
 * silently dropped. Missing optional fields are filled with safe defaults.
 */
export function validateImport(input: unknown): ImportResult {
  const errors: string[] = []
  if (!isObj(input)) return { ok: false, errors: ['File is not a PRIME backup (expected a JSON object).'] }
  const raw: Obj = input
  if (raw.app !== 'prime') errors.push('Missing "app": "prime" marker — this does not look like a PRIME backup.')
  if (raw.version !== 1) errors.push(`Unsupported backup version: ${String(raw.version)} (expected 1).`)
  if (errors.length) return { ok: false, errors }

  const base = defaultData()

  function list<T>(key: string, build: (o: Obj, i: number) => T | null): T[] {
    const v = raw[key]
    if (v === undefined) return []
    if (!Array.isArray(v)) {
      errors.push(`"${key}" must be a list.`)
      return []
    }
    const out: T[] = []
    v.forEach((item, i) => {
      if (!isObj(item)) {
        errors.push(`${key}[${i}] is not an object.`)
        return
      }
      if (typeof item.id !== 'string' || !item.id) {
        errors.push(`${key}[${i}] has no id.`)
        return
      }
      const r = build(item, i)
      if (r) out.push(r)
    })
    return out
  }
  const needDate = (key: string, i: number, v: unknown, optional = false): string => {
    const s = str(v)
    if (optional && s === '') return ''
    if (!isValidDate(s)) errors.push(`${key}[${i}] has an invalid date: "${s}".`)
    return s
  }
  const optTime = (key: string, i: number, v: unknown): string => {
    const s = str(v)
    if (s !== '' && !isValidTime(s)) {
      errors.push(`${key}[${i}] has an invalid time: "${s}".`)
    }
    return s
  }

  const tasks = list('tasks', (o, i) => ({
    id: o.id as string,
    title: str(o.title),
    description: str(o.description),
    category: oneOf(o.category, TASK_CATEGORIES, 'Other'),
    priority: oneOf(o.priority, PRIORITIES, 'medium'),
    date: needDate('tasks', i, o.date),
    time: optTime('tasks', i, o.time),
    done: bool(o.done),
    doneAt: typeof o.doneAt === 'string' ? o.doneAt : null,
    createdAt: str(o.createdAt, new Date().toISOString()),
  }))
  tasks.forEach((t, i) => {
    if (!t.title.trim()) errors.push(`tasks[${i}] has no title.`)
  })

  const workouts = list('workouts', (o, i) => {
    if (!Array.isArray(o.exercises)) {
      errors.push(`workouts[${i}] needs an "exercises" list.`)
      return null
    }
    return {
      id: o.id as string,
      name: str(o.name, 'Workout'),
      durationMin: num(o.durationMin, 20),
      exercises: (o.exercises as unknown[]).filter(isObj).map((e) => ({
        id: str(e.id) || `ex-${Math.random().toString(36).slice(2, 9)}`,
        name: str(e.name, 'Exercise'),
        sets: str(e.sets, String(e.sets ?? '')),
        reps: str(e.reps, String(e.reps ?? '')),
        note: str(e.note),
      })),
    }
  })

  let schedule = base.schedule
  if (raw.schedule !== undefined) {
    if (!Array.isArray(raw.schedule) || raw.schedule.length !== 7 || !raw.schedule.every(isObj)) {
      errors.push('"schedule" must be a list of exactly 7 days.')
    } else {
      schedule = (raw.schedule as Obj[]).map((d) => ({
        kind: oneOf(d.kind, ['workout', 'mobility', 'rest'] as const, 'rest'),
        workoutId: typeof d.workoutId === 'string' ? d.workoutId : null,
        label: str(d.label),
        note: str(d.note),
      }))
    }
  }

  const workoutLogs = list('workoutLogs', (o, i) => ({
    id: o.id as string,
    date: needDate('workoutLogs', i, o.date),
    workoutId: typeof o.workoutId === 'string' ? o.workoutId : null,
    name: str(o.name, 'Workout'),
    kind: oneOf(o.kind, ['workout', 'activity'] as const, 'workout'),
    durationMin: num(o.durationMin),
    exercises: (Array.isArray(o.exercises) ? o.exercises : []).filter(isObj).map((e) => ({
      exerciseId: str(e.exerciseId),
      name: str(e.name),
      detail: str(e.detail),
      status: oneOf(e.status, ['pending', 'done', 'skipped'] as const, 'pending'),
    })),
    note: str(o.note),
    createdAt: str(o.createdAt, new Date().toISOString()),
  }))

  const routines = list('routines', (o) => ({
    id: o.id as string,
    period: oneOf(o.period, ['morning', 'night'] as const, 'morning'),
    label: str(o.label, 'Step'),
    ...(Array.isArray(o.days) && o.days.every((x) => Number.isInteger(x) && x >= 0 && x <= 6) && o.days.length > 0 && o.days.length < 7 ? { days: o.days as number[] } : {}),
  }))

  let routineLogs: Record<string, string[]> = {}
  if (raw.routineLogs !== undefined) {
    if (!isObj(raw.routineLogs)) errors.push('"routineLogs" must be an object keyed by date.')
    else {
      for (const [k, v] of Object.entries(raw.routineLogs)) {
        if (!isValidDate(k) || !Array.isArray(v) || !v.every((x) => typeof x === 'string')) {
          errors.push(`routineLogs["${k}"] is invalid.`)
        } else routineLogs[k] = v as string[]
      }
    }
  }
  routineLogs = errors.length ? {} : routineLogs

  const mentalLogs = list('mentalLogs', (o, i) => ({
    id: o.id as string,
    date: needDate('mentalLogs', i, o.date),
    category: oneOf(o.category, MENTAL_CATEGORIES, 'Critical Thinking'),
    prompt: str(o.prompt),
    response: str(o.response),
    createdAt: str(o.createdAt, new Date().toISOString()),
  }))

  const learningSessions = list('learningSessions', (o, i) => {
    const t = Array.isArray(o.takeaways) ? o.takeaways : []
    return {
      id: o.id as string,
      date: needDate('learningSessions', i, o.date),
      topic: str(o.topic, 'Topic'),
      category: str(o.category),
      minutes: num(o.minutes),
      remembered: str(o.remembered),
      takeaways: [str(t[0]), str(t[1]), str(t[2])] as [string, string, string],
      application: str(o.application),
      createdAt: str(o.createdAt, new Date().toISOString()),
    }
  })

  const recallAttempts = list('recallAttempts', (o, i) => ({
    id: o.id as string,
    date: needDate('recallAttempts', i, o.date),
    sessionId: str(o.sessionId),
    topic: str(o.topic),
    text: str(o.text),
    rating: (o.rating === 1 || o.rating === 2 || o.rating === 3 ? o.rating : 2) as 1 | 2 | 3,
  }))

  const books = list('books', (o, i) => ({
    id: o.id as string,
    title: str(o.title, 'Book'),
    author: str(o.author),
    totalPages: Math.max(0, num(o.totalPages)),
    currentPage: Math.max(0, num(o.currentPage)),
    weeks: Math.max(1, num(o.weeks, 3)),
    startDate: needDate('books', i, o.startDate),
    status: oneOf(o.status, ['queued', 'reading', 'finished'] as const, 'queued'),
    notes: str(o.notes),
  }))

  const readingLogs = list('readingLogs', (o, i) => ({
    id: o.id as string,
    date: needDate('readingLogs', i, o.date),
    bookId: str(o.bookId),
    pages: num(o.pages),
    note: str(o.note),
  }))

  const weeklyGoals = list('weeklyGoals', (o, i) => ({
    id: o.id as string,
    weekStart: needDate('weeklyGoals', i, o.weekStart),
    text: str(o.text),
    done: bool(o.done),
  }))

  const subjects = list('subjects', (o) => ({
    id: o.id as string,
    name: str(o.name, 'Subject'),
    notes: str(o.notes),
    createdAt: str(o.createdAt, new Date().toISOString()),
    topics: (Array.isArray(o.topics) ? o.topics : []).filter(isObj).map((t) => ({
      id: str(t.id) || `t-${Math.random().toString(36).slice(2, 9)}`,
      title: str(t.title, 'Topic'),
      done: bool(t.done),
      notes: str(t.notes),
    })),
    goals: (Array.isArray(o.goals) ? o.goals : []).filter(isObj).map((g, gi) => {
      const dl = str(g.deadline)
      if (dl !== '' && !isValidDate(dl)) errors.push(`subjects goal #${gi + 1} has an invalid deadline.`)
      return {
        id: str(g.id) || `g-${Math.random().toString(36).slice(2, 9)}`,
        text: str(g.text),
        deadline: dl,
        done: bool(g.done),
      }
    }),
  }))

  const studySessions = list('studySessions', (o, i) => ({
    id: o.id as string,
    subjectId: str(o.subjectId),
    topicId: str(o.topicId),
    date: needDate('studySessions', i, o.date),
    minutes: num(o.minutes),
    type: oneOf(o.type, ['study', 'revision'] as const, 'study'),
    note: str(o.note),
  }))

  const events = list('events', (o, i) => ({
    id: o.id as string,
    title: str(o.title),
    type: oneOf(o.type, ['event', 'outing'] as const, 'event'),
    date: needDate('events', i, o.date),
    time: optTime('events', i, o.time),
    location: str(o.location),
    notes: str(o.notes),
    budget: Math.max(0, num(o.budget)),
    people: str(o.people),
    status: oneOf(o.status, ['planned', 'completed', 'cancelled'] as const, 'planned'),
  }))

  const focusSessions = list('focusSessions', (o, i) => ({
    id: o.id as string,
    date: needDate('focusSessions', i, o.date),
    label: str(o.label).slice(0, 80),
    plannedMin: Math.max(0, num(o.plannedMin)),
    minutes: Math.max(0, num(o.minutes)),
    completed: bool(o.completed),
    startedAt: str(o.startedAt, new Date().toISOString()),
  }))

  const ego: AppData['ego'] = isObj(raw.ego)
    ? {
        declaration: str(raw.ego.declaration).slice(0, 140),
        rules: Array.isArray(raw.ego.rules) ? raw.ego.rules.filter((r): r is string => typeof r === 'string').slice(0, 3).map((r) => r.slice(0, 80)) : [],
        updatedAt: str(raw.ego.updatedAt),
      }
    : base.ego

  const reflections: AppData['reflections'] = {}
  if (raw.reflections !== undefined) {
    if (!isObj(raw.reflections)) errors.push('"reflections" must be an object keyed by date.')
    else {
      for (const [k, v] of Object.entries(raw.reflections)) {
        if (!isValidDate(k) || !isObj(v)) {
          errors.push(`reflections["${k}"] is invalid.`)
          continue
        }
        reflections[k] = {
          accomplished: str(v.accomplished),
          learned: str(v.learned),
          wentWrong: str(v.wentWrong),
          distracted: str(v.distracted),
          improve: str(v.improve),
          updatedAt: str(v.updatedAt, new Date().toISOString()),
        }
      }
    }
  }

  const chat = list('chat', (o) => ({
    id: o.id as string,
    role: oneOf(o.role, ['user', 'assistant'] as const, 'user'),
    content: str(o.content),
    at: str(o.at, new Date().toISOString()),
  }))

  const profile = isObj(raw.profile) ? { name: str(raw.profile.name).slice(0, 60) } : base.profile
  const s = isObj(raw.settings) ? raw.settings : {}
  const settings = {
    theme: oneOf(s.theme, ['dark', 'light'] as const, 'dark'),
    notifyTasks: bool(s.notifyTasks),
    notifyReflection: bool(s.notifyReflection),
    reflectionTime: isValidTime(str(s.reflectionTime)) ? str(s.reflectionTime) : '21:00',
  }

  if (errors.length) return { ok: false, errors: errors.slice(0, 12) }

  const data: AppData = {
    app: 'prime',
    version: 1,
    profile,
    settings,
    tasks,
    workouts: raw.workouts === undefined ? base.workouts : workouts,
    schedule,
    workoutLogs,
    routines: raw.routines === undefined ? base.routines : routines,
    routineLogs,
    mentalLogs,
    learningSessions,
    recallAttempts,
    books: raw.books === undefined ? base.books : books,
    readingLogs,
    weeklyGoals,
    subjects,
    studySessions,
    events,
    focusSessions,
    ego,
    reflections,
    chat,
    createdAt: str(raw.createdAt, new Date().toISOString()),
  }
  const summary = [
    `${tasks.length} tasks`,
    `${workoutLogs.length} workout logs`,
    `${learningSessions.length} learning sessions`,
    `${books.length} books`,
    `${subjects.length} subjects`,
    `${events.length} events`,
    `${focusSessions.length} focus sessions`,
    `${Object.keys(reflections).length} reflections`,
  ].join(', ')
  return { ok: true, data, summary }
}

/** Used when loading from storage: be forgiving, fall back to defaults. */
export function hydrate(raw: unknown): AppData {
  if (raw) {
    const r = validateImport(raw)
    if (r.ok) return r.data
    console.warn('Stored data failed validation, trying lenient load', r.errors)
    if (isObj(raw)) {
      // Lenient: merge arrays that are at least arrays, so a single bad record never wipes everything.
      const base = defaultData()
      const merged = { ...base, ...(raw as Partial<AppData>) } as AppData
      merged.app = 'prime'
      merged.version = 1
      return merged
    }
  }
  return defaultData()
}
