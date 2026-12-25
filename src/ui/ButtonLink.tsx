import type { AnchorHTMLAttributes } from 'react'
import { BUTTON_BASE, BUTTON_STYLE, type ButtonVariant } from './Button'

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant
}

/** Link ra ngoài trông như nút. Mở tab mới để không mất lịch trình đang xem. */
export function ButtonLink({ variant = 'primary', className = '', ...rest }: Props) {
  return (
    <a target="_blank" rel="noreferrer" className={`${BUTTON_BASE} ${BUTTON_STYLE[variant]} ${className}`} {...rest} />
  )
}
