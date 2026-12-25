import { useEffect, useState } from 'react'
import { loadPhoto } from '../../store/photos'

/** Địa chỉ tạm để hiện một tệp ảnh, tự thu hồi khi không dùng nữa. */
export function useBlobUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!blob) return
    const made = URL.createObjectURL(blob)
    setUrl(made)
    return () => {
      URL.revokeObjectURL(made)
      setUrl(null)
    }
  }, [blob])
  return url
}

/** Ảnh đã lưu trên máy của một dấu. Chừa sẵn khung vuông để danh sách không nhảy lúc ảnh hiện ra. */
export function Photo({ id, alt, className = '' }: { id: string; alt: string; className?: string }) {
  const [blob, setBlob] = useState<Blob | null>(null)
  const url = useBlobUrl(blob)
  useEffect(() => {
    let alive = true
    void loadPhoto(id).then((b) => {
      if (alive) setBlob(b)
    })
    return () => {
      alive = false
    }
  }, [id])
  return (
    <span className={`block overflow-hidden rounded-control bg-line ${className}`}>
      {url ? <img src={url} alt={alt} className="size-full object-cover" /> : null}
    </span>
  )
}
