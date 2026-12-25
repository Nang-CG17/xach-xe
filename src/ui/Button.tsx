import type { ButtonHTMLAttributes, Ref } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'danger'

export const BUTTON_BASE =
  'press inline-flex items-center justify-center gap-2 rounded-control px-4 text-center disabled:opacity-60 [&>svg]:shrink-0'

export const BUTTON_STYLE: Record<ButtonVariant, string> = {
  primary: 'min-h-14 w-full py-2 bg-brand text-lead font-semibold text-on-brand',
  secondary: 'min-h-12 border-2 border-line-strong bg-surface font-semibold text-ink',
  danger: 'min-h-12 border-2 border-danger bg-surface font-semibold text-danger',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  ref?: Ref<HTMLButtonElement>
}

export function Button({ variant = 'primary', type = 'button', className = '', ...rest }: Props) {
  return <button type={type} className={`${BUTTON_BASE} ${BUTTON_STYLE[variant]} ${className}`} {...rest} />
}
