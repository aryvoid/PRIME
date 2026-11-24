import type { AppData, Book, DayPlan, MentalCategory, RoutineItem, Workout } from '../types'
import { uid } from './id'
import { addDays, todayStr } from './date'

export function defaultWorkouts(): Workout[] {
  const ex = (name: string, sets: string, reps: string, note = '') => ({
    id: uid(),
    name,
    sets,
    reps,
    note,
  })
  return [
    {
      id: 'workout-a',
      name: 'Workout A',
      durationMin: 25,
      exercises: [
        ex('Chair Squats', '2', '8', 'Sit back to the chair, stand tall. Slow and controlled.'),
        ex('Wall Push-ups', '2', '8', 'Hands at shoulder height, body in one line.'),
        ex('Glute Bridges', '2', '10', 'Squeeze at the top, do not over-arch the lower back.'),
        ex('Bird Dogs', '2', '6 per side', 'Keep hips level; move slowly.'),
        ex('Calf Raises', '2', '12', 'Hold a wall for balance if needed.'),
      ],
    },
    {
      id: 'workout-b',
      name: 'Workout B',
      durationMin: 25,
      exercises: [
        ex('Wall Slides', '2', '8', 'Keep back and forearms in contact with the wall.'),
        ex('Prone Y-T-W Raises', '2', '5 each', 'Light and slow; no weights needed.'),
        ex('Wall Push-ups', '2', '8', 'Hands at shoulder height, body in one line.'),
        ex('Dead Bugs', '2', '6 per side', 'Lower back stays gently against the floor.'),
        ex('Bird Dogs', '2', '6 per side', 'Keep hips level; move slowly.'),
      ],
    },
  ]
}

export function defaultSchedule(): DayPlan[] {
  return [
    { kind: 'workout', workoutId: 'workout-a', label: 'Workout A', note: '' },
    { kind: 'mobility', workoutId: null, label: 'Gentle mobility or walking', note: '' },
    { kind: 'workout', workoutId: 'workout-b', label: 'Workout B', note: '' },
    { kind: 'rest', workoutId: null, label: 'Rest', note: '' },
    { kind: 'workout', workoutId: 'workout-a', label: 'Workout A', note: '' },
    { kind: 'rest', workoutId: null, label: 'Rest or an enjoyable activity', note: '' },
    {
      kind: 'mobility',
      workoutId: null,
      label: 'Walking, gentle mobility and weekly review',
      note: '',
    },
  ]
}

/** Gentle day-wise grooming & daily-habit steps. days: 0=Mon … 6=Sun; omitted = every day. */
export const SUGGESTED_ROUTINES: Omit<RoutineItem, 'id'>[] = [
  { period: 'morning', label: 'Gentle cleanser' },
  { period: 'morning', label: 'Light moisturizer' },
  { period: 'morning', label: 'Broad-spectrum SPF 30–50 sunscreen' },
  { period: 'morning', label: 'Brush teeth' },
  { period: 'morning', label: 'Glass of water + 10–15 min daylight / short walk' },
  { period: 'morning', label: '2-min posture check (wall stand: head, shoulders, hips)' },
  { period: 'morning', label: 'Shampoo & condition hair', days: [0, 3, 5] },
  { period: 'morning', label: 'Trim nails, tidy eyebrows / beard line', days: [6] },
  { period: 'night', label: 'Gentle cleanser' },
  { period: 'night', label: 'Moisturizer' },
  { period: 'night', label: 'Brush & floss' },
  { period: 'night', label: 'Screens dimmed 30 min before bed' },
  { period: 'night', label: 'Lights out at a consistent time (aim 7–9 h sleep)' },
  { period: 'night', label: 'Fresh pillowcase & towel', days: [2] },
  { period: 'night', label: 'Gentle exfoliation (max 1×/week — skip if skin is irritated)', days: [6] },
]

export function defaultRoutines(): RoutineItem[] {
  return SUGGESTED_ROUTINES.map((r) => ({ ...r, id: uid() }))
}

