import { useState } from 'react'
import { ArrowDown, ArrowUp, BookPlus, Pencil, Trash2 } from 'lucide-react'
import { Bar, Button, Card, Chip, Confirm, Empty, Field, IconButton, Input, Modal, Select, Textarea } from '../../components/ui'
import { useStore } from '../../lib/store'
import { uid } from '../../lib/id'
import { addDays, formatShort, isValidDate, todayStr } from '../../lib/date'
import { bookEnd, pct, readingTarget } from '../../lib/stats'
import type { Book } from '../../types'

interface Form {
  title: string
  author: string
  totalPages: string
  currentPage: string
  weeks: string
  startDate: string
  notes: string
  status: Book['status']
}

export function ReadingTab() {
  const { data, update } = useStore()
  const today = todayStr()
  const [form, setForm] = useState<Book | 'new' | null>(null)
  const [logging, setLogging] = useState<Book | null>(null)
  const [deleting, setDeleting] = useState<Book | null>(null)

  const move = (i: number, dir: -1 | 1) =>
    update((d) => {
      const j = i + dir
      if (j < 0 || j >= d.books.length) return d
      const books = [...d.books]
      ;[books[i], books[j]] = [books[j], books[i]]
      return { ...d, books }
    })

  /** Lay out the unfinished books one after another, starting from the first unfinished book's start date. */
  function reflow() {
    update((d) => {
      const open = d.books.filter((b) => b.status !== 'finished')
      if (!open.length) return d
      let start = open[0].startDate < today && open[0].status === 'reading' ? open[0].startDate : today
      const map = new Map<string, string>()
      for (const b of open) {
        map.set(b.id, start)
        start = addDays(start, b.weeks * 7)
      }
      return { ...d, books: d.books.map((b) => (map.has(b.id) ? { ...b, startDate: map.get(b.id)! } : b)) }
    })
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-xs text-muted">Reading roadmap</div>
        <div className="flex gap-2">
          <Button size="sm" onClick={reflow} disabled={data.books.every((b) => b.status === 'finished')}>
            Re-flow dates
          </Button>
          <Button size="sm" variant="primary" onClick={() => setForm('new')}>
            <BookPlus size={14} /> Add book
          </Button>
        </div>
      </div>

      {data.books.length === 0 ? (
        <Empty title="No books yet" hint="Add a book to build your reading roadmap." />
      ) : (
        <div className="space-y-3">
          {data.books.map((b, i) => {
            const t = readingTarget(b, today)
            const p = b.totalPages ? pct(b.currentPage, b.totalPages) : 0
            const logs = data.readingLogs.filter((l) => l.bookId === b.id)
            return (
              <Card key={b.id}>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{b.title}</div>
                    <div className="text-xs text-muted">{b.author || 'Unknown author'}</div>
                  </div>
                  <Chip tone={b.status === 'reading' ? 'accent' : 'default'}>{b.status}</Chip>
                </div>
                <div className="mt-2 text-xs text-muted">
                  {formatShort(b.startDate)} → {formatShort(bookEnd(b))} · {b.weeks} wk
                </div>
                {b.totalPages > 0 ? (
                  <div className="mt-2">
                    <Bar value={p} />
                    <div className="mt-1 flex justify-between text-[11px] text-muted">
                      <span>
                        Page {b.currentPage}/{b.totalPages} ({p}%)
                      </span>
                      {b.status === 'reading' && <span>~{t.pagesPerDay} pages/day to finish on time</span>}
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 text-[11px] text-muted">Set total pages to see progress and a daily target.</div>
                )}
                {b.notes && <p className="mt-2 whitespace-pre-wrap rounded-[3px] bg-bg p-2 text-xs text-muted">{b.notes}</p>}
                {logs.length > 0 && <div className="mt-2 text-[11px] text-muted">{logs.reduce((s, l) => s + l.pages, 0)} pages logged in {logs.length} sessions</div>}
                <div className="mt-3 flex flex-wrap items-center gap-1">
                  {b.status !== 'finished' && (
                    <Button size="sm" onClick={() => setLogging(b)}>
                      Log pages
                    </Button>
                  )}
                  {b.status === 'queued' && (
                    <Button
                      size="sm"
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          books: d.books.map((x) => (x.id === b.id ? { ...x, status: 'reading' } : x.status === 'reading' ? { ...x, status: 'queued' } : x)),
                        }))
                      }
                    >
                      Start reading
                    </Button>
                  )}
                  {b.status !== 'finished' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          books: d.books.map((x) =>
                            x.id === b.id ? { ...x, status: 'finished', currentPage: x.totalPages || x.currentPage } : x,
                          ),
                        }))
                      }
                    >
                      Mark finished
                    </Button>
                  )}
                  <span className="flex-1" />
                  <IconButton label={`Move ${b.title} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp size={16} />
                  </IconButton>
                  <IconButton label={`Move ${b.title} down`} disabled={i === data.books.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown size={16} />
                  </IconButton>
                  <IconButton label={`Edit ${b.title}`} onClick={() => setForm(b)}>
                    <Pencil size={16} />
                  </IconButton>
                  <IconButton label={`Delete ${b.title}`} onClick={() => setDeleting(b)}>
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <BookForm open={form !== null} book={form === 'new' ? null : form} onClose={() => setForm(null)} />
      <LogPages book={logging} onClose={() => setLogging(null)} />
      <Confirm
        open={!!deleting}
        title="Delete book?"
        message={deleting ? `“${deleting.title}” and its reading logs will be removed.` : ''}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const b = deleting
          if (b)
            update((d) => ({
              ...d,
              books: d.books.filter((x) => x.id !== b.id),
              readingLogs: d.readingLogs.filter((l) => l.bookId !== b.id),
            }))
          setDeleting(null)
        }}
      />
    </div>
  )
}

function BookForm({ open, book, onClose }: { open: boolean; book: Book | null; onClose: () => void }) {
  const { update } = useStore()
  const init = (b: Book | null): Form => ({
    title: b?.title ?? '',
    author: b?.author ?? '',
    totalPages: b?.totalPages ? String(b.totalPages) : '',
    currentPage: String(b?.currentPage ?? 0),
    weeks: String(b?.weeks ?? 3),
    startDate: b?.startDate ?? todayStr(),
    notes: b?.notes ?? '',
    status: b?.status ?? 'queued',
  })
  const [f, setF] = useState<Form>(init(book))
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [key, setKey] = useState('')
  const k = open ? (book?.id ?? 'new') : ''
  if (k !== key) {
    setKey(k)
    if (open) {
      setF(init(book))
      setErrs({})
    }
  }
  const set = <K extends keyof Form>(n: K, v: Form[K]) => setF((p) => ({ ...p, [n]: v }))

  function save() {
    const e: Record<string, string> = {}
    if (!f.title.trim()) e.title = 'Title is required.'
    const total = f.totalPages === '' ? 0 : Number(f.totalPages)
    const cur = Number(f.currentPage || 0)
    const weeks = Number(f.weeks)
    if (!Number.isInteger(total) || total < 0 || total > 10000) e.totalPages = 'Use a whole number from 0 to 10000.'
    if (!Number.isInteger(cur) || cur < 0) e.currentPage = 'Use a whole number, 0 or more.'
    else if (total && cur > total) e.currentPage = 'Current page can’t exceed total pages.'
    if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) e.weeks = 'Weeks must be 1–52.'
    if (!isValidDate(f.startDate)) e.startDate = 'Choose a valid start date.'
    setErrs(e)
    if (Object.keys(e).length) return
    const status = f.status
    const next: Book = {
      id: book?.id ?? uid(),
      title: f.title.trim(),
      author: f.author.trim(),
      totalPages: total,
      currentPage: cur,
      weeks,
      startDate: f.startDate,
      status,
      notes: f.notes.trim(),
    }
    update((d) => {
      let books = book ? d.books.map((b) => (b.id === book.id ? next : b)) : [...d.books, next]
      if (status === 'reading') books = books.map((b) => (b.id !== next.id && b.status === 'reading' ? { ...b, status: 'queued' as const } : b))
      return { ...d, books }
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={book ? 'Edit book' : 'Add book'}
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1" variant="primary" onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <Field label="Title" error={errs.title}>
        <Input value={f.title} onChange={(e) => set('title', e.target.value)} maxLength={140} />
      </Field>
      <Field label="Author">
        <Input value={f.author} onChange={(e) => set('author', e.target.value)} maxLength={100} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Total pages" error={errs.totalPages}>
          <Input type="number" inputMode="numeric" value={f.totalPages} onChange={(e) => set('totalPages', e.target.value)} />
        </Field>
        <Field label="Current page" error={errs.currentPage}>
          <Input type="number" inputMode="numeric" value={f.currentPage} onChange={(e) => set('currentPage', e.target.value)} />
        </Field>
        <Field label="Weeks planned" error={errs.weeks}>
          <Input type="number" inputMode="numeric" value={f.weeks} onChange={(e) => set('weeks', e.target.value)} />
        </Field>
        <Field label="Start date" error={errs.startDate}>
          <Input type="date" value={f.startDate} onChange={(e) => set('startDate', e.target.value)} />
        </Field>
      </div>
      <Field label="Status">
        <Select value={f.status} onChange={(e) => set('status', e.target.value as Book['status'])}>
          <option value="queued">Queued</option>
          <option value="reading">Reading</option>
          <option value="finished">Finished</option>
        </Select>
      </Field>
      <Field label="Notes">
        <Textarea value={f.notes} onChange={(e) => set('notes', e.target.value)} maxLength={3000} />
      </Field>
    </Modal>
  )
}

function LogPages({ book, onClose }: { book: Book | null; onClose: () => void }) {
  const { update } = useStore()
  const [mode, setMode] = useState<'pages' | 'page'>('pages')
  const [val, setVal] = useState('')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [key, setKey] = useState('')
  if ((book?.id ?? '') !== key) {
    setKey(book?.id ?? '')
    setVal('')
    setNote('')
    setErr('')
    setMode('pages')
  }

  function save() {
    if (!book) return
    const n = Number(val)
    if (!Number.isInteger(n) || n < 0) return setErr('Enter a whole number.')
    const newPage = mode === 'pages' ? book.currentPage + n : n
    if (mode === 'page' && n < book.currentPage) return setErr(`That’s before your current page (${book.currentPage}).`)
    if (book.totalPages && newPage > book.totalPages) return setErr(`That goes past the last page (${book.totalPages}).`)
    const pages = newPage - book.currentPage
    if (pages === 0) return setErr('Nothing to log — the page didn’t move.')
    update((d) => ({
      ...d,
      books: d.books.map((b) =>
        b.id === book.id
          ? { ...b, currentPage: newPage, status: b.totalPages && newPage >= b.totalPages ? 'finished' : b.status === 'queued' ? 'reading' : b.status }
          : b.status === 'reading' && book.status === 'queued'
            ? { ...b, status: 'queued' }
            : b,
      ),
      readingLogs: [...d.readingLogs, { id: uid(), date: todayStr(), bookId: book.id, pages, note: note.trim() }],
    }))
    onClose()
  }

  return (
    <Modal
      open={!!book}
      onClose={onClose}
      title={book ? `Log reading: ${book.title}` : ''}
      footer={
        <Button variant="primary" className="w-full" onClick={save}>
          Save
        </Button>
      }
    >
      <Field label="Log by">
        <Select value={mode} onChange={(e) => setMode(e.target.value as 'pages' | 'page')}>
          <option value="pages">Pages read today</option>
          <option value="page">Page I’m on now</option>
        </Select>
      </Field>
      <Field label={mode === 'pages' ? 'Pages read' : 'Current page'} error={err}>
        <Input type="number" inputMode="numeric" value={val} onChange={(e) => setVal(e.target.value)} autoFocus />
      </Field>
      <Field label="Note (optional)">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </Field>
    </Modal>
  )
}
