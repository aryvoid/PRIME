import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, Card, Chip, Confirm, Empty, Field, IconButton, Select, SectionTitle, Textarea } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { formatLong, todayStr } from '../../lib/date'
import { MENTAL_CATEGORIES, type MentalCategory } from '../../types'

export function NotesTab() {
  const { data, update } = useStore()
  const [cat, setCat] = useState<MentalCategory>('Critical Thinking')
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState<'all' | MentalCategory>('all')
  const [deleting, setDeleting] = useState<string | null>(null)

  function add() {
    const t = text.trim()
    if (t.length < 3) return setErr('Write a note first.')
    if (t.length > 3000) return setErr('Max 3000 characters.')
    update((d) => ({
      ...d,
      mentalLogs: [...d.mentalLogs, { id: uid(), date: todayStr(), category: cat, prompt: '', response: t, createdAt: new Date().toISOString() }],
    }))
    setText('')
    setErr('')
  }

  const list = data.mentalLogs
    .filter((m) => filter === 'all' || m.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  return (
    <div>
      <Card>
        <div className="mb-2 text-sm font-medium">Quick note</div>
        <Field label="Category">
          <Select value={cat} onChange={(e) => setCat(e.target.value as MentalCategory)}>
            {MENTAL_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="An idea, observation or lesson…" aria-label="Note text" />
        {err && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {err}
          </p>
        )}
        <Button variant="primary" className="mt-2" onClick={add}>
          Save note
        </Button>
      </Card>

      <div className="mt-6">
        <SectionTitle
          right={
            <Select aria-label="Filter by category" className="!w-auto !min-h-9 !py-1" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
              <option value="all">All categories</option>
              {MENTAL_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          }
        >
          Exercise answers &amp; notes ({list.length})
        </SectionTitle>
        {list.length === 0 ? (
          <Empty title="Nothing here yet" hint="Answers to daily exercises and your quick notes are saved here." />
        ) : (
          <div className="space-y-2">
            {list.map((m) => (
              <Card key={m.id}>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <Chip>{m.category}</Chip>
                      {formatLong(m.date)}
                    </div>
                    {m.prompt && <div className="mb-1 text-xs italic text-muted">{m.prompt}</div>}
                    <div className="whitespace-pre-wrap text-sm">{m.response}</div>
                  </div>
                  <IconButton label="Delete note" onClick={() => setDeleting(m.id)}>
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
      <Confirm
        open={!!deleting}
        title="Delete entry?"
        message="This note will be removed permanently."
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const id = deleting
          if (id) update((d) => ({ ...d, mentalLogs: d.mentalLogs.filter((x) => x.id !== id) }))
          setDeleting(null)
        }}
      />
    </div>
  )
}
