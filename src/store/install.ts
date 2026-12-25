import { useSyncExternalStore } from 'react'

/** Sự kiện riêng của Chrome, chưa có trong kiểu chuẩn của trình duyệt. */
interface InstallEvent extends Event {
  prompt: () => Promise<unknown>
}

const isInstallEvent = (e: Event): e is InstallEvent => 'prompt' in e && typeof e.prompt === 'function'

let waiting: InstallEvent | null = null
const listeners = new Set<() => void>()
const change = (next: InstallEvent | null) => {
  waiting = next
  for (const tell of listeners) tell()
}

/** Chrome chỉ mời cài một lần, ngay lúc mở app, nên phải hứng từ đầu rồi để dành cho nút trong Cài đặt. */
export function catchInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    if (!isInstallEvent(e)) return
    e.preventDefault()
    change(e)
  })
  window.addEventListener('appinstalled', () => change(null))
}

/** Hàm mở bảng cài của trình duyệt, null khi trình duyệt không cho. */
export function useInstall(): (() => void) | null {
  const event = useSyncExternalStore(
    (tell) => {
      listeners.add(tell)
      return () => listeners.delete(tell)
    },
    () => waiting,
  )
  if (!event) return null
  return () => {
    // Mỗi lời mời chỉ dùng được một lần, bấm rồi là bỏ dù người dùng có cài hay không.
    change(null)
    event.prompt().catch(() => {})
  }
}
