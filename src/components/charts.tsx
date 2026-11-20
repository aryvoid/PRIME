import { cx } from './ui'

export interface BarDatum {
  label: string
  /** null = no data for this period (rendered as an empty slot, never as 0). */
  value: number | null
  title?: string
}

/** Simple accessible bar chart. `max` defaults to the largest value (or 100 for percentages). */
export function BarChart({
  data,
  max,
  height = 96,
  unit = '',
  className,
}: {
  data: BarDatum[]
  max?: number
  height?: number
  unit?: string
  className?: string
}) {
  const top = max ?? Math.max(1, ...data.map((d) => d.value ?? 0))
  return (
    <div className={className}>
      <div className="flex items-end gap-1.5" style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${d.value === null ? 'no data' : d.value + unit}`).join(', ')}>
        {data.map((d, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end" title={d.title ?? `${d.label}: ${d.value === null ? 'no data' : d.value + unit}`}>
            {d.value === null ? (
              <div className="h-[3px] rounded-full bg-line" />
            ) : (
              <div
                className={cx('rounded-t-md bg-accent transition-[height] duration-300', d.value === 0 && 'bg-line')}
                style={{ height: d.value === 0 ? 3 : `${Math.max(4, (d.value / top) * 100)}%` }}
              />
            )}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex-1 truncate text-center text-[10px] text-muted">
            {d.label}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Calendar-style heat strip: one cell per day, 7 rows (Mon–Sun) × N weeks. */
export function ActivityGrid({ days, active }: { days: string[]; active: Set<string> }) {
  const weeks: string[][] = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  return (
    <div className="flex gap-1" role="img" aria-label={`Activity on ${days.filter((d) => active.has(d)).length} of ${days.length} days`}>
      {weeks.map((w, i) => (
        <div key={i} className="flex flex-1 flex-col gap-1">
          {w.map((d) => (
            <div key={d} title={d} className={cx('h-6 rounded-[5px]', active.has(d) ? 'bg-accent' : 'bg-surface2')} />
          ))}
        </div>
      ))}
    </div>
  )
}
