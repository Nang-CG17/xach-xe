import type { Theme } from './data'

/** Bản sao trong localStorage để đặt màu ngay trước lần vẽ đầu, không chờ IndexedDB. */
const KEY = 'xachxe-theme'
const BAR = { light: '#FFF6E5', dark: '#17120E' }

export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  if (theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = theme
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const own = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = BAR[theme === 'auto' ? own : theme]
  }
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Không lưu được thì lần mở sau theo cài đặt của máy.
  }
}

export function restoreTheme(): void {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') applyTheme(saved)
  } catch {
    // Trình duyệt chặn localStorage: theo cài đặt của máy.
  }
}
