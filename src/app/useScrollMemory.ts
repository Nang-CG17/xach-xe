import { useLayoutEffect } from 'react'
import { NavigationType, useLocation, useNavigationType } from 'react-router-dom'

/** Chỗ đang cuộn tới của từng trang đã mở trong phiên này. */
const seen = new Map<string, number>()

/** Mở trang mới thì bắt đầu từ đầu trang, quay lại thì về đúng chỗ đang xem dở. */
export function useScrollMemory(): void {
  const { key } = useLocation()
  const type = useNavigationType()
  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual'
    window.scrollTo(0, type === NavigationType.Pop ? (seen.get(key) ?? 0) : 0)
    const save = () => seen.set(key, window.scrollY)
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [key, type])
}
