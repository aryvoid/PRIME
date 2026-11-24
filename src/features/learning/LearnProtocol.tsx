import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Pause, Play, RotateCcw, Trash2 } from 'lucide-react'
import { Button, Card, Chip, Confirm, Empty, Field, IconButton, Input, Select, SectionTitle, Textarea, cx } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { formatLong, todayStr } from '../../lib/date'
import { MENTAL_CATEGORIES } from '../../types'

const STEPS = ['Topic', 'Study', 'Close source', 'Recall', 'Takeaways', 'Apply'] as const

interface Draft {
  topic: string
  category: string
  minutes: string
  remembered: string
  t1: string
  t2: string
  t3: string
  application: string
}
const blank: Draft = { topic: '', category: 'Reading', minutes: '15', remembered: '', t1: '', t2: '', t3: '', application: '' }

export function LearnProtocol() {
  const { update } = useStore()
  const [step, setStep] = useState(-1) // -1 = not started
  const [d, setD] = useState<Draft>(blank)
  const [err, setErr] = useState('')

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }))

  function validate(s: number): string {
    if (s === 0) {
      if (!d.topic.trim()) return 'Pick a topic to study.'
      if (d.topic.trim().length > 100) return 'Topic is too long (max 100).'
    }
    if (s === 1) {
      const m = Number(d.minutes)
      if (!Number.isFinite(m) || m < 1 || m > 240) return 'Enter minutes between 1 and 240.'
    }
    if (s === 3 && d.remembered.trim().length < 10) return 'Write what you remember (at least a sentence) — without looking.'
    if (s === 4 && !(d.t1.trim() && d.t2.trim() && d.t3.trim())) return 'Record all three takeaways.'
    if (s === 5 && !d.application.trim()) return 'Add one real-world application.'
    return ''
  }

  function next() {
    const e = validate(step)
    setErr(e)
    if (e) return
    if (step < STEPS.length - 1) return setStep(step + 1)
    update((s) => ({
      ...s,
      learningSessions: [
        ...s.learningSessions,
        {
          id: uid(),
          date: todayStr(),
          topic: d.topic.trim(),
          category: d.category,
          minutes: Math.round(Number(d.minutes)),
          remembered: d.remembered.trim(),
          takeaways: [d.t1.trim(), d.t2.trim(), d.t3.trim()],
          application: d.application.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    }))
    setD(blank)
    setStep(-1)
  }

  if (step === -1) {
    return (
      <Card>
        <div className="text-sm font-medium">Learning protocol</div>
        <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-sm text-muted">
          <li>Select a topic</li>
          <li>Study for 10–20 minutes</li>
          <li>Close the source</li>
          <li>Write what you remember</li>
          <li>Record three takeaways</li>
          <li>Add one real-world application</li>
        </ol>
        <Button variant="primary" className="mt-4 w-full" onClick={() => setStep(0)}>
          Start a session
        </Button>
      </Card>
    )
  }

  return (
    <Card>
      <div className="mb-3 flex items-center gap-1" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => (
          <div key={s} className={cx('h-1 flex-1 rounded-full', i <= step ? 'bg-accent' : 'bg-surface2')} />
        ))}
      </div>
      <div className="mb-3 text-xs text-muted">
        Step {step + 1} of {STEPS.length} · <span className="text-fg">{STEPS[step]}</span>
      </div>

      {step === 0 && (
        <>
          <Field label="What will you study?">
            <Input value={d.topic} onChange={(e) => set('topic', e.target.value)} placeholder="e.g. Confirmation bias" autoFocus />
          </Field>
          <Field label="Category">
            <Select value={d.category} onChange={(e) => set('category', e.target.value)}>
              {MENTAL_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
              <option>Coding</option>
              <option>Cybersecurity</option>
              <option>Science</option>
              <option>Business</option>
              <option>Economics</option>
              <option>Other</option>
            </Select>
          </Field>
        </>
      )}

      {step === 1 && (
        <>
          <p className="mb-3 text-sm text-muted">Study “{d.topic}” for 10–20 minutes. Use the timer if it helps, then record the time.</p>
          <StudyTimer onMinutes={(m) => set('minutes', String(m))} />
          <Field label="Minutes studied">
            <Input type="number" inputMode="numeric" min={1} max={240} value={d.minutes} onChange={(e) => set('minutes', e.target.value)} />
          </Field>
        </>
      )}

      {step === 2 && (
        <p className="py-2 text-sm">
          Close the book, tab or video. Put it out of sight. The next step is recall from memory — that effort is what makes it
          stick.
        </p>
      )}

      {step === 3 && (
        <Field label="Write everything you remember — no peeking">
          <Textarea rows={6} value={d.remembered} onChange={(e) => set('remembered', e.target.value)} autoFocus />
        </Field>
      )}

      {step === 4 && (
        <>
          <Field label="Takeaway 1">
            <Input value={d.t1} onChange={(e) => set('t1', e.target.value)} />
          </Field>
          <Field label="Takeaway 2">
            <Input value={d.t2} onChange={(e) => set('t2', e.target.value)} />
          </Field>
          <Field label="Takeaway 3">
            <Input value={d.t3} onChange={(e) => set('t3', e.target.value)} />
          </Field>
        </>
      )}

      {step === 5 && (
        <Field label="One real-world application">
          <Textarea rows={3} value={d.application} onChange={(e) => set('application', e.target.value)} placeholder="Where will you use this this week?" autoFocus />
        </Field>
      )}

      {err && (
        <p role="alert" className="mb-2 text-xs text-danger">
          {err}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button
          className="flex-1"
          onClick={() => {
            setErr('')
            if (step === 0) {
              setStep(-1)
              setD(blank)
            } else setStep(step - 1)
          }}
        >
          {step === 0 ? 'Cancel' : 'Back'}
        </Button>
        <Button className="flex-1" variant="primary" onClick={next}>
          {step === STEPS.length - 1 ? 'Save session' : 'Next'}
        </Button>
      </div>
    </Card>
  )
}

function StudyTimer({ onMinutes }: { onMinutes: (m: number) => void }) {
  const [secs, setSecs] = useState(0)
  const [running, setRunning] = useState(false)
  const cb = useRef(onMinutes)
  cb.current = onMinutes
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [running])
  useEffect(() => {
    if (secs >= 60) cb.current(Math.max(1, Math.round(secs / 60)))
  }, [secs])
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  return (
    <div className="mb-3 flex items-center gap-3 rounded-[3px] border border-line bg-bg p-3">
      <div className="text-2xl font-semibold tabular-nums" aria-live="off">
        {mm}:{ss}
      </div>
      <div className="flex-1 text-xs text-muted">{secs >= 1200 ? 'Past 20 min — a break helps.' : 'Optional timer'}</div>
      <IconButton label={running ? 'Pause timer' : 'Start timer'} onClick={() => setRunning((r) => !r)}>
        {running ? <Pause size={18} /> : <Play size={18} />}
      </IconButton>
      <IconButton
        label="Reset timer"
        onClick={() => {
          setRunning(false)
          setSecs(0)
        }}
      >
        <RotateCcw size={16} />
      </IconButton>
    </div>
  )
}

export function LearningHistory() {
  const { data, update } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const list = [...data.learningSessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  return (
    <div>
      <SectionTitle>Learning history ({list.length})</SectionTitle>
      {list.length === 0 ? (
        <Empty title="No sessions yet" hint="Finish a learning session and it will be saved here with its date." />
      ) : (
        <div className="space-y-2">
          {list.map((s) => {
            const isOpen = open === s.id
            return (
              <Card key={s.id} className="!p-0">
                <div className="flex items-center">
                  <button className="flex min-h-14 flex-1 items-center gap-2 px-4 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{s.topic}</div>
                      <div className="text-xs text-muted">
                        {formatLong(s.date)} · {s.minutes} min
                      </div>
                    </div>
                    <Chip>{s.category}</Chip>
                    <ChevronDown size={16} className={cx('text-muted transition-transform', isOpen && 'rotate-180')} />
                  </button>
                  <IconButton label={`Delete session ${s.topic}`} onClick={() => setDeleting(s.id)}>
                    <Trash2 size={16} />
                  </IconButton>
                </div>
                {isOpen && (
                  <div className="space-y-3 border-t border-line px-4 py-3 text-sm">
                    <div>
                      <div className="text-xs text-muted">Remembered</div>
                      <div className="whitespace-pre-wrap">{s.remembered}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted">Takeaways</div>
                      <ul className="list-disc pl-5">
                        {s.takeaways.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs text-muted">Application</div>
                      <div>{s.application}</div>
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
      <Confirm
        open={!!deleting}
        title="Delete session?"
        message="This learning session and its recall history will be removed."
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const id = deleting
          if (id)
            update((d) => ({
              ...d,
              learningSessions: d.learningSessions.filter((x) => x.id !== id),
              recallAttempts: d.recallAttempts.filter((r) => r.sessionId !== id),
            }))
          setDeleting(null)
        }}
      />
    </div>
  )
}
