import { useRef, useState } from 'react'
import { Download, Smartphone, Upload } from 'lucide-react'
import { Button, Card, Field, Input, Modal, PageHeader, SectionTitle, Segmented, cx } from '../components/ui'
import { useStore } from '../lib/store'
import { validateImport } from '../lib/validate'
import { isValidTime, todayStr } from '../lib/date'
import { useInstall } from '../lib/pwa'
import { CloudBackup } from '../components/CloudBackup'
import { RoutineEditor } from '../features/fitness/Grooming'
import { PlanTab } from '../features/fitness/PlanEditor'
import type { AppData } from '../types'

export function SettingsPage() {
  const { data, update, replaceAll, resetAll, saveState, storageMode, persisted } = useStore()
  const install = useInstall()
  const [name, setName] = useState(data.profile.name)
  const [nameErr, setNameErr] = useState('')
  const [nameSaved, setNameSaved] = useState(false)
  const [importState, setImportState] = useState<{ ok: true; data: AppData; summary: string } | { ok: false; errors: string[] } | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState('')
  const [notifMsg, setNotifMsg] = useState('')
  const [showPlan, setShowPlan] = useState(false)
  const [showRoutines, setShowRoutines] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function saveName() {
    const n = name.trim()
    if (n.length > 40) return setNameErr('Keep your name under 40 characters.')
    setNameErr('')
    update((d) => ({ ...d, profile: { ...d.profile, name: n } }))
    setNameSaved(true)
    window.setTimeout(() => setNameSaved(false), 2000)
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `prime-backup-${todayStr()}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 20 * 1024 * 1024) return setImportState({ ok: false, errors: ['File is larger than 20 MB.'] })
    try {
      const raw = JSON.parse(await file.text())
      setImportState(validateImport(raw))
    } catch {
      setImportState({ ok: false, errors: ['That file is not valid JSON.'] })
    }
  }

  async function toggleNotif(key: 'notifyTasks' | 'notifyReflection', on: boolean) {
    setNotifMsg('')
    if (on) {
      if (typeof Notification === 'undefined') return setNotifMsg('This browser does not support notifications.')
      let perm = Notification.permission
      if (perm === 'default') perm = await Notification.requestPermission()
      if (perm !== 'granted') return setNotifMsg('Notifications are blocked. Allow them in your browser’s site settings, then try again.')
    }
    update((d) => ({ ...d, settings: { ...d.settings, [key]: on } }))
  }

  return (
    <div>
      <PageHeader title="Settings" />

      <section>
        <SectionTitle>Profile</SectionTitle>
        <Card>
          <Field label="Display name" error={nameErr}>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="What should PRIME call you?" />
          </Field>
          <div className="flex items-center gap-3">
            <Button variant="primary" onClick={saveName}>
              Save name
            </Button>
            <span className="text-xs text-muted" aria-live="polite">
              {nameSaved && 'Saved'}
            </span>
          </div>
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Appearance</SectionTitle>
        <Segmented
          value={data.settings.theme}
          onChange={(t) => update((d) => ({ ...d, settings: { ...d.settings, theme: t } }))}
          options={[
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </section>

      <section className="mt-6">
        <SectionTitle>Notifications</SectionTitle>
        <Card>
          <Toggle label="Task reminders" hint="At each task’s time (tasks with a time set)." checked={data.settings.notifyTasks} onChange={(v) => void toggleNotif('notifyTasks', v)} />
          <Toggle label="Daily reflection reminder" checked={data.settings.notifyReflection} onChange={(v) => void toggleNotif('notifyReflection', v)} />
          <Field label="Reflection reminder time">
            <Input
              type="time"
              value={data.settings.reflectionTime}
              onChange={(e) => isValidTime(e.target.value) && update((d) => ({ ...d, settings: { ...d.settings, reflectionTime: e.target.value } }))}
            />
          </Field>
          {notifMsg && (
            <p role="alert" className="text-xs text-danger">
              {notifMsg}
            </p>
          )}
          <p className="mt-1 text-[11px] text-muted">
            Limitation: PRIME has no push server, so reminders only fire while the app is open or still running in the background. A closed app can’t notify you.
          </p>
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Customize</SectionTitle>
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-sm">Grooming routines</span>
            <Button size="sm" onClick={() => setShowRoutines((s) => !s)}>
              {showRoutines ? 'Hide' : 'Edit'}
            </Button>
          </div>
          {showRoutines && (
            <div className="mt-3 border-t border-line pt-3">
              <RoutineEditor />
            </div>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <span className="text-sm">Weekly workout schedule &amp; exercises</span>
            <Button size="sm" onClick={() => setShowPlan((s) => !s)}>
              {showPlan ? 'Hide' : 'Edit'}
            </Button>
          </div>
          {showPlan && (
            <div className="mt-3 border-t border-line pt-3">
              <PlanTab />
            </div>
          )}
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Install on your phone</SectionTitle>
        <Card>
          <div className="flex items-start gap-3">
            <Smartphone size={20} className="mt-0.5 text-accent" />
            <div className="text-sm">
              {install.installed ? (
                <p>PRIME is installed and running as an app.</p>
              ) : install.canInstall ? (
                <>
                  <p>Install PRIME to your home screen for a full-screen, offline-ready app.</p>
                  <Button variant="primary" className="mt-2" onClick={() => void install.install()}>
                    Install app
                  </Button>
                </>
              ) : (
                <div className="text-muted">
                  <p className="text-fg">Android (Chrome)</p>
                  <p>Open this site over HTTPS, tap ⋮ → “Install app” (or “Add to Home screen”), then launch PRIME from the home screen.</p>
                  <p className="mt-2 text-fg">iPhone (Safari)</p>
                  <p>Tap Share → “Add to Home Screen”.</p>
                </div>
              )}
            </div>
          </div>
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Your data</SectionTitle>
        <Card>
          <div className="space-y-2 text-sm text-muted">
            <p>
              <span className="text-fg">Where it lives:</span> in this browser on this device ({storageMode === 'indexeddb' ? 'IndexedDB' : 'localStorage fallback'}). It saves automatically
              ({saveState === 'saving' ? 'saving…' : saveState === 'error' ? 'last save failed' : 'up to date'}).
            </p>
            <p>
              <span className="text-fg">Cloud backup:</span> optional, below. It is a private Supabase backup protected by your access code, not live sync — another device starts empty until you restore.
            </p>
            <p>
              <span className="text-fg">If browser data is cleared</span> (or the app is uninstalled and site data removed), your PRIME data is erased. Export backups regularly.
              {persisted ? ' This browser granted persistent storage, which makes accidental eviction unlikely.' : ' Persistent storage was not granted, so the browser may evict data when space is low.'}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={exportData}>
              <Download size={16} /> Export JSON
            </Button>
            <Button onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> Import JSON
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Import backup file" />
          </div>
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Cloud backup</SectionTitle>
        <Card>
          <CloudBackup />
        </Card>
      </section>

      <section className="mt-6 mb-4">
        <SectionTitle>Danger zone</SectionTitle>
        <Card className="border-danger/30">
          <p className="text-sm text-muted">Deletes every task, log, note and setting on this device and restores the starter plan. Export a backup first.</p>
          <Button variant="danger" className="mt-3" onClick={() => setResetOpen(true)}>
            Reset all data
          </Button>
        </Card>
      </section>

      <Modal
        open={importState !== null}
        onClose={() => setImportState(null)}
        title={importState?.ok ? 'Import backup?' : 'Can’t import this file'}
        footer={
          importState?.ok ? (
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => setImportState(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                variant="primary"
                onClick={() => {
                  replaceAll(importState.data)
                  setName(importState.data.profile.name)
                  setImportState(null)
                }}
              >
                Replace my data
              </Button>
            </div>
          ) : (
            <Button className="w-full" onClick={() => setImportState(null)}>
              Close
            </Button>
          )
        }
      >
        {importState?.ok ? (
          <p className="py-2 text-sm text-muted">
            The file is valid and contains: {importState.summary}. Importing <span className="text-fg">replaces</span> everything currently in PRIME.
          </p>
        ) : (
          <ul className="list-disc space-y-1 py-2 pl-5 text-sm text-danger">
            {importState?.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
      </Modal>

      <Modal
        open={resetOpen}
        onClose={() => {
          setResetOpen(false)
          setResetText('')
        }}
        title="Reset all data?"
        footer={
          <div className="flex gap-2">
            <Button
              className="flex-1"
              onClick={() => {
                setResetOpen(false)
                setResetText('')
              }}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              variant="danger"
              disabled={resetText !== 'RESET'}
              onClick={() =>
                void resetAll().then(() => {
                  setName('')
                  setResetOpen(false)
                  setResetText('')
                })
              }
            >
              Delete everything
            </Button>
          </div>
        }
      >
        <p className="py-2 text-sm text-muted">
          This permanently deletes all PRIME data on this device. Type <strong className="text-danger">RESET</strong> to enable the delete button.
        </p>
        <Input value={resetText} onChange={(e) => setResetText(e.target.value)} aria-label="Type RESET to confirm" autoCapitalize="characters" />
      </Modal>
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
      <div>
        <div className="text-sm">{label}</div>
        {hint && <div className="text-xs text-muted">{hint}</div>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx('relative h-7 w-12 shrink-0 rounded-full border transition-colors', checked ? 'border-accent bg-accent' : 'border-line bg-surface2')}
      >
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full transition-all', checked ? 'left-6 bg-accent-fg' : 'left-0.5 bg-muted')} />
      </button>
    </div>
  )
}
