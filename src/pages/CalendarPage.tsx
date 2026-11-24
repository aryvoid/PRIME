import { useState } from 'react'
import { ChevronLeft, ChevronRight, MapPin, Pencil, Plus, Trash2, Users, Wallet } from 'lucide-react'
import { Button, Card, Chip, Confirm, Empty, IconButton, PageHeader, Segmented, SectionTitle, cx } from '../components/ui'
import { useStore } from '../lib/store'
import { DAY_SHORT, addDays, formatLong, formatShort, formatTime, monthLabel, parseDate, toStr, todayStr, weekStart } from '../lib/date'
import { EventForm } from '../features/calendar/EventForm'
import { TaskRow } from '../features/tasks/TaskRow'
import type { CalEvent, EventStatus } from '../types'

type View = 'month' | 'week' | 'day'

export function CalendarPage() {
  const { data, update } = useStore()
  const today = todayStr()
  const [view, setView] = useState<View>('month')
  const [sel, setSel] = useState(today)
  const [form, setForm] = useState<{ event: CalEvent | null; type: CalEvent['type'] } | null>(null)
  const [deleting, setDeleting] = useState<CalEvent | null>(null)

  const eventsOn = (d: string) =>
    data.events.filter((e) => e.date === d).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))
  const tasksOn = (d: string) => data.tasks.filter((t) => t.date === d)

  function shift(dir: -1 | 1) {
    const d = parseDate(sel)
    if (view === 'month') {
      const n = new Date(d.getFullYear(), d.getMonth() + dir, 1)
      setSel(toStr(n))
    } else setSel(addDays(sel, dir * (view === 'week' ? 7 : 1)))
  }

  const title =
    view === 'month'
      ? monthLabel(sel)
      : view === 'week'
        ? `${formatShort(weekStart(sel))} – ${formatShort(addDays(weekStart(sel), 6))}`
        : formatLong(sel)

  const setStatus = (id: string, status: EventStatus) =>
    update((d) => ({ ...d, events: d.events.map((e) => (e.id === id ? { ...e, status } : e)) }))

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Events, outings and your day at a glance"
        right={
          <div className="flex gap-2">
            <Button onClick={() => setForm({ event: null, type: 'outing' })}>Outing</Button>
            <Button variant="primary" onClick={() => setForm({ event: null, type: 'event' })}>
              <Plus size={16} /> Event
            </Button>
          </div>
        }
      />
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: 'month', label: 'Month' },
          { value: 'week', label: 'Week' },
          { value: 'day', label: 'Day' },
        ]}
      />

      <div className="mt-3 flex items-center justify-between">
        <IconButton label="Previous" onClick={() => shift(-1)}>
          <ChevronLeft size={18} />
        </IconButton>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          {sel !== today && (
            <button className="text-xs text-accent" onClick={() => setSel(today)}>
              Today
            </button>
          )}
        </div>
        <IconButton label="Next" onClick={() => shift(1)}>
          <ChevronRight size={18} />
        </IconButton>
      </div>

      {view === 'month' && <MonthGrid sel={sel} today={today} onSelect={setSel} eventsOn={eventsOn} tasksOn={tasksOn} />}

      {view === 'week' && (
        <div className="mt-3 grid grid-cols-7 gap-1">
          {Array.from({ length: 7 }, (_, i) => addDays(weekStart(sel), i)).map((d) => {
            const n = eventsOn(d).length + tasksOn(d).length
            return (
              <button
                key={d}
                onClick={() => setSel(d)}
                aria-pressed={d === sel}
                className={cx(
                  'flex min-h-16 flex-col items-center justify-center rounded-[3px] border text-xs',
                  d === sel ? 'border-accent bg-accent-soft text-accent' : 'border-line',
                  d === today && d !== sel && 'text-accent',
                )}
              >
                <span className="text-muted">{DAY_SHORT[(parseDate(d).getDay() + 6) % 7]}</span>
                <span className="text-base font-medium">{parseDate(d).getDate()}</span>
                <span className="text-[10px] text-muted">{n ? `${n} item${n > 1 ? 's' : ''}` : ''}</span>
              </button>
            )
          })}
        </div>
      )}

      {view === 'week' && (
        <div className="mt-4 space-y-4">
          {Array.from({ length: 7 }, (_, i) => addDays(weekStart(sel), i))
            .filter((d) => eventsOn(d).length + tasksOn(d).length > 0)
            .map((d) => (
              <div key={d}>
                <SectionTitle>{d === today ? `Today · ${formatShort(d)}` : formatLong(d)}</SectionTitle>
                <Agenda
                  events={eventsOn(d)}
                  tasks={tasksOn(d)}
                  onEdit={(e) => setForm({ event: e, type: e.type })}
                  onDelete={setDeleting}
                  onStatus={setStatus}
                />
              </div>
            ))}
          {Array.from({ length: 7 }, (_, i) => addDays(weekStart(sel), i)).every((d) => eventsOn(d).length + tasksOn(d).length === 0) && (
            <Empty title="Nothing this week" hint="Add an event or outing to plan ahead." />
          )}
        </div>
      )}

      {view !== 'week' && (
        <div className="mt-4">
          <SectionTitle
            right={
              <button className="text-xs text-accent" onClick={() => setForm({ event: null, type: 'event' })}>
                + Add on {formatShort(sel)}
              </button>
            }
          >
            {sel === today ? 'Today’s agenda' : `Agenda · ${formatLong(sel)}`}
          </SectionTitle>
          <Agenda
            events={eventsOn(sel)}
            tasks={tasksOn(sel)}
            onEdit={(e) => setForm({ event: e, type: e.type })}
            onDelete={setDeleting}
            onStatus={setStatus}
            emptyAction={
              <Button size="sm" variant="primary" onClick={() => setForm({ event: null, type: 'event' })}>
                <Plus size={14} /> Add event
              </Button>
            }
          />
        </div>
      )}

      <EventForm
        open={!!form}
        onClose={() => setForm(null)}
        event={form?.event ?? null}
        defaultDate={sel}
        defaultType={form?.type}
      />
      <Confirm
        open={!!deleting}
        title="Delete event?"
        message={deleting ? `“${deleting.title}” will be removed permanently.` : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const e = deleting
          if (e) update((d) => ({ ...d, events: d.events.filter((x) => x.id !== e.id) }))
          setDeleting(null)
        }}
      />
    </div>
  )
}

