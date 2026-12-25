import { useLayoutEffect } from 'react'
import { NavigationType, useLocation, useNavigationType } from 'react-router-dom'

interface Mark {
  y: number
  /** Hàng đang nằm gần đầu màn hình và vị trí của nó, để chỉnh lại khi các hàng phía trên cao thấp khác lúc trước. */
  row: string | null
  top: number
}

/** Chỗ đang cuộn tới của từng trang đã mở trong phiên này. */
const seen = new Map<string, Mark>()

const rowOf = (el: Element): HTMLElement | null => el.closest<HTMLElement>('[data-row]')

function mark(): Mark {
  for (const y of [120, 240]) {
    const el = document.elementFromPoint(window.innerWidth / 2, y)
    const row = el && rowOf(el)
    if (row) return { y: window.scrollY, row: row.dataset.row ?? null, top: row.getBoundingClientRect().top }
  }
  return { y: window.scrollY, row: null, top: 0 }
}

/** Hàng ngoài màn hình chỉ có chiều cao ước chừng, lại gần mới đúng, nên phải chỉnh vài khung hình mới đứng yên. */
function settle({ row, top }: Mark): () => void {
  let frame = 0
  let tries = 8
  const step = () => {
    const el = row === null ? null : document.querySelector(`[data-row="${CSS.escape(row)}"]`)
    const off = el ? el.getBoundingClientRect().top - top : 0
    if (Math.abs(off) > 1) window.scrollBy(0, off)
    if (el && --tries > 0) frame = requestAnimationFrame(step)
  }
  step()
  return () => cancelAnimationFrame(frame)
}

/** Mở trang mới thì bắt đầu từ đầu trang, quay lại thì về đúng chỗ đang xem dở. */
export function useScrollMemory(): void {
  const { key } = useLocation()
  const type = useNavigationType()
  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual'
    const old = type === NavigationType.Pop ? seen.get(key) : undefined
    window.scrollTo(0, old?.y ?? 0)
    const stop = old ? settle(old) : undefined
    const save = () => seen.set(key, mark())
    window.addEventListener('scroll', save, { passive: true })
    // Người dùng tự cuộn thì thôi chỉnh.
    const cancel = () => stop?.()
    window.addEventListener('touchstart', cancel, { passive: true })
    window.addEventListener('wheel', cancel, { passive: true })
    return () => {
      cancel()
      window.removeEventListener('scroll', save)
      window.removeEventListener('touchstart', cancel)
      window.removeEventListener('wheel', cancel)
    }
  }, [key, type])
}
