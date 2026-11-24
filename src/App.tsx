import { useEffect, useState } from 'react'
import {
  BookOpen,
  Bot,
  Brain,
  CalendarDays,
  CheckSquare,
  Dumbbell,
  GraduationCap,
  Home,
  LineChart,
  MoreHorizontal,
  NotebookPen,
  Settings as SettingsIcon,
  Skull,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useRoute, navigate, type Route } from './hooks/useRoute'
import { useOnline } from './lib/pwa'
import { cx } from './components/ui'
import { Intro } from './components/Intro'
import { FocusScreen } from './components/FocusScreen'
import { EgoPage } from './pages/EgoPage'
import { useStore } from './lib/store'
import { HomePage } from './pages/HomePage'
import { TasksPage } from './pages/TasksPage'
import { NagiPage } from './pages/NagiPage'
import { KiyotakaPage } from './pages/KiyotakaPage'
import { StudyPage } from './pages/StudyPage'
import { CalendarPage } from './pages/CalendarPage'
import { ProgressPage } from './pages/ProgressPage'
import { ReflectPage } from './pages/ReflectPage'
import { BytePage } from './pages/BytePage'
import { SettingsPage } from './pages/SettingsPage'
import { useReminders } from './hooks/useReminders'

const NAV: { route: Route; label: string; icon: LucideIcon }[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'tasks', label: 'Tasks', icon: CheckSquare },
  { route: 'nagi', label: 'Nagi', icon: Dumbbell },
  { route: 'kiyotaka', label: 'Kiyotaka', icon: Brain },
  { route: 'ego', label: 'Ego', icon: Skull },
  { route: 'study', label: 'Study Room', icon: GraduationCap },
  { route: 'calendar', label: 'Calendar', icon: CalendarDays },
  { route: 'progress', label: 'Progress', icon: LineChart },
  { route: 'reflect', label: 'Reflection', icon: NotebookPen },
  { route: 'byte', label: 'Byte', icon: Bot },
  { route: 'settings', label: 'Settings', icon: SettingsIcon },
]
const PRIMARY: Route[] = ['home', 'tasks', 'ego', 'nagi', 'kiyotaka']

export function App() {
  const route = useRoute()
  const online = useOnline()
  const [more, setMore] = useState(false)
  useReminders()
  const { data } = useStore()
  const egoLine = data.ego.declaration
  useEffect(() => {
    try {
      localStorage.setItem('prime-ego-line', egoLine)
    } catch {
      /* ignore */
    }
  }, [egoLine])

  const page = {
    home: <HomePage />,
    tasks: <TasksPage />,
    nagi: <NagiPage />,
    kiyotaka: <KiyotakaPage />,
    ego: <EgoPage />,
    study: <StudyPage />,
    calendar: <CalendarPage />,
    progress: <ProgressPage />,
    reflect: <ReflectPage />,
    byte: <BytePage />,
    settings: <SettingsPage />,
  }[route]

  const moreActive = !PRIMARY.includes(route)

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_1fr]">
      <Intro />
      <FocusScreen />
      <div aria-hidden className="ambient-art" />
      <div aria-hidden className="hud-corners">
        <i /><i /><i /><i />
      </div>
      <div key={route} aria-hidden className="route-slash" />
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-3 py-5 md:flex">
        <div className="mb-7 px-3">
          <div className="display text-[34px]">
            PRIME<span className="text-accent">.</span>
          </div>
          <div className="mt-1 text-xs tracking-[0.28em] text-muted">NAGI × KIYOTAKA</div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5">
          {NAV.map(({ route: r, label, icon: Icon }) => (
            <button
              key={r}
              onClick={() => navigate(r)}
              aria-current={route === r ? 'page' : undefined}
              className={cx(
                'press flex min-h-10 items-center gap-3 rounded-[2px] px-3 text-sm',
                route === r ? 'nav-on font-semibold text-fg' : 'text-muted hover:bg-surface2 hover:text-fg',
              )}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        {!online && (
          <div className="flex items-center justify-center gap-2 border-b border-line bg-surface px-4 py-1.5 text-xs text-muted safe-top">
            <WifiOff size={13} /> Offline — everything except Byte’s live AI still works.
          </div>
        )}
        <main key={route} className="page-in mx-auto w-full max-w-3xl px-4 pb-28 pt-5 safe-top md:px-8 md:pb-12 md:pt-8">{page}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Primary"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-6">
          {NAV.filter((n) => PRIMARY.includes(n.route)).map(({ route: r, label, icon: Icon }) => (
            <button
              key={r}
              onClick={() => navigate(r)}
              aria-current={route === r ? 'page' : undefined}
              className={cx(
                'press relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]',
                route === r ? 'text-fg' : 'text-muted',
              )}
            >
              {route === r && <span aria-hidden className="absolute top-0 h-[3px] w-9 -skew-x-[28deg] bg-accent shadow-[0_0_12px_var(--accent)]" />}
              <Icon size={20} className={route === r ? 'text-accent' : undefined} />
              {label}
            </button>
          ))}
          <button
            onClick={() => setMore(true)}
            className={cx(
              'press relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]',
              moreActive ? 'text-accent' : 'text-muted',
            )}
          >
            <MoreHorizontal size={20} />
            More
          </button>
        </div>
      </nav>

      {more && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="anim-fade absolute inset-0 bg-black/60" onClick={() => setMore(false)} aria-hidden />
          <div className="anim-sheet safe-bottom absolute inset-x-0 bottom-0 rounded-t-md border border-line border-t-accent bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium">More</span>
              <button aria-label="Close menu" onClick={() => setMore(false)} className="p-2 text-muted">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NAV.filter((n) => !PRIMARY.includes(n.route)).map(({ route: r, label, icon: Icon }) => (
                <button
                  key={r}
                  onClick={() => {
                    setMore(false)
                    navigate(r)
                  }}
                  className={cx(
                    'press flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-[3px] border border-line text-xs',
                    route === r ? 'border-accent/60 bg-accent-soft text-accent' : 'text-fg',
                  )}
                >
                  <Icon size={20} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export { BookOpen }
