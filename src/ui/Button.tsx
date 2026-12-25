import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary'

const STYLE: Record<Variant, string> = {
  primary: 'h-14 w-full bg-brand text-lead font-semibold text-on-brand',
  secondary: 'min-h-12 border-2 border-line-strong bg-surface font-semibold text-ink',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'primary', type = 'button', className = '', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`press inline-flex items-center justify-center gap-2 rounded-control px-4 disabled:opacity-60 ${STYLE[variant]} ${className}`}
      {...rest}
    />
  )
}
