import { useState } from 'react'
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { Bar, Button, Card, Checkbox, Chip, Confirm, Empty, Field, IconButton, Input, Modal, PageHeader, SectionTitle, Segmented, Select, Textarea, cx } from '../components/ui'
import { useStore } from '../lib/store'
import { uid } from '../lib/id'
import { formatShort, isValidDate, todayStr, daysBetween } from '../lib/date'
import { pct } from '../lib/stats'
import type { StudySession, Subject } from '../types'

const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`)

export function StudyPage() {
  const { data } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const [form, setForm] = useState<Subject | 'new' | null>(null)
  const subject = data.subjects.find((s) => s.id === openId)

  if (openId && subject) return <SubjectView subject={subject} onBack={() => setOpenId(null)} onEdit={() => setForm(subject)} formNode={<SubjectForm form={form} onClose={() => setForm(null)} onDeleted={() => setOpenId(null)} />} />

  return (
    <div>
      <PageHeader
        title="Study Room"
        subtitle="Any subject, any topic — track lessons, goals and time"
        right={
          <Button variant="primary" onClick={() => setForm('new')}>
            <Plus size={16} /> Subject
          </Button>
        }
      />
      {data.subjects.length === 0 ? (
        <Empty
          title="No subjects yet"
          hint="Add anything you’re learning: Python, Tally, networking, economics, guitar…"
          action={
            <Button variant="primary" size="sm" onClick={() => setForm('new')}>
              <Plus size={14} /> Add subject
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {data.subjects.map((s) => {
            const done = s.topics.filter((t) => t.done).length
            const mins = data.studySessions.filter((x) => x.subjectId === s.id).reduce((a, x) => a + x.minutes, 0)
            const nextGoal = s.goals.filter((g) => !g.done && g.deadline).sort((a, b) => a.deadline.localeCompare(b.deadline))[0]
            return (
              <Card key={s.id} onClick={() => setOpenId(s.id)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-medium">{s.name}</div>
                  <Chip>{hm(mins)}</Chip>
                </div>
                <div className="mt-2">
                  <Bar value={pct(done, s.topics.length)} />
                  <div className="mt-1 flex justify-between text-[11px] text-muted">
                    <span>
                      {done}/{s.topics.length} lessons
                    </span>
                    {nextGoal && <span>Next deadline {formatShort(nextGoal.deadline)}</span>}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <SubjectForm form={form} onClose={() => setForm(null)} onDeleted={() => setOpenId(null)} />
    </div>
  )
}

function SubjectForm({ form, onClose, onDeleted }: { form: Subject | 'new' | null; onClose: () => void; onDeleted: () => void }) {
  const { update } = useStore()
  const subj = form && form !== 'new' ? form : null
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [key, setKey] = useState('')
  const k = form ? (subj?.id ?? 'new') : ''
  if (k !== key) {
    setKey(k)
    if (form) {
      setName(subj?.name ?? '')
      setNotes(subj?.notes ?? '')
      setErr('')
    }
  }
  function save() {
    const n = name.trim()
    if (!n) return setErr('Give the subject a name.')
    if (n.length > 80) return setErr('Keep the name under 80 characters.')
    if (subj) update((d) => ({ ...d, subjects: d.subjects.map((s) => (s.id === subj.id ? { ...s, name: n, notes: notes.trim() } : s)) }))
    else update((d) => ({ ...d, subjects: [...d.subjects, { id: uid(), name: n, notes: notes.trim(), topics: [], goals: [], createdAt: new Date().toISOString() }] }))
    onClose()
  }
  return (
    <>
      <Modal
        open={!!form}
        onClose={onClose}
        title={subj ? 'Edit subject' : 'New subject'}
        footer={
          <div className="flex gap-2">
            {subj && (
              <Button variant="danger" onClick={() => setConfirm(true)}>
                Delete
              </Button>
            )}
            <Button className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button className="flex-1" variant="primary" onClick={save}>
              Save
            </Button>
          </div>
        }
      >
        <Field label="Name" error={err}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ethical hacking basics" autoFocus />
        </Field>
        <Field label="Subject notes">
          <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} />
        </Field>
      </Modal>
      <Confirm
        open={confirm}
        title="Delete subject?"
        message="All its topics, goals and study sessions will be removed permanently."
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          if (subj)
            update((d) => ({
              ...d,
              subjects: d.subjects.filter((s) => s.id !== subj.id),
              studySessions: d.studySessions.filter((x) => x.subjectId !== subj.id),
            }))
          setConfirm(false)
          onClose()
          onDeleted()
        }}
      />
    </>
  )
}

type Tab = 'topics' | 'goals' | 'time' | 'notes'

function SubjectView({ subject, onBack, onEdit, formNode }: { subject: Subject; onBack: () => void; onEdit: () => void; formNode: React.ReactNode }) {
  const { data, update } = useStore()
  const [tab, setTab] = useState<Tab>('topics')
  const sessions = data.studySessions.filter((x) => x.subjectId === subject.id).sort((a, b) => b.date.localeCompare(a.date))
  const total = sessions.reduce((a, x) => a + x.minutes, 0)
  const revision = sessions.filter((x) => x.type === 'revision').length
  const patch = (fn: (s: Subject) => Subject) => update((d) => ({ ...d, subjects: d.subjects.map((s) => (s.id === subject.id ? fn(s) : s)) }))

  return (
    <div>
      <button className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-fg" onClick={onBack}>
        <ArrowLeft size={15} /> Subjects
      </button>
      <PageHeader
        title={subject.name}
        subtitle={`${subject.topics.filter((t) => t.done).length}/${subject.topics.length} lessons · ${hm(total)} studied · ${revision} revisions`}
        right={
          <IconButton label="Edit subject" onClick={onEdit}>
            <Pencil size={18} />
          </IconButton>
        }
      />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'topics', label: 'Topics' },
          { value: 'goals', label: 'Goals' },
          { value: 'time', label: 'Time' },
          { value: 'notes', label: 'Notes' },
        ]}
      />
      <div className="mt-4">
        {tab === 'topics' && <TopicsTab subject={subject} patch={patch} />}
        {tab === 'goals' && <GoalsTab subject={subject} patch={patch} />}
        {tab === 'time' && <TimeTab subject={subject} sessions={sessions} />}
        {tab === 'notes' && <NotesPane subject={subject} patch={patch} />}
      </div>
      {formNode}
    </div>
  )
}

function TopicsTab({ subject, patch }: { subject: Subject; patch: (fn: (s: Subject) => Subject) => void }) {
  const [title, setTitle] = useState('')
  const [err, setErr] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [notesFor, setNotesFor] = useState<string | null>(null)

  function add() {
    const t = title.trim()
    if (!t) return setErr('Write the topic first.')
    if (t.length > 120) return setErr('Max 120 characters.')
    patch((s) => ({ ...s, topics: [...s.topics, { id: uid(), title: t, done: false, notes: '' }] }))
    setTitle('')
    setErr('')
  }
  return (
    <div>
      <Card>
        {subject.topics.length === 0 ? (
          <Empty title="No topics yet" hint="Break the subject into lessons you can finish in one sitting." />
        ) : (
          subject.topics.map((t) => (
            <div key={t.id} className="border-b border-line py-0.5 last:border-b-0">
              <div className="flex items-center gap-1">
                <Checkbox checked={t.done} label={`Lesson: ${t.title}`} onChange={(v) => patch((s) => ({ ...s, topics: s.topics.map((x) => (x.id === t.id ? { ...x, done: v } : x)) }))} />
                {editing === t.id ? (
                  <form
                    className="flex flex-1 gap-1"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const v = draft.trim()
                      if (!v) return
                      patch((s) => ({ ...s, topics: s.topics.map((x) => (x.id === t.id ? { ...x, title: v } : x)) }))
                      setEditing(null)
                    }}
                  >
                    <Input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus aria-label="Topic title" />
                    <Button type="submit" size="sm" variant="primary">
                      Save
                    </Button>
                  </form>
                ) : (
                  <>
                    <button className={cx('flex-1 py-2 text-left text-sm', t.done && 'text-muted line-through')} onClick={() => setNotesFor(notesFor === t.id ? null : t.id)}>
                      {t.title}
                      {t.notes && <span className="ml-2 text-[11px] text-accent">notes</span>}
                    </button>
                    <IconButton
                      label={`Rename ${t.title}`}
                      onClick={() => {
                        setEditing(t.id)
                        setDraft(t.title)
                      }}
                    >
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton label={`Delete ${t.title}`} onClick={() => patch((s) => ({ ...s, topics: s.topics.filter((x) => x.id !== t.id) }))}>
                      <Trash2 size={15} />
                    </IconButton>
                  </>
                )}
              </div>
              {notesFor === t.id && (
                <Textarea
                  className="mb-2"
                  rows={3}
                  placeholder="Notes for this topic…"
                  aria-label={`Notes for ${t.title}`}
                  value={t.notes}
                  maxLength={5000}
                  onChange={(e) => patch((s) => ({ ...s, topics: s.topics.map((x) => (x.id === t.id ? { ...x, notes: e.target.value } : x)) }))}
                />
              )}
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
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a topic / lesson" aria-label="New topic" />
          <Button type="submit" variant="primary" aria-label="Add topic">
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

function GoalsTab({ subject, patch }: { subject: Subject; patch: (fn: (s: Subject) => Subject) => void }) {
  const [text, setText] = useState('')
  const [deadline, setDeadline] = useState('')
  const [err, setErr] = useState('')
  const today = todayStr()
  function add() {
    const t = text.trim()
    if (!t) return setErr('Describe the goal.')
    if (t.length > 160) return setErr('Max 160 characters.')
    if (deadline && !isValidDate(deadline)) return setErr('Deadline is not a valid date.')
    patch((s) => ({ ...s, goals: [...s.goals, { id: uid(), text: t, deadline, done: false }] }))
    setText('')
    setDeadline('')
    setErr('')
  }
  return (
    <Card>
      {subject.goals.length === 0 ? (
        <Empty title="No goals yet" hint="e.g. “Finish module 3 by Friday”." />
      ) : (
        subject.goals.map((g) => {
          const diff = g.deadline ? daysBetween(today, g.deadline) : null
          return (
            <div key={g.id} className="flex items-center gap-1 border-b border-line py-0.5 last:border-b-0">
              <Checkbox checked={g.done} label={`Goal: ${g.text}`} onChange={(v) => patch((s) => ({ ...s, goals: s.goals.map((x) => (x.id === g.id ? { ...x, done: v } : x)) }))} />
              <div className="flex-1 py-2">
                <div className={cx('text-sm', g.done && 'text-muted line-through')}>{g.text}</div>
                {g.deadline && (
                  <div className="mt-0.5">
                    <Chip tone={!g.done && diff !== null && diff < 0 ? 'danger' : 'default'}>
                      {formatShort(g.deadline)}
                      {!g.done && diff !== null ? (diff < 0 ? ` · ${-diff}d past` : diff === 0 ? ' · today' : ` · ${diff}d left`) : ''}
                    </Chip>
                  </div>
                )}
              </div>
              <IconButton label={`Delete goal ${g.text}`} onClick={() => patch((s) => ({ ...s, goals: s.goals.filter((x) => x.id !== g.id) }))}>
                <Trash2 size={15} />
              </IconButton>
            </div>
          )
        })
      )}
      <form
        className="mt-3 grid grid-cols-[1fr_auto] gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="New goal" aria-label="New goal" />
        <Button type="submit" variant="primary" aria-label="Add goal">
          <Plus size={16} />
        </Button>
        <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-label="Goal deadline (optional)" />
      </form>
      {err && (
        <p role="alert" className="mt-1 text-xs text-danger">
          {err}
        </p>
      )}
    </Card>
  )
}

function TimeTab({ subject, sessions }: { subject: Subject; sessions: StudySession[] }) {
  const { update } = useStore()
  const [type, setType] = useState<'study' | 'revision'>('study')
  const [minutes, setMinutes] = useState('30')
  const [topicId, setTopicId] = useState('')
  const [date, setDate] = useState(todayStr())
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')

  function add() {
    const m = Number(minutes)
    if (!Number.isInteger(m) || m < 1 || m > 720) return setErr('Minutes must be a whole number from 1 to 720.')
    if (!isValidDate(date) || date > todayStr()) return setErr('Choose today or an earlier date.')
    update((d) => ({ ...d, studySessions: [...d.studySessions, { id: uid(), subjectId: subject.id, topicId, date, minutes: m, type, note: note.trim() }] }))
    setNote('')
    setErr('')
  }

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle>Log a session</SectionTitle>
        <Segmented
          value={type}
          onChange={setType}
          options={[
            { value: 'study', label: 'Study' },
            { value: 'revision', label: 'Revision' },
          ]}
        />
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Minutes">
            <Input type="number" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </Field>
          <Field label="Date">
            <Input type="date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Topic (optional)">
          <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="">— whole subject —</option>
            {subject.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Note (optional)" error={err}>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
        </Field>
        <Button variant="primary" className="w-full" onClick={add}>
          Log session
        </Button>
      </Card>

      <div>
        <SectionTitle>Sessions ({sessions.length})</SectionTitle>
        {sessions.length === 0 ? (
          <Empty title="No sessions logged" hint="Log study and revision time to see your total grow." />
        ) : (
          <Card>
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center gap-2 border-b border-line py-2 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <div className="text-sm">
                    {hm(s.minutes)} <Chip tone={s.type === 'revision' ? 'accent' : 'default'}>{s.type}</Chip>
                  </div>
                  <div className="truncate text-xs text-muted">
                    {formatShort(s.date)}
                    {s.topicId && ` · ${subject.topics.find((t) => t.id === s.topicId)?.title ?? 'topic removed'}`}
                    {s.note && ` · ${s.note}`}
                  </div>
                </div>
                <IconButton label="Delete session" onClick={() => update((d) => ({ ...d, studySessions: d.studySessions.filter((x) => x.id !== s.id) }))}>
                  <Trash2 size={15} />
                </IconButton>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  )
}

function NotesPane({ subject, patch }: { subject: Subject; patch: (fn: (s: Subject) => Subject) => void }) {
  return (
    <Card>
      <Field label="Subject notes (saved automatically)">
        <Textarea rows={12} value={subject.notes} maxLength={20000} onChange={(e) => patch((s) => ({ ...s, notes: e.target.value }))} />
      </Field>
    </Card>
  )
}
