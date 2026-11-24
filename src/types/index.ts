export type Priority = 'low' | 'medium' | 'high'
export const PRIORITIES: Priority[] = ['low', 'medium', 'high']

export const TASK_CATEGORIES = [
  'Personal',
  'Work',
  'Fitness',
  'Learning',
  'Study',
  'Grooming',
  'Outing',
  'Other',
] as const
export type TaskCategory = (typeof TASK_CATEGORIES)[number]

export const MENTAL_CATEGORIES = [
  'Critical Thinking',
  'Memory',
  'Psychology',
  'Emotional Intelligence',
  'Decision Making',
  'Strategic Thinking',
  'Communication',
  'Observation',
  'Problem Solving',
  'Reading',
] as const
export type MentalCategory = (typeof MENTAL_CATEGORIES)[number]

export interface Task {
  id: string
  title: string
  description: string
  category: TaskCategory
  priority: Priority
  date: string // YYYY-MM-DD
  time: string // HH:MM or ''
  done: boolean
  doneAt: string | null // ISO
  createdAt: string
}

export interface Exercise {
  id: string
  name: string
  sets: string
  reps: string
  note: string
}

export interface Workout {
  id: string
  name: string
  durationMin: number
  exercises: Exercise[]
}

export type DayKind = 'workout' | 'mobility' | 'rest'
export interface DayPlan {
  kind: DayKind
  workoutId: string | null
  label: string
  note: string
}

export type ExerciseStatus = 'pending' | 'done' | 'skipped'
export interface WorkoutLog {
  id: string
  date: string
  workoutId: string | null
  name: string
  kind: 'workout' | 'activity'
  durationMin: number
  exercises: { exerciseId: string; name: string; detail: string; status: ExerciseStatus }[]
  note: string
  createdAt: string
}

export interface RoutineItem {
  id: string
  period: 'morning' | 'night'
  label: string
  /** Days this step applies (0=Mon … 6=Sun). Missing/empty = every day. */
  days?: number[]
}

export interface MentalLog {
  id: string
  date: string
  category: MentalCategory
  prompt: string
  response: string
  createdAt: string
}

export interface LearningSession {
  id: string
  date: string
  topic: string
  category: string
  minutes: number
  remembered: string
  takeaways: [string, string, string]
  application: string
  createdAt: string
}

export interface RecallAttempt {
  id: string
  date: string
  sessionId: string
  topic: string
  text: string
  rating: 1 | 2 | 3
}

export interface Book {
  id: string
  title: string
  author: string
  totalPages: number
  currentPage: number
  weeks: number
  startDate: string
  status: 'queued' | 'reading' | 'finished'
  notes: string
}

export interface ReadingLog {
  id: string
  date: string
  bookId: string
  pages: number
  note: string
}

export interface WeeklyGoal {
  id: string
  weekStart: string // Monday YYYY-MM-DD
  text: string
  done: boolean
}

export interface StudyTopic {
  id: string
  title: string
  done: boolean
  notes: string
}
export interface StudyGoal {
  id: string
  text: string
  deadline: string // '' or YYYY-MM-DD
  done: boolean
}
export interface Subject {
  id: string
  name: string
  notes: string
  topics: StudyTopic[]
  goals: StudyGoal[]
  createdAt: string
}
export interface StudySession {
  id: string
  subjectId: string
  topicId: string
  date: string
  minutes: number
  type: 'study' | 'revision'
  note: string
}

export type EventStatus = 'planned' | 'completed' | 'cancelled'
export interface CalEvent {
  id: string
  title: string
  type: 'event' | 'outing'
  date: string
  time: string
  location: string
  notes: string
  budget: number
  people: string
  status: EventStatus
}

export interface Reflection {
  accomplished: string
  learned: string
  wentWrong: string
  distracted: string
  improve: string
  updatedAt: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  at: string
}

export interface FocusSession {
  id: string
  date: string // local YYYY-MM-DD the session ended on
  label: string
  plannedMin: number
  minutes: number // minutes actually focused (an early stop logs what was done, never 0)
  completed: boolean
  startedAt: string // ISO
}

export interface EgoProfile {
  declaration: string
  rules: string[] // up to 3 personal rules
  updatedAt: string
}

export interface Settings {
  theme: 'dark' | 'light'
  notifyTasks: boolean
  notifyReflection: boolean
  reflectionTime: string // HH:MM
}

export interface AppData {
  app: 'prime'
  version: 1
  profile: { name: string }
  settings: Settings
  tasks: Task[]
  workouts: Workout[]
  schedule: DayPlan[] // index 0 = Monday ... 6 = Sunday
  workoutLogs: WorkoutLog[]
  routines: RoutineItem[]
  routineLogs: Record<string, string[]> // date -> completed routine item ids
  mentalLogs: MentalLog[]
  learningSessions: LearningSession[]
  recallAttempts: RecallAttempt[]
  books: Book[]
  readingLogs: ReadingLog[]
  weeklyGoals: WeeklyGoal[]
  subjects: Subject[]
  studySessions: StudySession[]
  events: CalEvent[]
  focusSessions: FocusSession[]
  ego: EgoProfile
  reflections: Record<string, Reflection>
  chat: ChatMessage[]
  createdAt: string
}
