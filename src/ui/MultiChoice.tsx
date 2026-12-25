interface Props<T extends string> {
  legend: string
  choices: readonly { value: T; label: string }[]
  values: T[]
  onChange: (values: T[]) => void
}

/** Nhóm chọn nhiều, có thể không chọn gì. */
export function MultiChoice<T extends string>({ legend, choices, values, onChange }: Props<T>) {
  const toggle = (v: T) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v])
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map(({ value, label }) => (
          <label
            key={value}
            className="press flex min-h-12 cursor-pointer items-center rounded-full border-2 border-line-strong bg-surface px-4 font-medium select-none has-checked:border-ink has-checked:bg-ink has-checked:font-semibold has-checked:text-bg has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-deep"
          >
            <input
              type="checkbox"
              checked={values.includes(value)}
              onChange={() => toggle(value)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
