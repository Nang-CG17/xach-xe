import { CloudOff, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { briefFor } from '../../engine'
import { useNow } from '../../lib/clock'
import { fmtDay, fmtTime } from '../../lib/time'
import { useOnline } from '../../lib/useOnline'
import type { WeatherData } from '../../lib/weather'
import { useCatalog } from '../../store/catalog'
import type { Round } from '../../store/data'
import type { Keo } from '../../types'
import { Button } from '../../ui/Button'
import { KeoCard } from './KeoCard'
import { headlines, ranOut, reasonsFor } from './round'

interface Props {
  round: Round
  weather: { data: WeatherData | null; status: 'loading' | 'ready' | 'none'; retry: () => void }
  /** Vừa bốc xong thì lật thẻ, mở lại trang thì không. */
  flip: boolean
  onReroll: () => void
  onChange: () => void
  onPick: (keo: Keo) => void
}

/** Ba kèo của lượt này. Bên ngoài đặt key theo lượt đổi để mỗi lần đổi là một lần lật mới. */
export function RoundView({ round, weather, flip, onReroll, onChange, onPick }: Props) {
  const now = useNow()
  const online = useOnline()
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)
  const [openId, setOpenId] = useState<string | null>(null)
  const [flipping, setFlipping] = useState(flip)
  const heading = useRef<HTMLHeadingElement>(null)
  const { ask, keos, left } = round
  const picked = keos.find((k) => k.id === openId)

  // Đưa trình đọc màn hình và bàn phím tới kết quả vừa bốc.
  useEffect(() => {
    if (flip) heading.current?.focus({ preventScroll: true })
  }, [flip])

  const weatherOf = (k: Keo) => {
    const at = k.destId ? dests.get(k.destId) : spots.get(k.id.slice(2))
    return at ? briefFor(k, at, weather.data) : null
  }

  const shown = keos.map((k) => {
    const brief = weatherOf(k)
    return { k, weather: brief, reasons: reasonsFor(k, brief) }
  })
  const heads = headlines(shown.map((x) => x.reasons))

  if (keos.length === 0) {
    return (
      <div className="space-y-4">
        <h1 ref={heading} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          Chưa ra kèo nào
        </h1>
        <p>Giờ này với chừng đó thời gian thì chưa ra kèo nào hợp. Nới thêm chút nha.</p>
        <Button onClick={onChange}>Đổi lựa chọn</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4" onPointerDownCapture={() => setFlipping(false)}>
      <div>
        <h1 ref={heading} tabIndex={-1} className="text-h1 font-bold outline-none">
          {keos.length === 1 ? 'Có đúng 1 kèo hợp' : `${keos.length} kèo cho bạn`}
        </h1>
        <p className="mt-1 text-ink-soft tabular-nums">
          {fmtDay(ask.start, now)}, xách xe đi lúc {fmtTime(ask.start)}. Chạm vào kèo để coi lịch trình.
        </p>
      </div>

      {weather.status === 'none' && online ? (
        <div role="status" className="space-y-3 rounded-card border border-line bg-surface p-4">
          <p className="flex items-start gap-2">
            <CloudOff size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
            Chưa lấy được dự báo thời tiết. Kèo vẫn đi được, nhớ ngó trời trước khi xách xe.
          </p>
          <Button variant="secondary" onClick={weather.retry}>
            Thử lại
          </Button>
        </div>
      ) : null}

      <ul className="space-y-3">
        {shown.map(({ k, weather: brief, reasons }, i) => (
          <KeoCard
            key={k.id}
            keo={k}
            spots={spots}
            weather={brief}
            reasons={reasons}
            headline={heads[i] ?? null}
            weatherLoading={weather.status === 'loading'}
            open={k.id === openId}
            onOpen={() => setOpenId(k.id === openId ? null : k.id)}
            flip={flipping ? i : null}
          />
        ))}
      </ul>

      <div className="space-y-2">
        <Button variant="secondary" className="w-full" onClick={onReroll} disabled={left === 0}>
          <RefreshCw size={20} aria-hidden="true" />
          {left > 0 ? `Đổi kèo (còn ${left} lần)` : ranOut(round) ? 'Hết kèo mới rồi' : 'Hết lượt đổi kèo'}
        </Button>
        {left === 0 ? (
          <p className="text-ink-soft">
            {ranOut(round)
              ? 'Giờ này quanh đây chỉ còn vậy thôi. Đi luôn, hoặc đổi lựa chọn để có thêm kèo.'
              : 'Đổi đủ 3 lần rồi. Chọn một trong mấy kèo này đi, kèo nào cũng đáng.'}
          </p>
        ) : null}
        <Button variant="secondary" className="w-full" onClick={onChange}>
          Đổi lựa chọn
        </Button>
      </div>

      {picked ? (
        <div className="sticky bottom-nav -mx-4 bg-bg px-4 py-3">
          <Button onClick={() => onPick(picked)}>
            Chốt kèo này<span className="sr-only">: {picked.title}</span>
          </Button>
        </div>
      ) : null}
    </div>
  )
}
