import { readSession, writeSession } from '../lib/session'

const KEY = 'tai-lai'
/** Vừa tải lại mà vẫn hỏng thì không phải do bản mới, để trang báo lỗi lo. */
const COOLDOWN = 30_000

/**
 * App vừa lên bản mới lúc trang cũ còn mở: các trang chưa xem của bản cũ không còn nữa.
 * Tự tải lại một lần để vào bản mới, đúng trang đang muốn tới.
 */
export function reloadOnNewVersion(): void {
  window.addEventListener('vite:preloadError', (e) => {
    const last = Number(readSession(KEY)) || 0
    if (Date.now() - last < COOLDOWN) return
    writeSession(KEY, Date.now())
    e.preventDefault()
    window.location.reload()
  })
}
