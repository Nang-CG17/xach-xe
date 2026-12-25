/**
 * Đặt làm ref cho phần vừa hiện ra sau một lần bấm: bàn phím và trình đọc màn hình đi theo tới đó.
 * Phần tử nhận phải có tabIndex={-1} nếu không phải nút.
 */
export const focusOnShow = (el: HTMLElement | null): void => el?.focus({ preventScroll: true })

/** Như trên, và kéo vào giữa màn hình để không bị nút dính đáy che. */
export const revealOnShow = (el: HTMLElement | null): void => {
  el?.scrollIntoView({ block: 'center' })
  el?.focus({ preventScroll: true })
}
