import { Star } from 'lucide-react'
import { useId } from 'react'

const WORDS = ['Dở', 'Tạm', 'Ổn', 'Thích', 'Mê luôn']

interface Props {
  legend: string
  /** 0 là chưa chấm. */
  value: number
  onChange: (value: number) => void
  error?: string
}

/** Chấm 1 đến 5 sao. Radio thật nên phím mũi tên và trình đọc màn hình dùng được. */
export function Stars({ legend, value, onChange, error }: Props) {
  const name = useId()
  return (
    <fieldset aria-describedby={error ? `${name}-loi` : undefined}>
      <legend className="font-semibold">
        {legend}
        <span aria-hidden="true" className="ml-2 text-ink-soft">
          {WORDS[value - 1] ?? ''}
        </span>
      </legend>
      <div className="-mx-2 flex max-w-72 justify-between">
        {WORDS.map((word, i) => (
          <label
            key={word}
            className="press flex size-12 cursor-pointer items-center justify-center rounded-control has-focus-visible:outline-3 has-focus-visible:outline-brand-deep"
          >
            <input
              type="radio"
              name={name}
              checked={value === i + 1}
              aria-invalid={error ? true : undefined}
              onChange={() => onChange(i + 1)}
              className="sr-only"
            />
            <Star size={32} aria-hidden="true" className={i < value ? 'fill-sun text-on-sun' : 'text-line-strong'} />
            <span className="sr-only">
              {i + 1} sao, {word}
            </span>
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${name}-loi`} className="text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}

/** Số sao đã chấm, chỉ để đọc. */
export function StarRow({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} sao`} className="inline-flex">
      {WORDS.map((word, i) => (
        <Star
          key={word}
          size={18}
          aria-hidden="true"
          className={i < value ? 'fill-sun text-on-sun' : 'text-line-strong'}
        />
      ))}
    </span>
  )
}
