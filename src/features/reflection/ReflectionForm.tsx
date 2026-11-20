import { useEffect, useState } from 'react'
import { Button, Field, Textarea } from '../../components/ui'
import { useStore } from '../../lib/store'
import type { Reflection } from '../../types'

type Fields = Omit<Reflection, 'updatedAt'>

export const REFLECTION_QUESTIONS: { key: keyof Fields; q: string }[] = [
  { key: 'accomplished', q: 'What did I accomplish today?' },
  { key: 'learned', q: 'What did I learn?' },
  { key: 'wentWrong', q: 'What went wrong?' },
  { key: 'distracted', q: 'What distracted me?' },
  { key: 'improve', q: 'What should I improve tomorrow?' },
]

const blank: Fields = { accomplished: '', learned: '', wentWrong: '', distracted: '', improve: '' }
const MAX = 2000

export function ReflectionForm({ date, compact = false }: { date: string; compact?: boolean }) {
  const { data, update } = useStore()
  const saved = data.reflections[date]
  const [f, setF] = useState<Fields>(blank)
  const [error, setError] = useState('')
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    setF(saved ? { ...blank, ...saved } : blank)
    setError('')
    setJustSaved(false)
    // Reload the form when the date changes or the stored entry changes elsewhere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, saved?.updatedAt])

  const dirty = REFLECTION_QUESTIONS.some(({ key }) => f[key] !== (saved?.[key] ?? ''))

  function save() {
    const any = REFLECTION_QUESTIONS.some(({ key }) => f[key].trim())
    if (!any) return setError('Write at least one answer before saving.')
    const tooLong = REFLECTION_QUESTIONS.find(({ key }) => f[key].length > MAX)
    if (tooLong) return setError(`“${tooLong.q}” is over ${MAX} characters.`)
    setError('')
    const entry: Reflection = {
      accomplished: f.accomplished.trim(),
      learned: f.learned.trim(),
      wentWrong: f.wentWrong.trim(),
      distracted: f.distracted.trim(),
      improve: f.improve.trim(),
      updatedAt: new Date().toISOString(),
    }
    update((d) => ({ ...d, reflections: { ...d.reflections, [date]: entry } }))
    setJustSaved(true)
  }

  return (
    <div>
      {REFLECTION_QUESTIONS.map(({ key, q }) => (
        <Field key={key} label={q}>
          <Textarea
            rows={compact ? 2 : 3}
            value={f[key]}
            maxLength={MAX + 200}
            onChange={(e) => {
              setF((p) => ({ ...p, [key]: e.target.value }))
              setJustSaved(false)
            }}
          />
        </Field>
      ))}
      {error && (
        <p role="alert" className="mb-2 text-xs text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button variant="primary" onClick={save} disabled={!dirty && !!saved}>
          {saved ? 'Update reflection' : 'Save reflection'}
        </Button>
        <span className="text-xs text-muted" aria-live="polite">
          {justSaved ? 'Saved' : saved && !dirty ? 'Saved earlier' : dirty ? 'Unsaved changes' : ''}
        </span>
      </div>
    </div>
  )
}
