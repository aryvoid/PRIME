import { useState } from 'react'
import { Button, Field, Input, Modal, Select, Textarea } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { isValidDate, isValidTime, todayStr } from '../../lib/date'
import type { CalEvent, EventStatus } from '../../types'

interface Form {
  title: string
  type: CalEvent['type']
  date: string
  time: string
  location: string
  budget: string
  people: string
  notes: string
  status: EventStatus
}

const init = (e: CalEvent | null, date: string, type: CalEvent['type']): Form => ({
  title: e?.title ?? '',
  type: e?.type ?? type,
  date: e?.date ?? date,
  time: e?.time ?? '',
  location: e?.location ?? '',
  budget: e?.budget ? String(e.budget) : '',
  people: e?.people ?? '',
  notes: e?.notes ?? '',
  status: e?.status ?? 'planned',
})

export function EventForm({
  open,
  onClose,
  event,
  defaultDate,
  defaultType = 'event',
}: {
  open: boolean
  onClose: () => void
  event: CalEvent | null
  defaultDate?: string
  defaultType?: CalEvent['type']
}) {
  const { update } = useStore()
  const [f, setF] = useState<Form>(init(event, defaultDate ?? todayStr(), defaultType))
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [key, setKey] = useState('')
  const k = open ? `${event?.id ?? 'new'}|${defaultDate}|${defaultType}` : ''
  if (k !== key) {
    setKey(k)
    if (open) {
      setF(init(event, defaultDate ?? todayStr(), defaultType))
      setErrs({})
    }
  }
  const set = <K extends keyof Form>(n: K, v: Form[K]) => setF((p) => ({ ...p, [n]: v }))

  function save() {
    const e: Record<string, string> = {}
    const title = f.title.trim()
    if (!title) e.title = 'Give it a title.'
    else if (title.length > 120) e.title = 'Max 120 characters.'
    if (!isValidDate(f.date)) e.date = 'Choose a valid date.'
    if (f.time && !isValidTime(f.time)) e.time = 'Time must look like 14:30.'
    const budget = f.budget === '' ? 0 : Number(f.budget)
    if (!Number.isFinite(budget) || budget < 0 || budget > 100000000) e.budget = 'Budget must be 0 or more.'
    setErrs(e)
    if (Object.keys(e).length) return
    const next: CalEvent = {
      id: event?.id ?? uid(),
      title,
      type: f.type,
      date: f.date,
      time: f.time,
      location: f.location.trim(),
      notes: f.notes.trim(),
      budget,
      people: f.people.trim(),
      status: f.status,
    }
    update((d) => ({ ...d, events: event ? d.events.map((x) => (x.id === event.id ? next : x)) : [...d.events, next] }))
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={event ? 'Edit event' : f.type === 'outing' ? 'New outing' : 'New event'}
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1" variant="primary" onClick={save}>
            {event ? 'Save changes' : 'Add'}
          </Button>
        </div>
      }
    >
      <Field label="Title" error={errs.title}>
        <Input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Museum visit, photography trip…" autoFocus maxLength={140} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type">
          <Select value={f.type} onChange={(e) => set('type', e.target.value as CalEvent['type'])}>
            <option value="event">Event</option>
            <option value="outing">Outing</option>
          </Select>
        </Field>
        <Field label="Status">
          <Select value={f.status} onChange={(e) => set('status', e.target.value as EventStatus)}>
            <option value="planned">Planned</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </Field>
        <Field label="Date" error={errs.date}>
          <Input type="date" value={f.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label="Time (optional)" error={errs.time}>
          <Input type="time" value={f.time} onChange={(e) => set('time', e.target.value)} />
        </Field>
      </div>
      <Field label="Location">
        <Input value={f.location} onChange={(e) => set('location', e.target.value)} maxLength={140} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Estimated budget" error={errs.budget}>
          <Input type="number" inputMode="decimal" min={0} value={f.budget} onChange={(e) => set('budget', e.target.value)} />
        </Field>
        <Field label="Going with">
          <Input value={f.people} onChange={(e) => set('people', e.target.value)} placeholder="Names" maxLength={140} />
        </Field>
      </div>
      <Field label="Notes">
        <Textarea value={f.notes} onChange={(e) => set('notes', e.target.value)} maxLength={3000} />
      </Field>
    </Modal>
  )
}