export function defaultBooks(): Book[] {
  const roadmap: [string, string, number][] = [
    ['Atomic Habits', 'James Clear', 3],
    ['The Scout Mindset', 'Julia Galef', 3],
    ['Emotional Intelligence', 'Daniel Goleman', 3],
    ['Thinking, Fast and Slow', 'Daniel Kahneman', 4],
    ['How to Win Friends and Influence People', 'Dale Carnegie', 3],
  ]
  let start = todayStr()
  return roadmap.map(([title, author, weeks], i) => {
    const b: Book = {
      id: uid(),
      title,
      author,
      totalPages: 0,
      currentPage: 0,
      weeks,
      startDate: start,
      status: i === 0 ? 'reading' : 'queued',
      notes: '',
    }
    start = addDays(start, weeks * 7)
    return b
  })
}

export function defaultData(): AppData {
  return {
    app: 'prime',
    version: 1,
    profile: { name: '' },
    settings: { theme: 'dark', notifyTasks: false, notifyReflection: false, reflectionTime: '21:00' },
    tasks: [],
    workouts: defaultWorkouts(),
    schedule: defaultSchedule(),
    workoutLogs: [],
    routines: defaultRoutines(),
    routineLogs: {},
    mentalLogs: [],
    learningSessions: [],
    recallAttempts: [],
    books: defaultBooks(),
    readingLogs: [],
    weeklyGoals: [],
    subjects: [],
    studySessions: [],
    events: [],
    focusSessions: [],
    ego: { declaration: '', rules: [], updatedAt: '' },
    reflections: {},
    chat: [],
    createdAt: new Date().toISOString(),
  }
}

/** Starter prompts for the daily mental exercise. Rotated by day. */
export const MENTAL_EXERCISES: Record<MentalCategory, string[]> = {
  'Critical Thinking': [
    'Pick a belief you hold strongly. Write the best argument against it, as its smartest defender would.',
    'Think of a recent claim you read or heard. What evidence would change your mind about it?',
    'Find one assumption behind a plan you have this week. What if it were false?',
  ],
  Memory: [
    'Write down 7 things you did yesterday, in order, without looking at any device.',
    'Learn a list of 5 items by linking each to a vivid image placed along a familiar route (memory palace).',
    'Recall the main points of the last thing you read or watched, then check what you missed.',
  ],
  Psychology: [
    'Pick a bias (e.g. confirmation bias, sunk cost). Write one example from your own recent decisions.',
    'Notice one habit loop today (cue, routine, reward). Write what the cue and reward were.',
    'Describe a time you explained someone’s behaviour by their character instead of their situation.',
  ],
  'Emotional Intelligence': [
    'Name how you feel right now with a precise word (not just “good” or “bad”). What triggered it?',
    'Think of a recent disagreement. Write the other person’s point of view in the way they would say it.',
    'Notice one emotion today before reacting. What did it tell you about what you care about?',
  ],
  'Decision Making': [
    'Take a small pending decision. List options, what you would gain/lose, and what you would regret least.',
    'Write a decision you made recently and the information you had at the time (judge process, not outcome).',
    'For one choice today, set a rule in advance: “If X happens, I will do Y.”',
  ],
  'Strategic Thinking': [
    'Pick a goal. Work backwards: what must be true one month before, one week before, tomorrow?',
    'Identify one bottleneck in your week. What single change would relieve it the most?',
    'Write two ways your current plan could fail, and one early signal for each.',
  ],
  Communication: [
    'Explain something you learned recently in three sentences, as if to a friend who is new to it.',
    'In your next conversation, ask one open question and listen without interrupting. Note what you learned.',
    'Rewrite a message you sent recently so it is clearer and kinder in half the words.',
  ],
  Observation: [
    'Spend 2 minutes looking at one place around you. Write 10 details you had not noticed before.',
    'Observe someone’s body language in a neutral setting (no judging). Write what you saw, not what you assumed.',
    'Close your eyes and describe your room from memory; then check what you got wrong.',
  ],
  'Problem Solving': [
    'Take a small problem you face. Restate it three different ways, then list three possible approaches.',
    'Pick something that annoys you daily. Describe its root cause, not just the symptom.',
    'Solve a puzzle or logic problem of your choice and write the method you used.',
  ],
  Reading: [
    'Read for 10 minutes, then close the book and write a 3-sentence summary from memory.',
    'Pick one idea from your current book and write how you could apply it this week.',
    'Write one question your current book raised for you and what you think the answer is.',
  ],
}
