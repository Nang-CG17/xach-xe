/** Mở từ icon trên màn hình chính, không phải trong trình duyệt. */
export const isInstalled = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true)

export type System = 'ios' | 'android' | 'desktop'

export function systemOf(nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): System {
  if (!isPhone(nav)) return 'desktop'
  return nav.userAgent.includes('Android') ? 'android' : 'ios'
}

/** Điện thoại hay máy tính bảng, tức là máy mang theo lúc chạy xe. iPad tự nhận là máy Mac nhưng có nhiều điểm chạm. */
export const isPhone = (nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): boolean =>
  /Android|iPhone|iPad|iPod/i.test(nav.userAgent) || (nav.userAgent.includes('Macintosh') && nav.maxTouchPoints > 1)
