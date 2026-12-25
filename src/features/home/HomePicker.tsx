import { LocateFixed } from 'lucide-react'
import { useState } from 'react'
import { AREAS } from '../../lib/geo'
import type { Home } from '../../types'
import { Button } from '../../ui/Button'
import { focusOnShow } from '../../ui/focus'
import { homeFromPosition } from './locate'

type Status = 'idle' | 'locating' | 'denied' | 'far'

const MESSAGE: Record<Status, string> = {
  idle: '',
  locating: 'Đang dò vị trí, chờ mình xíu.',
  denied: 'Không sao. Bạn chọn khu mình ở trong danh sách cũng được.',
  far: 'Bạn đang ở hơi xa Sài Gòn. Chọn khu bạn sẽ xuất phát trong danh sách nha.',
}

interface Props {
  current: Home | null
  onPick: (home: Home) => void
  /** Vừa bấm nút để mở danh sách này thì đưa tiêu điểm vào đây. */
  autoFocus?: boolean
}

/** Chọn khu mình ở để tính quãng đường. Chỉ lưu trên máy. */
export function HomePicker({ current, onPick, autoFocus = false }: Props) {
  const [status, setStatus] = useState<Status>('idle')

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setStatus('denied')
      return
    }
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const home = homeFromPosition({ lat: coords.latitude, lng: coords.longitude })
        if (home) onPick(home)
        setStatus(home ? 'idle' : 'far')
      },
      () => setStatus('denied'),
      { timeout: 10_000, maximumAge: 10 * 60_000 },
    )
  }

  return (
    <div className="space-y-4">
      <Button
        ref={autoFocus ? focusOnShow : undefined}
        variant="secondary"
        className="w-full"
        onClick={locate}
        disabled={status === 'locating'}
      >
        <LocateFixed size={20} aria-hidden="true" />
        Dùng vị trí hiện tại
      </Button>
      <p role="status" className="text-ink-soft empty:hidden">
        {MESSAGE[status]}
      </p>
      <ul aria-label="Danh sách khu" className="grid grid-cols-2 gap-2">
        {AREAS.map((a) => {
          const picked = current?.label === a.name
          return (
            <li key={a.name}>
              <button
                type="button"
                aria-pressed={picked}
                onClick={() => onPick({ label: a.name, lat: a.lat, lng: a.lng })}
                className={`press h-full min-h-12 w-full rounded-control border-2 px-3 py-2 text-left ${
                  picked ? 'border-ink bg-ink font-semibold text-bg' : 'border-line-strong bg-surface font-medium'
                }`}
              >
                {a.name}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
