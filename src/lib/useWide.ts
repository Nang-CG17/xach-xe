import { useSyncExternalStore } from 'react'

/** Cùng mốc với `lg:` của Tailwind. */
const query = () => window.matchMedia('(min-width: 64rem)')

function subscribe(onChange: () => void) {
  const q = query()
  q.addEventListener('change', onChange)
  return () => q.removeEventListener('change', onChange)
}

/** Màn hình đủ rộng để đặt bản đồ bên phải nội dung. */
export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => query().matches)
}
