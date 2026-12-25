import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'

export interface Choice<T extends string> {
  value: T
  label: string
  /** Dòng phụ nhỏ dưới nhãn, ví dụ ngày tháng. */
  sub?: string
  icon?: LucideIcon
}

interface Props<T extends string> {
  legend: string
  choices: readonly Choice<T>[]
  value: T
  onChange: (value: T) => void
  columns?: 2 | 3 | 4
}

const COLUMNS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }

/** Nhóm chọn một. Dùng radio thật nên bàn phím và trình đọc màn hình chạy sẵn. */
export function ChoiceGroup<T extends string>({ legend, choices, value, onChange, columns = 2 }: Props<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className={`grid gap-2 ${COLUMNS[columns]}`}>
        {choices.map(({ value: v, label, sub, icon: Icon }) => (
          <label
            key={v}
            className={`${columns > 2 && Icon ? 'flex-col' : 'flex-wrap'} press flex min-h-12 cursor-pointer content-center items-center justify-center gap-x-2 gap-y-1 rounded-control border-2 border-line-strong bg-surface px-2 py-2 text-center font-medium select-none has-checked:border-ink has-checked:bg-ink has-checked:font-semibold has-checked:text-bg has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-deep`}
          >
            <input
              type="radio"
              name={name}
              value={v}
              checked={v === value}
              onChange={() => onChange(v)}
              className="sr-only"
            />
            {Icon ? <Icon size={20} aria-hidden="true" className="shrink-0" /> : null}
            {label}
            {sub ? <span className="w-full text-small font-normal tabular-nums">{sub}</span> : null}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
