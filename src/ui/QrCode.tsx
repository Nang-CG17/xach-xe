import { useEffect, useState } from 'react'

interface Props {
  text: string
  label: string
}

/** Mã QR luôn đen trên trắng, kể cả ở bản tối, để máy nào cũng quét được. */
export function QrCode({ text, label }: Props) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    import('qrcode')
      .then(({ toDataURL }) => toDataURL(text, { width: 512, margin: 3, errorCorrectionLevel: 'M' }))
      .then(
        (url) => {
          if (alive) setSrc(url)
        },
        () => {
          if (alive) setFailed(true)
        },
      )
    return () => {
      alive = false
    }
  }, [text])

  if (failed) return <p>Chưa vẽ được mã QR. Bạn gửi link cũng được nha.</p>
  return (
    <div className="mx-auto aspect-square w-full max-w-64 overflow-hidden rounded-card border border-line">
      {src ? <img src={src} alt={label} className="size-full" /> : <div className="skeleton-delay size-full bg-line" />}
    </div>
  )
}
