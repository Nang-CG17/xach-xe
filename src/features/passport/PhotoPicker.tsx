import { Camera, X } from 'lucide-react'
import { useState } from 'react'
import { shrink } from '../../store/photos'
import { useBlobUrl } from './Photo'

interface Props {
  value: Blob | null
  onChange: (photo: Blob | null) => void
  /** Đang thu nhỏ ảnh: lưu lúc này là mất ảnh. */
  onBusy: (busy: boolean) => void
}

/** Chọn hoặc chụp một ảnh, thu nhỏ ngay tại máy. */
export function PhotoPicker({ value, onChange, onBusy }: Props) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const url = useBlobUrl(value)

  const pick = async (file: File | undefined) => {
    if (!file) return
    setState('busy')
    onBusy(true)
    const small = await shrink(file)
    setState(small ? 'idle' : 'failed')
    if (small) onChange(small)
    onBusy(false)
  }

  if (value) {
    return (
      <div className="relative">
        <div className="aspect-square overflow-hidden rounded-control bg-line">
          {url ? <img src={url} alt="Ảnh vừa chọn" className="size-full object-contain" /> : null}
        </div>
        <button
          type="button"
          aria-label="Bỏ ảnh này"
          onClick={() => onChange(null)}
          className="press absolute top-2 right-2 flex size-12 items-center justify-center rounded-full border-2 border-line-strong bg-surface"
        >
          <X size={24} aria-hidden="true" />
        </button>
      </div>
    )
  }
  return (
    <div>
      <label className="press flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-control border-2 border-line-strong bg-surface px-4 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-deep">
        <input
          type="file"
          accept="image/*"
          disabled={state === 'busy'}
          onChange={(e) => {
            void pick(e.target.files?.[0])
            e.target.value = ''
          }}
          className="sr-only"
        />
        <Camera size={20} aria-hidden="true" />
        {state === 'busy' ? 'Đang thu nhỏ ảnh' : 'Đính một tấm ảnh'}
      </label>
      {state === 'failed' ? (
        <p role="alert" className="mt-1 text-danger">
          Máy không đọc được ảnh này. Chọn ảnh khác nha.
        </p>
      ) : null}
    </div>
  )
}
