import { type InputHTMLAttributes, useId } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  /** Dòng giải thích dưới nhãn. */
  hint?: string
  /** Lời nhắc khi điền chưa đúng. */
  error?: string
}

/** Ô nhập một dòng, có nhãn luôn hiện và chỗ cho lời nhắc. */
export function TextField({ label, hint, error, ...rest }: Props) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold">
        {label}
      </label>
      {hint ? <p className="-mt-1 mb-2 text-ink-soft">{hint}</p> : null}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-loi` : undefined}
        autoComplete="off"
        className="h-12 w-full rounded-control border-2 border-line-strong bg-surface px-3 placeholder:text-ink-soft aria-invalid:border-danger"
        {...rest}
      />
      {error ? (
        <p id={`${id}-loi`} className="mt-1 text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
