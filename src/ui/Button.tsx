import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary'

export const BUTTON_BASE =
  'press inline-flex items-center justify-center gap-2 rounded-control px-4 text-center disabled:opacity-60'

export const BUTTON_STYLE: Record<ButtonVariant, string> = {
  primary: 'h-14 w-full bg-brand text-lead font-semibold text-on-brand',
  secondary: 'min-h-12 border-2 border-line-strong bg-surface font-semibold text-ink',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

export function Button({ variant = 'primary', type = 'button', className = '', ...rest }: Props) {
  return <button type={type} className={`${BUTTON_BASE} ${BUTTON_STYLE[variant]} ${className}`} {...rest} />
}
