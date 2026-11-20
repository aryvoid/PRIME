import { useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { Card, Confirm, Empty, IconButton, Input, PageHeader, SectionTitle, cx } from '../components/ui'
import { useStore } from '../lib/store'
import { formatLong, isValidDate, todayStr } from '../lib/date'
import { ReflectionForm, REFLECTION_QUESTIONS } from '../features/reflection/ReflectionForm'

export function ReflectPage() {
  const { data, update } = useStore()
  const today = todayStr()
  const [date, setDate] = useState(today)
  const [open, setOpen] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const dates = Object.keys(data.reflections).sort().reverse()

  return (
    <div>
      <PageHeader title="Reflection" subtitle="Five honest questions. No grading — just notice." />
      <Card>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="text-sm font-medium">{date === today ? 'Today' : formatLong(date)}</div>
          <Input
            type="date"
            aria-label="Reflection date"
            className="!w-auto"
            value={date}
            max={today}
            onChange={(e) => isValidDate(e.target.value) && setDate(e.target.value)}
          />
        </div>
        <ReflectionForm date={date} />
      </Card>

      <div className="mt-6">
        <SectionTitle>Previous reflections ({dates.length})</SectionTitle>
        {dates.length === 0 ? (
          <Empty title="No reflections yet" hint="Your saved reflections will appear here, newest first." />
        ) : (
          <div className="space-y-2">
            {dates.map((d) => {
              const r = data.reflections[d]
              const isOpen = open === d
              const first = REFLECTION_QUESTIONS.map((q) => r[q.key]).find(Boolean) ?? ''
              return (
                <Card key={d} className="!p-0">
                  <div className="flex items-center">
                    <button
                      className="flex min-h-14 flex-1 items-center gap-2 px-4 text-left"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : d)}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-sm">{formatLong(d)}</div>
                        {!isOpen && <div className="truncate text-xs text-muted">{first}</div>}
                      </div>
                      <ChevronDown size={16} className={cx('text-muted transition-transform', isOpen && 'rotate-180')} />
                    </button>
                    <IconButton label={`Delete reflection ${d}`} onClick={() => setDeleting(d)}>
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                  {isOpen && (
                    <div className="space-y-3 border-t border-line px-4 py-3">
                      {REFLECTION_QUESTIONS.map(({ key, q }) => (
                        <div key={key}>
                          <div className="text-xs text-muted">{q}</div>
                          <div className="whitespace-pre-wrap text-sm">{r[key] || <span className="text-muted">—</span>}</div>
                        </div>
                      ))}
                      <button className="text-xs text-accent" onClick={() => setDate(d)}>
                        Edit this reflection
                      </button>
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </div>

      <Confirm
        open={!!deleting}
        title="Delete reflection?"
        message={deleting ? `The reflection for ${formatLong(deleting)} will be removed permanently.` : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            const k = deleting
            update((d) => {
              const { [k]: _gone, ...rest } = d.reflections
              return { ...d, reflections: rest }
            })
          }
          setDeleting(null)
        }}
      />
    </div>
  )
}
