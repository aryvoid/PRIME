import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button, Card, Checkbox, Empty, IconButton, Input, SectionTitle, cx } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { formatShort, addDays, todayStr, weekStart } from '../../lib/date'

export function WeeklyGoals() {
  const { data, update } = useStore()
  const ws = weekStart(todayStr())
  const goals = data.weeklyGoals.filter((g) => g.weekStart === ws)
  const [text, setText] = useState('')
  const [err, setErr] = useState('')

  function add() {
    const t = text.trim()
    if (!t) return setErr('Write the goal first.')
    if (t.length > 140) return setErr('Max 140 characters.')
    update((d) => ({ ...d, weeklyGoals: [...d.weeklyGoals, { id: uid(), weekStart: ws, text: t, done: false }] }))
    setText('')
    setErr('')
  }

  return (
    <div>
      <SectionTitle>
        Weekly learning goals · {formatShort(ws)}–{formatShort(addDays(ws, 6))}
      </SectionTitle>
      <Card>
        {goals.length === 0 ? (
          <Empty title="No goals for this week" hint="Example: finish 2 chapters, or practise recall 3 times." />
        ) : (
          goals.map((g) => (
            <div key={g.id} className="flex items-center gap-1 border-b border-line py-0.5 last:border-b-0">
              <Checkbox
                checked={g.done}
                label={`Goal: ${g.text}`}
                onChange={(v) =>
                  update((d) => ({ ...d, weeklyGoals: d.weeklyGoals.map((x) => (x.id === g.id ? { ...x, done: v } : x)) }))
                }
              />
              <span className={cx('flex-1 text-sm', g.done && 'text-muted line-through')}>{g.text}</span>
              <IconButton
                label={`Delete goal ${g.text}`}
                onClick={() => update((d) => ({ ...d, weeklyGoals: d.weeklyGoals.filter((x) => x.id !== g.id) }))}
              >
                <Trash2 size={16} />
              </IconButton>
            </div>
          ))
        )}
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a weekly goal" aria-label="New weekly goal" />
          <Button type="submit" variant="primary" aria-label="Add goal">
            <Plus size={16} />
          </Button>
        </form>
        {err && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {err}
          </p>
        )}
      </Card>
    </div>
  )
}
