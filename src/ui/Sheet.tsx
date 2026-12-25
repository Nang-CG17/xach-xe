import { X } from 'lucide-react'
import { type ReactNode, useId } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  /** Nút nằm cố định ở đáy tấm trượt. */
  footer: ReactNode
}

/** Mở ngay khi gắn vào trang. Không nghe sự kiện "close" vì chính bước dọn dẹp này cũng bắn ra nó. */
const openModal = (el: HTMLDialogElement | null) => {
  if (!el) return
  el.showModal()
  return () => el.close()
}

/** Tấm trượt từ dưới lên. Dùng <dialog> nên tiêu điểm không lọt ra ngoài, Esc và nút lùi của Android đều đóng được. */
export function Sheet({ title, onClose, children, footer }: Props) {
  const id = useId()
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: bàn phím đóng bằng Esc, xử lý ở onCancel
    <dialog
      ref={openModal}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="sheet-in m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-app overflow-hidden rounded-t-sheet bg-bg p-0 text-ink backdrop:bg-on-sun/70 open:flex"
    >
      <div className="flex min-h-0 w-full flex-col">
        <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-4">
          <h2 id={id} className="text-title font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="press flex size-12 items-center justify-center"
          >
            <X size={24} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pt-2 pb-6">{children}</div>
        <div className="border-t border-line px-4 pt-3 pb-safe">
          <div className="pb-3">{footer}</div>
        </div>
      </div>
    </dialog>
  )
}
