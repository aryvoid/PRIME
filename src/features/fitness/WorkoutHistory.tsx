import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Card, Chip, Confirm, Empty, IconButton } from '../../components/ui'
import { useStore } from '../../lib/store'
import { formatWithYear } from '../../lib/date'
import type { WorkoutLog } from '../../types'

export function WorkoutHistory() {
  const { data, update } = useStore()
  const [del, setDel] = useState<WorkoutLog | null>(null)
  const logs = [...data.workoutLogs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  if (!logs.length) return <Empty title="No sessions logged yet" hint="Log a workout or a gentle activity from the Today tab." />

  return (
    <div className="space-y-3">
      {logs.map((l) => {
        const done = l.exercises.filter((e) => e.status === 'done').length
        const skipped = l.exercises.filter((e) => e.status === 'skipped').length
        return (
          <Card key={l.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-medium">{l.name}</div>
                <div className="text-xs text-muted">
                  {formatWithYear(l.date)}
                  {l.durationMin ? ` · ${l.durationMin} min` : ''}
                </div>
              </div>
              <div className="flex items-center gap-1">
                {l.kind === 'workout' ? (
                  <Chip tone={done ? 'accent' : 'default'}>
                    {done} done{skipped ? ` · ${skipped} skipped` : ''}
                  </Chip>
                ) : (
                  <Chip>Activity</Chip>
                )}
                <IconButton label={`Delete log ${l.name} ${l.date}`} onClick={() => setDel(l)}>
                  <Trash2 size={16} />
                </IconButton>
              </div>
            </div>
            {l.exercises.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-xs text-muted">
                {l.exercises.map((e) => (
                  <li key={e.exerciseId}>
                    {e.status === 'done' ? '✓' : e.status === 'skipped' ? '–' : '·'} {e.name} ({e.detail})
                    {e.status === 'skipped' ? ' — skipped' : ''}
                  </li>
                ))}
              </ul>
            )}
            {l.note && <p className="mt-2 text-xs">“{l.note}”</p>}
          </Card>
        )
      })}
      <Confirm
        open={!!del}
        title="Delete this log?"
        message="This removes the session from your history."
        onCancel={() => setDel(null)}
        onConfirm={() => {
          if (del) update((d) => ({ ...d, workoutLogs: d.workoutLogs.filter((x) => x.id !== del.id) }))
          setDel(null)
        }}
      />
    </div>
  )
}
