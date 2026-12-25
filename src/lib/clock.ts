import { useSyncExternalStore } from 'react'

const MINUTE = 60_000

/** Bản dev: ?now=2026-12-26T14:00 giả làm giờ đó, đồng hồ vẫn chạy tiếp. Bản thật luôn là giờ máy. */
function devOffset(): number {
  if (!import.meta.env.DEV) return 0
  const raw = new URLSearchParams(window.location.search).get('now')
  const fake = raw ? new Date(raw).getTime() : Number.NaN
  return Number.isNaN(fake) ? 0 : fake - Date.now()
}

const offset = devOffset()

export const getNow = (): number => Date.now() + offset

function subscribe(onTick: () => void) {
  const timer = setInterval(onTick, 10_000)
  document.addEventListener('visibilitychange', onTick)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onTick)
  }
}

/** Giờ hiện tại, làm tròn xuống phút để màn hình chỉ vẽ lại khi qua phút mới. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, () => Math.floor(getNow() / MINUTE) * MINUTE)
}
