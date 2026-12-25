import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { briefFor, buildAround } from '../../engine'
import { getNow, useNow } from '../../lib/clock'
import { isOpenAt } from '../../lib/hours'
import { fmtDay, fmtTime } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { useWeather } from '../../store/weather'
import type { Ask, Keo, Place, Span } from '../../types'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { focusOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { HomePicker } from '../home/HomePicker'
import { planPath } from '../itinerary/plan'
import { KeoCard } from '../keo/KeoCard'
import { QuickForm } from '../keo/QuickForm'
import { reasonsFor, roundCtx } from '../keo/round'
import { asPlace } from './filter'

const SPANS: Record<'city' | 'near' | 'far', Span[]> = {
  city: ['short', 'half', 'day'],
  near: ['day', 'overnight'],
  far: ['overnight'],
}

/** Dựng một kèo có chắc chỗ này trong đó. */
export default function AroundPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const now = useNow()
  const ready = useUser((s) => s.ready)
  const data = useUser((s) => s.data)
  const update = useUser((s) => s.update)
  const catalog = useCatalog((s) => s.catalog)
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)
  const status = useCatalog((s) => s.status)
  const weather = useWeather(data.home, catalog)
  const [result, setResult] = useState<{ ask: Ask; keo: Keo | null } | null>(null)
  const [editing, setEditing] = useState(true)

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error' || !catalog) return <CatalogError />
  const spot = spots.get(id)
  if (!spot) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy chỗ này</h1>
        <p>Chỗ này đã bị xoá hoặc chỉ có trên máy khác.</p>
        <Button onClick={() => navigate('/kham-pha')}>Dạo Khám phá</Button>
      </div>
    )
  }
  const { home, plans } = data
  const place = asPlace(spot)
  if (!home) {
    return (
      <div className="space-y-4">
        <BackButton fallback={`/cho/${id}`} />
        <h1 className="text-h1 font-bold text-balance">Bạn xuất phát từ khu nào?</h1>
        <p className="text-ink-soft">Cần biết khu để tính đường tới {place.name}. Chỉ lưu trên máy bạn.</p>
        <HomePicker current={null} onPick={(next) => update({ home: next })} />
      </div>
    )
  }

  const draw = (ask: Ask) => {
    const keo = buildAround(`p:${id}`, ask, { ...roundCtx(catalog, data, home, weather.data, getNow()), seen: [] })
    setResult({ ask, keo })
    setEditing(false)
    window.scrollTo(0, 0)
  }
  const keo = result?.keo

  if (editing || !result || !keo) {
    return (
      <div className="space-y-6">
        <header>
          <BackButton fallback={`/cho/${id}`} />
          <h1 className="text-h1 font-bold text-balance">Đi {place.name}</h1>
        </header>
        {result && !keo && !editing ? (
          <p role="alert" className="rounded-card border-2 border-warn bg-surface p-4">
            Lúc đó chưa ghép được kèo có chỗ này. Thử ngày khác hoặc đi lâu hơn chút nha.
          </p>
        ) : null}
        <QuickForm
          brief
          spans={SPANS[place.dest === null || place.region === 'hcm' ? 'city' : place.region]}
          last={result?.ask ?? data.round?.ask ?? null}
          resume={result !== null}
          disabled={false}
          onSubmit={draw}
        />
      </div>
    )
  }

  const at = keo.destId ? dests.get(keo.destId) : place
  const brief = at ? briefFor(keo, at, weather.data) : null
  const warning = warn(keo, place)
  return (
    <div className="space-y-4">
      <header>
        <BackButton fallback={`/cho/${id}`} />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          Kèo có {place.name}
        </h1>
        <p className="mt-1 text-ink-soft tabular-nums">
          {fmtDay(keo.start, now)}, xách xe đi lúc {fmtTime(keo.start)}.
        </p>
      </header>
      {warning ? (
        <p role="alert" className="flex items-start gap-2 rounded-card border-2 border-warn bg-surface p-4">
          <TriangleAlert size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" />
          {warning}
        </p>
      ) : null}
      <ul>
        <KeoCard
          keo={keo}
          spots={spots}
          weather={brief}
          weatherLoading={weather.status === 'loading'}
          reasons={reasonsFor(keo, brief)}
          headline={null}
          open
          flip={null}
        />
      </ul>
      <Button variant="secondary" className="w-full" onClick={() => setEditing(true)}>
        Đổi giờ đi
      </Button>
      <div className="sticky bottom-nav -mx-4 bg-bg px-4 py-3">
        <Button
          onClick={() => {
            update({ plans: [{ keo, savedAt: getNow(), status: 'planned' }, ...plans] })
            navigate(planPath(keo), { replace: true })
          }}
        >
          Chốt kèo này
        </Button>
      </div>
    </div>
  )
}

/** Người dùng đã chọn đích danh nên vẫn dựng kèo, nhưng giờ không hợp thì phải nói. */
function warn(keo: Keo, place: Place): string | null {
  const stop = keo.stops.find((s) => s.placeId === place.id)
  if (!stop) return `Giờ này không ghép được ${place.name} vào kèo. Đổi giờ đi thử xem.`
  if (!isOpenAt(place, stop.arrive, stop.stay))
    return `Tới lúc ${fmtTime(stop.arrive)} có thể chỗ này không mở. Đổi giờ đi cho chắc.`
  return null
}
