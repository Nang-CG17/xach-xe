import { Copy, Send } from 'lucide-react'
import { useState } from 'react'
import { Button } from './Button'

interface Props {
  url: string
  /** Lời rủ đi kèm link. */
  text: string
}

/** Gửi link bằng bảng chia sẻ của máy, hoặc chép. Không chép được thì cho người dùng tự chọn chữ. */
export function ShareLink({ url, text }: Props) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const canShare = typeof navigator.share === 'function'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }
  const share = async () => {
    try {
      await navigator.share({ text, url })
    } catch (e) {
      // Người dùng tự đóng bảng chia sẻ thì thôi, lỗi khác thì chuyển sang chép.
      if (!(e instanceof DOMException && e.name === 'AbortError')) await copy()
    }
  }

  return (
    <div className="space-y-2">
      {canShare ? (
        <Button variant="secondary" className="w-full" onClick={() => void share()}>
          <Send size={20} aria-hidden="true" />
          Gửi link
        </Button>
      ) : null}
      <Button variant="secondary" className="w-full" onClick={() => void copy()}>
        <Copy size={20} aria-hidden="true" />
        Chép link
      </Button>
      <p role="status" className="text-center font-medium text-ok empty:hidden">
        {status === 'copied' ? 'Đã chép. Dán vào khung chat là xong.' : ''}
      </p>
      {status === 'manual' ? (
        <label className="block">
          <span className="mb-1 block">Máy không cho chép tự động. Bạn chọn rồi chép link này nha.</span>
          <input
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="h-12 w-full rounded-control border-2 border-line-strong bg-surface px-3"
          />
        </label>
      ) : null}
    </div>
  )
}
