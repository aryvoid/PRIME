import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bot, Copy, ExternalLink, Loader2, RotateCcw, Send, Trash2 } from 'lucide-react'
import { Button, Card, Chip, Confirm, Input, PageHeader, Segmented, Textarea, cx } from '../components/ui'
import { useStore } from '../lib/store'
import { uid } from '../lib/id'
import { buildSummary } from '../lib/summary'
import { useOnline } from '../lib/pwa'

type Status = { state: 'checking' } | { state: 'live'; provider: string; needsCode: boolean } | { state: 'off'; reason: string }

const QUICK = [
  'What should I prioritise today?',
  'Review my last 7 days honestly.',
  'Explain today’s workout and how to do it safely.',
  'Give me a 10-minute memory exercise.',
  'Where do my plans and my actual execution disagree?',
]

const lsGet = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const lsSet = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* ignore */
  }
}

export function BytePage() {
  const { data } = useStore()
  const online = useOnline()
  const [status, setStatus] = useState<Status>({ state: 'checking' })
  const [tab, setTab] = useState<'chat' | 'chatgpt'>('chat')

  const check = useCallback(async () => {
    setStatus({ state: 'checking' })
    try {
      const r = await fetch('/api/chat', { headers: { accept: 'application/json' } })
      const ct = r.headers.get('content-type') ?? ''
      if (!r.ok || !ct.includes('application/json')) throw new Error('no api')
      const j = (await r.json()) as { configured?: boolean; provider?: string; needsCode?: boolean }
      if (j.configured) setStatus({ state: 'live', provider: j.provider ?? 'ai', needsCode: !!j.needsCode })
      else setStatus({ state: 'off', reason: 'No API key is configured on the server.' })
    } catch {
      setStatus({
        state: 'off',
        reason: online ? 'The Byte backend isn’t reachable (it only exists when deployed to Vercel or run with the dev server).' : 'You’re offline.',
      })
    }
  }, [online])

  useEffect(() => {
    void check()
  }, [check])

  useEffect(() => {
    if (status.state === 'off') setTab('chatgpt')
    if (status.state === 'live') setTab('chat')
  }, [status.state])

  return (
    <div>
      <PageHeader
        title="Talk to Byte"
        subtitle="Your coaching assistant for PRIME"
        right={
          status.state === 'live' ? (
            <Chip tone="accent">Live · {status.provider}</Chip>
          ) : status.state === 'checking' ? (
            <Chip>Checking…</Chip>
          ) : (
            <Chip>Fallback mode</Chip>
          )
        }
      />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'chat', label: 'Chat with Byte' },
          { value: 'chatgpt', label: 'Use ChatGPT' },
        ]}
      />
      <div className="mt-4">
        {tab === 'chat' ? (
          status.state === 'live' ? (
            <Chat needsCode={status.needsCode} />
          ) : (
            <Card>
              <div className="flex items-center gap-2 text-sm font-medium">
                <Bot size={16} /> {status.state === 'checking' ? 'Checking for the Byte backend…' : 'Live Byte isn’t available'}
              </div>
              {status.state === 'off' && (
                <>
                  <p className="mt-2 text-sm text-muted">{status.reason}</p>
                  <p className="mt-2 text-sm text-muted">
                    To enable it, add <code className="text-fg">NVIDIA_API_KEY</code>, <code className="text-fg">ANTHROPIC_API_KEY</code> or <code className="text-fg">OPENAI_API_KEY</code> as a server environment
                    variable (see the README). Until then, use the ChatGPT tab.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => void check()}>
                      <RotateCcw size={14} /> Check again
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => setTab('chatgpt')}>
                      Use ChatGPT
                    </Button>
                  </div>
                </>
              )}
            </Card>
          )
        ) : (
          <ChatGptFallback summary={buildSummary(data)} />
        )}
      </div>
    </div>
  )
}

