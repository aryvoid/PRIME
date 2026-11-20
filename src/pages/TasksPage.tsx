import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { Bar, Button, Card, Confirm, Empty, PageHeader, Segmented, Select } from '../components/ui'
import { useStore } from '../lib/store'
import { todayStr } from '../lib/date'
import { pct } from '../lib/stats'
import { TaskForm } from '../features/tasks/TaskForm'
import { PRIORITY_RANK, TaskRow, useTaskActions } from '../features/tasks/TaskRow'
import type { Task } from '../types'

type Filter = 'today' | 'upcoming' | 'completed' | 'all'
type Sort = 'date' | 'priority'

export function TasksPage() {
  const { data } = useStore()
  const { remove } = useTaskActions()
  const [filter, setFilter] = useState<Filter>('today')
  const [sort, setSort] = useState<Sort>('date')
  const [editing, setEditing] = useState<Task | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<Task | null>(null)
  const today = todayStr()

  const cmpDate = (a: Task, b: Task) => (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99'))
  const cmp = (a: Task, b: Task) =>
    sort === 'priority' ? PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || cmpDate(a, b) : cmpDate(a, b)

  const { list, overdue } = useMemo(() => {
    const all = data.tasks
    const overdue = all.filter((t) => !t.done && t.date < today).sort(cmp)
    let list: Task[]
    if (filter === 'today') list = all.filter((t) => t.date === today)
    else if (filter === 'upcoming') list = all.filter((t) => !t.done && t.date > today)
    else if (filter === 'completed') list = all.filter((t) => t.done)
    else list = [...all]
    list = list.sort(cmp)
    return { list, overdue }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.tasks, filter, sort, today])

  const shown = filter === 'all' || filter === 'completed' ? list : list
  const doneInList = shown.filter((t) => t.done).length
  const total = data.tasks.length
  const totalDone = data.tasks.filter((t) => t.done).length
  const showOverdueBlock = filter === 'today' && overdue.length > 0

  function openNew() {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle={total ? `${totalDone} of ${total} completed overall (${pct(totalDone, total)}%)` : 'Nothing yet'}
        right={
          <Button variant="primary" onClick={openNew}>
            <Plus size={16} /> Add
          </Button>
        }
      />

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'completed', label: 'Completed' },
          { value: 'all', label: 'All' },
        ]}
      />

      <div className="mt-3 flex items-center gap-3">
        <div className="flex-1">
          <Bar value={pct(doneInList, shown.length)} />
          <div className="mt-1 text-[11px] text-muted">
            {shown.length ? `${doneInList}/${shown.length} in this view done (${pct(doneInList, shown.length)}%)` : 'No tasks in this view'}
          </div>
        </div>
        <Select aria-label="Sort tasks" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="!w-auto">
          <option value="date">Sort: date</option>
          <option value="priority">Sort: priority</option>
        </Select>
      </div>

      {showOverdueBlock && (
        <Card className="mt-4 border-danger/40">
          <div className="mb-1 text-xs font-medium text-danger">Overdue ({overdue.length})</div>
          {overdue.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              showDate
              onEdit={(x) => {
                setEditing(x)
                setFormOpen(true)
              }}
              onDelete={setDeleting}
            />
          ))}
        </Card>
      )}

      <Card className="mt-4">
        {shown.length === 0 ? (
          <Empty
            title={
              filter === 'today'
                ? 'No tasks for today'
                : filter === 'upcoming'
                  ? 'Nothing upcoming'
                  : filter === 'completed'
                    ? 'No completed tasks yet'
                    : 'No tasks yet'
            }
            hint="Add a task to plan your day. Small and specific works best."
            action={
              <Button variant="primary" size="sm" onClick={openNew}>
                <Plus size={14} /> New task
              </Button>
            }
          />
        ) : (
          shown.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              showDate={filter !== 'today'}
              onEdit={(x) => {
                setEditing(x)
                setFormOpen(true)
              }}
              onDelete={setDeleting}
            />
          ))
        )}
      </Card>

      <TaskForm open={formOpen} onClose={() => setFormOpen(false)} task={editing} />
      <Confirm
        open={!!deleting}
        title="Delete task?"
        message={deleting ? `“${deleting.title}” will be removed permanently.` : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove(deleting.id)
          setDeleting(null)
        }}
      />
    </div>
  )
}
