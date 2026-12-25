import { useEffect } from 'react'

/**
 * Bấm một nút mà chính nút đó biến mất (hoàn tác, bỏ lọc, chọn khu, sang trang) thì bàn phím và
 * trình đọc màn hình bị rơi về đầu tài liệu. Đưa chúng tới tiêu đề trang đang hiện.
 */
export function useFocusRescue(): void {
  useEffect(() => {
    let timer = 0
    const onClick = (e: MouseEvent) => {
      const from = e.target
      if (!(from instanceof Element)) return
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (from.isConnected || document.activeElement !== document.body) return
        const title = document.querySelector<HTMLElement>('main h1')
        if (!title) return
        title.tabIndex = -1
        title.focus({ preventScroll: true })
      }, 100)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('click', onClick, true)
    }
  }, [])
}
