import { useEffect, useState } from 'react'
import { CloudDownload, CloudUpload } from 'lucide-react'
import { Button, Input } from './ui'
import { useStore } from '../lib/store'
import { validateImport } from '../lib/validate'
import { cloudConfigured, getCode, isAuto, pullBackup, pushBackup, setAuto, setCode } from '../lib/cloud'
import type { AppData } from '../types'

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString() : '')

export function CloudBackup() {
  const { data, replaceAll } = useStore()
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [code, setCodeState] = useState(getCode())
  const [auto, setAutoState] = useState(isAuto())
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [pending, setPending] = useState<{ data: AppData; summary: string; at?: string; version: 'main' | 'prev' } | null>(null)

  useEffect(() => {
    void cloudConfigured().then(setConfigured)
  }, [])

  if (configured === false)
    return (
      <p className="text-sm text-muted">
        Cloud backup is not set up on the server yet (needs <code className="text-fg">SUPABASE_URL</code>, <code className="text-fg">SUPABASE_SERVICE_ROLE_KEY</code> and{' '}
        <code className="text-fg">BYTE_ACCESS_CODE</code>). Until then your data stays only in this browser — use Export JSON.
      </p>
    )
  if (configured === null) return <p className="text-sm text-muted">Checking cloud backup…</p>

  const needCode = () => {
    if (!code.trim()) {
      setErr('Enter your access code first.')
      return true
    }
    setCode(code.trim())
    return false
  }

  async function backup() {
    setMsg('')
    setErr('')
    if (needCode()) return
    setBusy(true)
    const r = await pushBackup(data)
    setBusy(false)
    if (r.ok) setMsg(`Backed up ${fmt(r.updatedAt)}.`)
    else setErr(r.error)
  }

  async function fetchCloud(version: 'main' | 'prev') {
    setMsg('')
    setErr('')
    setPending(null)
    if (needCode()) return
    setBusy(true)
    const r = await pullBackup(version)
    setBusy(false)
    if (!r.ok) return setErr(r.error)
    if (r.empty || !r.data) return setErr(version === 'prev' ? 'No previous version saved yet.' : 'No cloud backup yet. Tap "Back up now" first.')
    const v = validateImport(r.data)
    if (!v.ok) return setErr('The cloud copy could not be read.')
    setPending({ data: v.data, summary: v.summary, at: r.updatedAt, version })
  }

  function toggleAuto(on: boolean) {
    setErr('')
    if (on && needCode()) return
    setAuto(on)
    setAutoState(on)
  }

  return (
    <div className="space-y-3">
      <Input type="password" aria-label="Access code for cloud backup" placeholder="Access code" value={code} onChange={(e) => setCodeState(e.target.value)} autoComplete="off" />
      <div className="flex flex-wrap gap-2">
        <Button onClick={backup} disabled={busy}>
          <CloudUpload size={16} /> Back up now
        </Button>
        <Button onClick={() => fetchCloud('main')} disabled={busy}>
          <CloudDownload size={16} /> Restore from cloud
        </Button>
        <Button variant="ghost" onClick={() => fetchCloud('prev')} disabled={busy}>
          Previous version
        </Button>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={auto} onChange={(e) => toggleAuto(e.target.checked)} />
        <span>
          Auto-backup a few seconds after changes
          <span className="block text-[11px] text-muted">Turn on only on the device that has your latest data. On a new device, restore first.</span>
        </span>
      </label>
      {msg && (
        <p role="status" className="text-xs text-accent">
          {msg}
        </p>
      )}
      {err && (
        <p role="alert" className="text-xs text-danger">
          {err}
        </p>
      )}
      {pending && (
        <div className="rounded-xl border border-line p-3 text-sm">
          <p>
            Cloud copy{pending.version === 'prev' ? ' (previous version)' : ''} from {fmt(pending.at)}: {pending.summary}
          </p>
          <p className="mt-1 text-[11px] text-muted">Restoring replaces the data in this browser. Back up first if this device has newer data.</p>
          <div className="mt-2 flex gap-2">
            <Button
              onClick={() => {
                replaceAll(pending.data)
                setPending(null)
                setMsg('Restored from cloud.')
              }}
            >
              Replace local data
            </Button>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