function MonthGrid({
  sel,
  today,
  onSelect,
  eventsOn,
  tasksOn,
}: {
  sel: string
  today: string
  onSelect: (d: string) => void
  eventsOn: (d: string) => CalEvent[]
  tasksOn: (d: string) => unknown[]
}) {
  const first = parseDate(sel)
  first.setDate(1)
  const start = weekStart(toStr(first))
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const month = parseDate(sel).getMonth()
  return (
    <div className="mt-3">
      <div className="mb-1 grid grid-cols-7 text-center text-[11px] text-muted">
        {DAY_SHORT.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const ev = eventsOn(d)
          const hasEv = ev.some((e) => e.status !== 'cancelled')
          const hasTask = tasksOn(d).length > 0
          const inMonth = parseDate(d).getMonth() === month
          return (
            <button
              key={d}
              onClick={() => onSelect(d)}
              aria-label={`${formatLong(d)}${hasEv ? ', has events' : ''}${hasTask ? ', has tasks' : ''}`}
              aria-pressed={d === sel}
              className={cx(
                'flex min-h-12 flex-col items-center justify-center rounded-[3px] border text-sm',
                d === sel ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-surface2',
                !inMonth && 'text-muted/50',
                d === today && 'font-semibold text-accent',
              )}
            >
              {parseDate(d).getDate()}
              <span className="mt-0.5 flex h-1.5 gap-0.5">
                {hasEv && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
                {hasTask && <span className="h-1.5 w-1.5 rounded-full bg-muted" />}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> event
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-muted" /> task
        </span>
      </div>
    </div>
  )
}

function Agenda({
  events,
  tasks,
  onEdit,
  onDelete,
  onStatus,
  emptyAction,
}: {
  events: CalEvent[]
  tasks: import('../types').Task[]
  onEdit: (e: CalEvent) => void
  onDelete: (e: CalEvent) => void
  onStatus: (id: string, s: EventStatus) => void
  emptyAction?: React.ReactNode
}) {
  if (events.length === 0 && tasks.length === 0) return <Empty title="Nothing scheduled" hint="A free day is fine too." action={emptyAction} />
  return (
    <div className="space-y-2">
      {events.map((e) => (
        <Card key={e.id}>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className={cx('text-sm font-medium', e.status === 'cancelled' && 'text-muted line-through')}>{e.title}</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Chip tone={e.type === 'outing' ? 'accent' : 'default'}>{e.type}</Chip>
                {e.time && <Chip>{formatTime(e.time)}</Chip>}
                {e.status !== 'planned' && <Chip tone={e.status === 'completed' ? 'accent' : 'danger'}>{e.status}</Chip>}
              </div>
              <div className="mt-2 space-y-0.5 text-xs text-muted">
                {e.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin size={12} /> {e.location}
                  </div>
                )}
                {e.people && (
                  <div className="flex items-center gap-1.5">
                    <Users size={12} /> {e.people}
                  </div>
                )}
                {e.budget > 0 && (
                  <div className="flex items-center gap-1.5">
                    <Wallet size={12} /> Est. budget {e.budget.toLocaleString()}
                  </div>
                )}
                {e.notes && <div className="whitespace-pre-wrap pt-1">{e.notes}</div>}
              </div>
            </div>
            <IconButton label={`Edit ${e.title}`} onClick={() => onEdit(e)}>
              <Pencil size={15} />
            </IconButton>
            <IconButton label={`Delete ${e.title}`} onClick={() => onDelete(e)}>
              <Trash2 size={15} />
            </IconButton>
          </div>
          <div className="mt-2 flex gap-2">
            {e.status === 'planned' ? (
              <>
                <Button size="sm" onClick={() => onStatus(e.id, 'completed')}>
                  Mark completed
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onStatus(e.id, 'cancelled')}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => onStatus(e.id, 'planned')}>
                Reopen
              </Button>
            )}
          </div>
        </Card>
      ))}
      {tasks.length > 0 && (
        <Card>
          <div className="mb-1 text-[11px] uppercase tracking-[0.14em] text-muted">Tasks</div>
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </Card>
      )}
    </div>
  )
}
