import { useEffect, useState } from 'react'
import { Button, Field, Input, Modal, Select, Textarea } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { isValidDate, isValidTime, todayStr } from '../../lib/date'
import { PRIORITIES, TASK_CATEGORIES, type Priority, type Task, type TaskCategory } from '../../types'

interface Form {
  title: string
  description: string
  category: TaskCategory
  priority: Priority
  date: string
  time: string
}

const blank = (date: string): Form => ({
  title: '',
  description: '',
  category: 'Personal',
  priority: 'medium',
  date,
  time: '',
})

export function TaskForm({
  open,
  onClose,
  task,
  defaultDate,
}: {
  open: boolean
  onClose: () => void
  task?: Task | null
  defaultDate?: string
}) {
  const { update } = useStore()
  const [f, setF] = useState<Form>(blank(defaultDate ?? todayStr()))
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})

  useEffect(() => {
    if (!open) return
    setErrors({})
    setF(
      task
        ? {
            title: task.title,
            description: task.description,
            category: task.category,
            priority: task.priority,
            date: task.date,
            time: task.time,
          }
        : blank(defaultDate ?? todayStr()),
    )
  }, [open, task, defaultDate])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }))

  function submit(e?: React.FormEvent) {
    e?.preventDefault()
    const err: typeof errors = {}
    const title = f.title.trim()
    if (!title) err.title = 'Give the task a title.'
    else if (title.length > 120) err.title = 'Keep the title under 120 characters.'
    if (!isValidDate(f.date)) err.date = 'Choose a valid date.'
    if (f.time && !isValidTime(f.time)) err.time = 'Time must look like 14:30.'
    if (f.description.length > 1000) err.description = 'Description is too long (max 1000).'
    setErrors(err)
    if (Object.keys(err).length) return

    if (task) {
      update((d) => ({
        ...d,
        tasks: d.tasks.map((t) => (t.id === task.id ? { ...t, ...f, title, description: f.description.trim() } : t)),
      }))
    } else {
      const t: Task = {
        id: uid(),
        ...f,
        title,
        description: f.description.trim(),
        done: false,
        doneAt: null,
        createdAt: new Date().toISOString(),
      }
      update((d) => ({ ...d, tasks: [...d.tasks, t] }))
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1" variant="primary" onClick={() => submit()}>
            {task ? 'Save changes' : 'Add task'}
          </Button>
        </div>
      }
    >
      <form onSubmit={submit} noValidate>
        <Field label="Title" error={errors.title}>
          <Input
            value={f.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="What needs doing?"
            autoFocus
            maxLength={140}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" error={errors.date}>
            <Input type="date" value={f.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Time (optional)" error={errors.time}>
            <Input type="time" value={f.time} onChange={(e) => set('time', e.target.value)} />
          </Field>
          <Field label="Category">
            <Select value={f.category} onChange={(e) => set('category', e.target.value as TaskCategory)}>
              {TASK_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={f.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p[0].toUpperCase() + p.slice(1)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Description (optional)" error={errors.description}>
          <Textarea value={f.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}
