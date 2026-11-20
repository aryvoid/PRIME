import { Pencil, Trash2 } from 'lucide-react'
import { Checkbox, Chip, IconButton, cx } from '../../components/ui'
import { useStore } from '../../lib/store'
import { formatTime, relativeDay, todayStr } from '../../lib/date'
import type { Task } from '../../types'

export function useTaskActions() {
  const { update } = useStore()
  return {
    toggle: (id: string, done: boolean) =>
      update((d) => ({
        ...d,
        tasks: d.tasks.map((t) =>
          t.id === id ? { ...t, done, doneAt: done ? new Date().toISOString() : null } : t,
        ),
      })),
    remove: (id: string) => update((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),
  }
}

export const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const

export function TaskRow({
  task,
  onEdit,
  onDelete,
  showDate = false,
}: {
  task: Task
  onEdit?: (t: Task) => void
  onDelete?: (t: Task) => void
  showDate?: boolean
}) {
  const { toggle } = useTaskActions()
  const overdue = !task.done && task.date < todayStr()
  return (
    <div className="flex items-start gap-1 border-b border-line py-1 last:border-b-0">
      <Checkbox
        checked={task.done}
        onChange={(v) => toggle(task.id, v)}
        label={`${task.done ? 'Mark not done' : 'Mark done'}: ${task.title}`}
      />
      <div className="min-w-0 flex-1 py-2.5">
        <div className={cx('text-sm', task.done && 'text-muted line-through')}>{task.title}</div>
        {task.description && <div className="mt-0.5 line-clamp-2 text-xs text-muted">{task.description}</div>}
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {overdue && <Chip tone="danger">Overdue</Chip>}
          {showDate && <Chip>{relativeDay(task.date)}</Chip>}
          {task.time && <Chip>{formatTime(task.time)}</Chip>}
          <Chip>{task.category}</Chip>
          {task.priority === 'high' && <Chip tone="warn">High</Chip>}
          {task.priority === 'low' && <Chip>Low</Chip>}
        </div>
      </div>
      {onEdit && (
        <IconButton label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
          <Pencil size={16} />
        </IconButton>
      )}
      {onDelete && (
        <IconButton label={`Delete ${task.title}`} onClick={() => onDelete(task)}>
          <Trash2 size={16} />
        </IconButton>
      )}
    </div>
  )
}
