import { useState } from 'react'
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
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useRoute, navigate, type Route } from './hooks/useRoute'
import { useOnline } from './lib/pwa'
import { cx } from './components/ui'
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
  { route: 'study', label: 'Study Room', icon: GraduationCap },
  { route: 'calendar', label: 'Calendar', icon: CalendarDays },
  { route: 'progress', label: 'Progress', icon: LineChart },
  { route: 'reflect', label: 'Reflection', icon: NotebookPen },
  { route: 'byte', label: 'Byte', icon: Bot },
  { route: 'settings', label: 'Settings', icon: SettingsIcon },
]
const PRIMARY: Route[] = ['home', 'tasks', 'nagi', 'kiyotaka']

export function App() {
  const route = useRoute()
  const online = useOnline()
  const [more, setMore] = useState(false)
  useReminders()

  const page = {
    home: <HomePage />,
    tasks: <TasksPage />,
    nagi: <NagiPage />,
    kiyotaka: <KiyotakaPage />,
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
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-3 py-5 md:flex">
        <div className="mb-6 px-3">
          <div className="text-lg font-semibold tracking-tight">
            PRIME<span className="text-accent">.</span>
          </div>
          <div className="text-[11px] uppercase tracking-[0.16em] text-muted">Nagi × Kiyotaka</div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5">
          {NAV.map(({ route: r, label, icon: Icon }) => (
            <button
              key={r}
              onClick={() => navigate(r)}
              aria-current={route === r ? 'page' : undefined}
              className={cx(
                'flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors',
                route === r ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface2 hover:text-fg',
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
        <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-5 safe-top md:px-8 md:pb-12 md:pt-8">{page}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Primary"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.filter((n) => PRIMARY.includes(n.route)).map(({ route: r, label, icon: Icon }) => (
            <button
              key={r}
              onClick={() => navigate(r)}
              aria-current={route === r ? 'page' : undefined}
              className={cx(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]',
                route === r ? 'text-accent' : 'text-muted',
              )}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
          <button
            onClick={() => setMore(true)}
            className={cx(
              'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]',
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
          <div className="anim-sheet safe-bottom absolute inset-x-0 bottom-0 rounded-t-3xl border border-line bg-surface p-4">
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
                    'flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border border-line text-xs',
                    route === r ? 'border-accent/50 text-accent' : 'text-fg',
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
