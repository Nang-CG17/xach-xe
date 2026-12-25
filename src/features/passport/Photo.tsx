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

interface PhotoProps {
  id: string
  alt: string
  className?: string
  /** Hiện trọn tấm ảnh thay vì cắt cho vừa khung. */
  whole?: boolean
}

/** Ảnh đã lưu trên máy của một dấu. Chừa sẵn khung vuông để danh sách không nhảy lúc ảnh hiện ra. */
export function Photo({ id, alt, className = '', whole = false }: PhotoProps) {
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
      {url ? <img src={url} alt={alt} className={`size-full ${whole ? 'object-contain' : 'object-cover'}`} /> : null}
    </span>
  )
}
