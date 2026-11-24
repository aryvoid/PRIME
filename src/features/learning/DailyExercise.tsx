import { useMemo, useState } from 'react'
import { Check, Shuffle } from 'lucide-react'
import { Button, Card, Chip, Field, Select, Textarea } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { todayStr } from '../../lib/date'
import { mentalExerciseOfDay } from '../../lib/stats'
import { MENTAL_EXERCISES } from '../../lib/defaults'
import { MENTAL_CATEGORIES, type MentalCategory } from '../../types'

export function DailyExercise() {
  const { data, update } = useStore()
  const today = todayStr()
  const base = useMemo(() => mentalExerciseOfDay(today), [today])
  const [category, setCategory] = useState<MentalCategory>(base.category)
  const [variant, setVariant] = useState(0)
  const [text, setText] = useState('')
  const [err, setErr] = useState('')

  const list = MENTAL_EXERCISES[category]
  const prompt =
    category === base.category && variant === 0 ? base.prompt : list[(variant + (category === base.category ? 1 : 0)) % list.length]
  const done = data.mentalLogs.find((m) => m.date === today && m.prompt === prompt)

  function save() {
    const response = text.trim()
    if (response.length < 3) return setErr('Write a few words so there is something to look back on.')
    if (response.length > 3000) return setErr('Keep it under 3000 characters.')
    update((d) => ({
      ...d,
      mentalLogs: [
        ...d.mentalLogs,
        { id: uid(), date: today, category, prompt, response, createdAt: new Date().toISOString() },
      ],
    }))
    setText('')
    setErr('')
  }

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-2">
        <Chip tone="accent">Daily mental exercise</Chip>
        {done && (
          <span className="inline-flex items-center gap-1 text-xs text-accent">
            <Check size={13} /> Done
          </span>
        )}
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <Field label="Category">
          <Select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as MentalCategory)
              setVariant(0)
              setErr('')
            }}
          >
            {MENTAL_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Button className="mb-3" aria-label="Another prompt" onClick={() => setVariant((v) => v + 1)}>
          <Shuffle size={16} />
        </Button>
      </div>
      <p className="text-sm leading-relaxed">{prompt}</p>
      {done ? (
        <div className="mt-3 rounded-[3px] border border-line bg-bg p-3 text-sm text-muted whitespace-pre-wrap">{done.response}</div>
      ) : (
        <div className="mt-3">
          <Textarea
            rows={4}
            placeholder="Write your answer…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Your answer"
          />
          {err && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {err}
            </p>
          )}
          <Button variant="primary" className="mt-2" onClick={save}>
            Save answer
          </Button>
        </div>
      )}
    </Card>
  )
}