function Chat({ needsCode }: { needsCode: boolean }) {
  const { data, update } = useStore()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [share, setShare] = useState(lsGet('prime-byte-share') !== '0')
  const [code, setCode] = useState(lsGet('prime-byte-code') ?? '')
  const [clearing, setClearing] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const chatRef = useRef(data.chat)
  chatRef.current = data.chat
  const dataRef = useRef(data)
  dataRef.current = data

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [data.chat.length, loading])

  const request = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const history = chatRef.current.slice(-20).map((m) => ({ role: m.role, content: m.content }))
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(code ? { 'x-byte-code': code } : {}) },
        body: JSON.stringify({ messages: history, summary: share ? buildSummary(dataRef.current) : '' }),
      })
      const j = (await r.json().catch(() => ({}))) as { reply?: string; error?: string }
      if (!r.ok || !j.reply) throw new Error(j.error || `Request failed (${r.status}).`)
      const reply = j.reply
      update((d) => ({ ...d, chat: [...d.chat, { id: uid(), role: 'assistant' as const, content: reply, at: new Date().toISOString() }].slice(-200) }))
    } catch (e) {
      setError(e instanceof TypeError ? 'Couldn’t reach Byte. Check your connection and retry.' : e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }, [code, share, update])

  function send(text: string) {
    const t = text.trim()
    if (!t || loading) return
    if (t.length > 4000) return setError('Message is too long (max 4000 characters).')
    if (needsCode && !code.trim()) return setError('Enter the access code first.')
    update((d) => ({ ...d, chat: [...d.chat, { id: uid(), role: 'user' as const, content: t, at: new Date().toISOString() }].slice(-200) }))
    chatRef.current = [...chatRef.current, { id: '', role: 'user', content: t, at: '' }]
    setInput('')
    void request()
  }

  const lastIsUser = data.chat.length > 0 && data.chat[data.chat.length - 1].role === 'user'

  return (
    <div>
      <Card className="mb-3">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-[var(--accent)]"
            checked={share}
            onChange={(e) => {
              setShare(e.target.checked)
              lsSet('prime-byte-share', e.target.checked ? '1' : '0')
            }}
          />
          <span>
            Share my PRIME snapshot with Byte
            <span className="block text-xs text-muted">
              {share
                ? 'Each message sends a text summary of today’s tasks, workout, reading, events and last-7-day stats to your server, which forwards it to the AI provider.'
                : 'Off: Byte only sees what you type and has no access to your PRIME data.'}
            </span>
          </span>
        </label>
        {needsCode && (
          <div className="mt-3">
            <Input
              type="password"
              placeholder="Access code"
              aria-label="Access code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value)
                lsSet('prime-byte-code', e.target.value)
              }}
            />
          </div>
        )}
      </Card>

      <div className="space-y-3" aria-live="polite">
        {data.chat.length === 0 && (
          <div className="rounded-[3px] border border-dashed border-line p-4">
            <p className="text-sm">Ask Byte anything about your plan. Try:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} onClick={() => send(q)} className="rounded-full border border-line px-3 py-1.5 text-left text-xs text-muted hover:text-fg">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {data.chat.map((m) => (
          <div key={m.id} className={cx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div
              className={cx(
                'max-w-[88%] whitespace-pre-wrap rounded-[3px] px-3.5 py-2.5 text-sm leading-relaxed',
                m.role === 'user' ? 'bg-accent text-accent-fg' : 'border border-line bg-surface',
              )}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted" role="status">
            <Loader2 size={14} className="animate-spin" /> Byte is thinking…
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-[3px] border border-danger/40 p-3 text-sm">
            <p className="text-danger">{error}</p>
            {lastIsUser && (
              <Button size="sm" className="mt-2" onClick={() => void request()} disabled={loading}>
                <RotateCcw size={14} /> Retry
              </Button>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="sticky bottom-20 mt-4 flex items-end gap-2 rounded-[3px] border border-line bg-surface p-2 md:bottom-4"
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
      >
        <Textarea
          rows={1}
          aria-label="Message Byte"
          className="!border-0 !bg-transparent"
          placeholder="Message Byte…"
          value={input}
          maxLength={4000}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send(input)
            }
          }}
        />
        <Button type="submit" variant="primary" aria-label="Send message" disabled={loading || !input.trim()}>
          <Send size={16} />
        </Button>
      </form>
      {data.chat.length > 0 && (
        <button className="mt-3 inline-flex items-center gap-1 text-xs text-muted hover:text-fg" onClick={() => setClearing(true)}>
          <Trash2 size={12} /> Clear conversation
        </button>
      )}
      <Confirm
        open={clearing}
        title="Clear conversation?"
        message="The saved chat history on this device will be deleted."
        confirmLabel="Clear"
        onCancel={() => setClearing(false)}
        onConfirm={() => {
          update((d) => ({ ...d, chat: [] }))
          setError('')
          setClearing(false)
        }}
      />
    </div>
  )
}

function ChatGptFallback({ summary }: { summary: string }) {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null)
  const prompt = useMemo(
    () =>
      `You are my personal coach inside my "PRIME" life-management system (NAGI = physical development, KIYOTAKA = mental development). Below is a snapshot of my real data, pasted by me. Use only this data, don't invent anything, be honest and concise, and never push extreme workouts or unrealistic productivity.\n\n${summary}\n\nMy question: `,
    [summary],
  )

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied('ok')
    } catch {
      const ta = document.getElementById('byte-summary') as HTMLTextAreaElement | null
      if (ta) {
        ta.select()
        try {
          setCopied(document.execCommand('copy') ? 'ok' : 'fail')
        } catch {
          setCopied('fail')
        }
      } else setCopied('fail')
    }
    window.setTimeout(() => setCopied(null), 3000)
  }

  return (
    <div className="space-y-3">
      <Card>
        <p className="text-sm">
          <strong>ChatGPT does not know your PRIME data.</strong> This app can’t send anything to it automatically. Copy the snapshot below, open ChatGPT, paste it, then
          ask your question.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => void copy()}>
            <Copy size={16} /> {copied === 'ok' ? 'Copied!' : 'Copy summary'}
          </Button>
          <Button onClick={() => window.open('https://chatgpt.com/', '_blank', 'noopener,noreferrer')}>
            <ExternalLink size={16} /> Open ChatGPT
          </Button>
        </div>
        {copied === 'fail' && (
          <p role="alert" className="mt-2 text-xs text-danger">
            Couldn’t copy automatically — select the text below and copy it manually.
          </p>
        )}
      </Card>
      <div>
        <div className="mb-1 text-xs text-muted">Snapshot built from your current data (read-only preview)</div>
        <Textarea id="byte-summary" readOnly rows={14} value={prompt} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
      </div>
    </div>
  )
}
