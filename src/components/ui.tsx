import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Check, X } from 'lucide-react'

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(' ')
}

export function Card({
  children,
  className,
  onClick,
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      className={cx('prime-card rounded-[3px] border border-line bg-surface p-4', onClick && 'cursor-pointer', className)}
    >
      {children}
    </div>
  )
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-display text-[17px] font-bold tracking-wide text-fg">
        <span aria-hidden className="inline-block h-3.5 w-1 -skew-x-[18deg] bg-accent" />
        {children}
      </h2>
      {right}
    </div>
  )
}

type BtnVariant = 'primary' | 'ghost' | 'outline' | 'danger'
export function Button({
  variant = 'outline',
  size = 'md',
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' }) {
  const v: Record<BtnVariant, string> = {
    primary: 'cut btn-sweep bg-accent text-accent-fg font-semibold hover:brightness-110',
    ghost: 'text-muted hover:text-fg hover:bg-surface2',
    outline: 'border border-line text-fg hover:border-accent/60 hover:bg-accent-soft',
    danger: 'border border-danger/60 text-danger hover:bg-danger/10',
  }
  return (
    <button
      type="button"
      {...p}
      className={cx(
        'press inline-flex items-center justify-center gap-1.5 rounded-[3px]',
        size === 'sm' ? 'min-h-9 px-3 text-sm' : 'min-h-11 px-4 text-sm',
        v[variant],
        className,
      )}
    />
  )
}

export function IconButton({
  label,
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...p}
      className={cx(
        'press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] text-muted hover:bg-surface2 hover:text-accent',
        className,
      )}
    />
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-9 shrink-0 items-center justify-center"
    >
      <span
        className={cx(
          'relative flex h-6 w-6 items-center justify-center transition-colors',
          checked ? 'cut-sm bg-accent text-accent-fg' : 'rounded-[2px] border border-muted/60 bg-transparent',
        )}
      >
        {checked && <Check size={15} strokeWidth={3} />}
        {checked && <span aria-hidden className="slash-burst" />}
      </span>
    </button>
  )
}

export function Chip({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode
  tone?: 'default' | 'accent' | 'danger' | 'warn'
  className?: string
}) {
  const t = {
    default: 'border-line text-muted',
    accent: 'border-accent/40 bg-accent-soft text-accent',
    danger: 'border-danger/40 text-danger',
    warn: 'border-warn/40 text-warn',
  }[tone]
  return (
    <span className={cx('inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[11px]', t, className)}>
      {children}
    </span>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  className?: string
}) {
  return (
    <div
      role="tablist"
      className={cx('scroll-hide flex gap-1 overflow-x-auto rounded-[3px] border border-line bg-surface p-1', className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'press min-h-9 flex-1 whitespace-nowrap px-3 text-sm',
            value === o.value ? 'slant bg-accent font-semibold text-accent-fg' : 'text-muted hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="rounded-[3px] border border-dashed border-line px-4 py-8 text-center">
      <p className="text-sm text-fg">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-xs text-xs text-muted">{hint}</p>}
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  )
}

export function Bar({ value, className }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cx('h-1.5 w-full overflow-hidden rounded-[1px] bg-surface2', className)}
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${v}%`, clipPath: v > 0 && v < 100 ? 'polygon(0 0,100% 0,calc(100% - 4px) 100%,0 100%)' : undefined }} />
    </div>
  )
}

export function Ring({ value, size = 84, label }: { value: number; size?: number; label?: string }) {
  const stroke = 6
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(100, value))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="butt"
          strokeDasharray={c}
          strokeDashoffset={c - (c * v) / 100}
          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
        />
      </svg>
      <div className="num absolute inset-0 flex items-center justify-center text-2xl">
        {Math.round(v)}%
      </div>
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  const id = useId()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="anim-fade absolute inset-0 bg-black/60" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="anim-sheet relative flex max-h-[92dvh] w-full flex-col rounded-t-md border border-line border-t-accent bg-surface sm:max-w-lg sm:rounded-[4px]"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h3 id={id} className="font-display text-xl font-bold tracking-wide">
            {title}
          </h3>
          <IconButton label="Close" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function Confirm({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
  danger = true,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="flex-1" variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="py-2 text-sm text-muted">{message}</p>
    </Modal>
  )
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-xs text-danger">
          {error}
        </span>
      )}
    </label>
  )
}

const inputCls =
  'w-full rounded-[3px] border border-line bg-bg px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]'

export function Input(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cx(inputCls, p.className)} />
}
export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...p} className={cx(inputCls, 'resize-y', p.className)} />
}
export function Select(p: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cx(inputCls, 'min-h-11', p.className)} />
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h1 className="display text-[40px] text-fg">{title}<span className="text-accent">.</span></h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}
