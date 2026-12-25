import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { briefFor, buildAround } from '../../engine'
import { parseDay } from '../../engine/context'
import type { Catalog } from '../../lib/catalog'
import { getNow, useNow } from '../../lib/clock'
import { fmtDay, fmtTime } from '../../lib/time'
import { type Spot, useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { useWeather } from '../../store/weather'
import type { Ask, Home, Keo } from '../../types'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { focusOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { HomePicker } from '../home/HomePicker'
import { planPath } from '../itinerary/plan'
import { KeoCard } from '../keo/KeoCard'
import { QuickForm } from '../keo/QuickForm'
import { whenOptions } from '../keo/quick'
import { reasonsFor, roundCtx } from '../keo/round'
import { eventDays, firstFit, fits, openDays, spansFor } from './around'
import { asPlace, isEvent } from './filter'
import { openLabel } from './labels'

/** Dựng một kèo có chắc chỗ này trong đó. */
export default function AroundPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const ready = useUser((s) => s.ready)
  const data = useUser((s) => s.data)
  const update = useUser((s) => s.update)
  const catalog = useCatalog((s) => s.catalog)
  const spots = useCatalog((s) => s.spots)
  const status = useCatalog((s) => s.status)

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
  const { home } = data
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

  return <Around key={id} spot={spot} home={home} catalog={catalog} />
}

function Around({ spot, home, catalog }: { spot: Spot; home: Home; catalog: Catalog }) {
  const navigate = useNavigate()
  const now = useNow()
  const data = useUser((s) => s.data)
  const update = useUser((s) => s.update)
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)
  const weather = useWeather(home, catalog)
  const place = asPlace(spot)
  const back = `/cho/${encodeURIComponent(place.id)}`

  const build = (ask: Ask): Keo | null =>
    buildAround(`p:${place.id}`, ask, { ...roundCtx(catalog, data, home, weather.data, getNow()), seen: [] })
  /** Những ngày đi được, và lựa chọn đầu tiên chắc chắn tới lúc chỗ này mở. */
  const [{ days, spans, best }] = useState(() => {
    const at = getNow()
    const days = isEvent(spot) ? eventDays(parseDay(spot.start), parseDay(spot.end), at) : openDays(place, at)
    const spans = spansFor(place).filter((s) => whenOptions(s, at, days).length > 0)
    const last = data.round?.ask
    return { days, spans, best: firstFit({ place, spans, days, now: at }, last?.who ?? 'doi', last?.span, build) }
  })
  const [result, setResult] = useState<{ ask: Ask; keo: Keo | null } | null>(null)
  const [editing, setEditing] = useState(true)

  const draw = (ask: Ask) => {
    setResult({ ask, keo: build(ask) })
    setEditing(false)
    window.scrollTo(0, 0)
  }
  const keo = result?.keo
  const other =
    best && best.start !== result?.ask.start ? (
      <Button variant="secondary" className="w-full" onClick={() => draw(best)}>
        Đi {fmtDay(best.start, now).toLowerCase()} lúc {fmtTime(best.start)} thì được
      </Button>
    ) : null

  if (editing || !result || !keo) {
    const failed = result && !keo && !editing
    return (
      <div className="space-y-6">
        <header>
          <BackButton fallback={back} />
          <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
            Đi {place.name}
          </h1>
          {isEvent(spot) ? <p className="mt-1 text-ink-soft">{openLabel(place, spot, now).text}</p> : null}
        </header>
        {failed || !best ? (
          <div role="alert" className="space-y-3 rounded-card border-2 border-warn bg-surface p-4">
            <p>
              {best
                ? 'Lúc đó không kịp ghé chỗ này, hoặc nó đang đóng cửa.'
                : 'Mấy ngày tới mình chưa tìm được giờ nào hợp để tới đây từ khu của bạn.'}
            </p>
            {failed ? other : null}
          </div>
        ) : null}
        {spans.length > 0 ? (
          <QuickForm
            key={result ? 'sua' : 'moi'}
            brief
            spans={spans}
            days={days}
            last={result?.ask ?? best ?? data.round?.ask ?? null}
            resume={result !== null || best !== null}
            disabled={false}
            onSubmit={draw}
          />
        ) : null}
      </div>
    )
  }

  const at = keo.destId ? dests.get(keo.destId) : place
  const brief = at ? briefFor(keo, at, weather.data) : null
  const arrive = keo.stops.find((s) => s.placeId === place.id)?.arrive ?? keo.start
  return (
    <div className="space-y-4">
      <header>
        <BackButton fallback={back} />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          Kèo có {place.name}
        </h1>
        <p className="mt-1 text-ink-soft tabular-nums">
          {fmtDay(keo.start, now)}, xách xe đi lúc {fmtTime(keo.start)}.
        </p>
      </header>
      {fits(keo, place) ? null : (
        <div role="alert" className="space-y-3 rounded-card border-2 border-warn bg-surface p-4">
          <p className="flex items-start gap-2">
            <TriangleAlert size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" />
            Tới lúc {fmtTime(arrive)} có thể chỗ này không mở.
          </p>
          {other}
        </div>
      )}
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
            update((d) => ({ plans: [{ keo, savedAt: getNow(), status: 'planned' }, ...d.plans] }))
            navigate(planPath(keo), { replace: true })
          }}
        >
          Chốt kèo này
        </Button>
      </div>
    </div>
  )
}
