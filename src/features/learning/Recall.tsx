import { useState } from 'react'
import { Button, Card, Chip, Empty, Modal, SectionTitle, Textarea } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { addDays, formatShort, todayStr } from '../../lib/date'
import type { LearningSession } from '../../types'

const INTERVALS = [1, 3, 7, 14] // days after the session, then after the last attempt

/** Sessions whose next recall check is due (spaced: 1, 3, 7, 14 days). */
export function dueRecalls(sessions: LearningSession[], attempts: { sessionId: string; date: string }[], today: string) {
  return sessions
    .map((s) => {
      const mine = attempts.filter((a) => a.sessionId === s.id)
      const n = mine.length
      if (n >= INTERVALS.length) return null
      const lastDate = mine.map((a) => a.date).sort().pop() ?? s.date
      const due = addDays(lastDate, INTERVALS[n])
      return due <= today ? { session: s, due, attempt: n + 1 } : null
    })
    .filter((x): x is { session: LearningSession; due: string; attempt: number } => !!x)
    .sort((a, b) => a.due.localeCompare(b.due))
}

export function RecallSection() {
  const { data, update } = useStore()
  const today = todayStr()
  const due = dueRecalls(data.learningSessions, data.recallAttempts, today)
  const [active, setActive] = useState<LearningSession | null>(null)
  const [text, setText] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [err, setErr] = useState('')

  function close() {
    setActive(null)
    setText('')
    setRevealed(false)
    setErr('')
  }
  function rate(r: 1 | 2 | 3) {
    if (!active) return
    update((d) => ({
      ...d,
      recallAttempts: [
        ...d.recallAttempts,
        { id: uid(), date: today, sessionId: active.id, topic: active.topic, text: text.trim(), rating: r },
      ],
    }))
    close()
  }

  return (
    <div>
      <SectionTitle>Recall exercises</SectionTitle>
      {due.length === 0 ? (
        <Empty
          title="No recall checks due"
          hint={
            data.learningSessions.length === 0
              ? 'Complete a learning session first. Recall checks appear 1, 3, 7 and 14 days later.'
              : 'You’re up to date. Checks reappear 1, 3, 7 and 14 days after each session.'
          }
        />
      ) : (
        <Card>
          {due.map(({ session, attempt }) => (
            <div key={session.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
              <div className="min-w-0">
                <div className="truncate text-sm">{session.topic}</div>
                <div className="text-xs text-muted">
                  Learned {formatShort(session.date)} · check {attempt}/{INTERVALS.length}
                </div>
              </div>
              <Button size="sm" variant="primary" onClick={() => setActive(session)}>
                Recall
              </Button>
            </div>
          ))}
        </Card>
      )}

      <Modal
        open={!!active}
        onClose={close}
        title={active ? `Recall: ${active.topic}` : ''}
        footer={
          revealed ? (
            <div>
              <div className="mb-2 text-xs text-muted">How much did you remember?</div>
              <div className="grid grid-cols-3 gap-2">
                <Button onClick={() => rate(1)}>Little</Button>
                <Button onClick={() => rate(2)}>Some</Button>
                <Button variant="primary" onClick={() => rate(3)}>
                  Most
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                if (text.trim().length < 3) return setErr('Try writing something first — even a guess counts.')
                setErr('')
                setRevealed(true)
              }}
            >
              Check my answer
            </Button>
          )
        }
      >
        {active && (
          <div>
            <p className="mb-2 text-sm text-muted">Without looking, write what you remember about this topic.</p>
            <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} disabled={revealed} aria-label="What I remember" />
            {err && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {err}
              </p>
            )}
            {revealed && (
              <div className="mt-4 space-y-3 rounded-[3px] border border-line bg-bg p-3 text-sm">
                <Chip tone="accent">Your original notes</Chip>
                <div className="whitespace-pre-wrap text-muted">{active.remembered}</div>
                <ul className="list-disc space-y-1 pl-5">
                  {active.takeaways.filter(Boolean).map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
                {active.application && <div className="text-xs text-muted">Application: {active.application}</div>}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
