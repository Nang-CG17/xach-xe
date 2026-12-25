import { BedDouble, Bike, Check, Navigation, TriangleAlert, UtensilsCrossed, Wallet } from 'lucide-react'
import { lazy, type ReactNode, Suspense } from 'react'
import { briefFor } from '../../engine'
import { useNow } from '../../lib/clock'
import { isPhone } from '../../lib/device'
import { directionsUrl, MAX_LEG } from '../../lib/gmaps'
import { fmtAbout, fmtDay, fmtDayShort, fmtKeoCost, fmtKm, fmtMinutes, fmtTime, startOfDay } from '../../lib/time'
import { useWide } from '../../lib/useWide'
import { useCatalog } from '../../store/catalog'
import { useWeather } from '../../store/weather'
import type { Home, Keo } from '../../types'
import { ButtonLink } from '../../ui/ButtonLink'
import { WeatherLine } from '../keo/WeatherLine'
import { byDay, freeBefore, missingMeals, packing } from './plan'
import { StopItem } from './StopItem'

/** Màn hình rộng thì bản đồ nằm bên phải và đứng yên khi cuộn. */
const SPLIT = 'lg:grid lg:grid-cols-2 xl:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-8'

const KeoMap = lazy(() => import('./KeoMap'))

interface Props {
  keo: Keo
  home: Home | null
  /** Câu mở đầu, ví dụ ai rủ đi kèo này. */
  intro?: string
  /** Các nút riêng của trang gọi tới (chia sẻ, bỏ kèo, lưu kèo). */
  actions?: ReactNode
}

/** Lịch trình đầy đủ của một kèo, dùng cho cả kèo của mình lẫn kèo người khác gửi. */
export function KeoDetail({ keo, home, intro, actions }: Props) {
  const now = useNow()
  const wide = useWide()
  const phone = isPhone(navigator)
  const catalog = useCatalog((s) => s.catalog)
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)
  const { data, status } = useWeather(home, catalog)

  const dest = keo.destId ? dests.get(keo.destId) : undefined
  const at = dest ?? spots.get(keo.id.slice(2)) ?? spots.get(keo.stops[0]?.placeId ?? '')
  const weather = at ? briefFor(keo, at, data) : null
  const days = byDay(keo.stops)
  const today = days.find(({ stops }) => stops.some((s) => startOfDay(s.arrive) === startOfDay(now))) ?? days[0]
  const routeOf = (stops: Keo['stops']) =>
    directionsUrl(
      stops.flatMap((s) => spots.get(s.placeId) ?? []),
      phone,
    )
  const route = today ? routeOf(today.stops) : null
  // Link chia sẻ không cho biết người gửi ở đâu nên kèo nhận được không có quãng đường.
  const received = keo.km === 0
  const meals = missingMeals(keo, spots)
  const items = packing(keo, spots, weather)
  const points = keo.stops.flatMap((s, i) => {
    const p = spots.get(s.placeId)
    return p ? [{ key: `${p.id}-${i}`, label: String(i + 1), name: p.name, lat: p.lat, lng: p.lng }] : []
  })

  const map =
    points.length > 0 ? (
      <section aria-labelledby="ban-do" className="space-y-3">
        <h2 id="ban-do" className="text-h2 font-bold lg:sr-only">
          Bản đồ
        </h2>
        <Suspense fallback={<div className="skeleton-delay h-72 rounded-card bg-line lg:h-map" />}>
          <KeoMap points={points} />
        </Suspense>
        <p className="text-ink-soft">Vị trí trên bản đồ là ước chừng. Muốn tới đúng chỗ thì bấm nút chỉ đường.</p>
      </section>
    ) : null

  return (
    <div data-wide={points.length > 0 ? true : undefined} className={points.length > 0 ? SPLIT : undefined}>
      <div className="space-y-6">
        <header className="space-y-3">
          <div>
            {intro ? <p className="mb-1 font-medium text-brand-deep">{intro}</p> : null}
            <h1 className="text-h1 font-bold text-balance">{keo.title}</h1>
            <p className="mt-1 text-ink-soft">{keo.subtitle}</p>
          </div>
          <p className="text-lead font-semibold tabular-nums">
            {fmtDay(keo.start, now)}, xách xe đi lúc {fmtTime(keo.start)}
          </p>
          {received ? <p>Giờ đi và giờ về tính từ chỗ người rủ. Bạn canh lại theo nhà mình nha.</p> : null}
          <div className="space-y-2 rounded-card border border-line bg-surface p-4 tabular-nums">
            <WeatherLine weather={weather} loading={status === 'loading'} advice />
            {received ? null : (
              <p className="flex items-start gap-2">
                <Bike size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
                Cả đi lẫn về {fmtKm(keo.km)}, ngồi xe {fmtMinutes(keo.rideMin)}
              </p>
            )}
            <p className="flex items-start gap-2">
              <Wallet size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>
                {keo.cost && keo.cost[1] > 0 ? 'Mỗi người ' : ''}
                {fmtKeoCost(keo)}
                {keo.kind === 'city' ? '' : keo.kind === 'trip' ? '. Chưa gồm xăng' : '. Chưa gồm xăng và tiền phòng'}
              </span>
            </p>
          </div>
        </header>

        {dest?.motoNote ? (
          <Note icon={<TriangleAlert size={24} aria-hidden="true" />} title="Đường đi cần biết">
            <p>{dest.motoNote}</p>
            {dest.motoSrc.length === 0 ? <p>Đoạn này mình chưa kiểm chứng được, hỏi lại trước khi đi nha.</p> : null}
          </Note>
        ) : null}
        {meals.length > 0 ? (
          <Note icon={<UtensilsCrossed size={24} aria-hidden="true" />} title="Nhớ ăn dọc đường">
            <p>Kèo này chưa có quán cho {meals.join(', ')}. Thấy quán ưng thì ghé, đừng để bụng đói chạy xe.</p>
          </Note>
        ) : null}

        <section aria-labelledby="lich" className="space-y-4">
          <h2 id="lich" className="text-h2 font-bold">
            Lịch trình
          </h2>
          {days.map(({ day, stops }, d) => (
            <div key={day} className="space-y-4">
              {days.length > 1 ? (
                <h3 className="text-title font-semibold">
                  Ngày {day}: {fmtDayShort(stops[0]?.arrive ?? keo.start)}
                </h3>
              ) : null}
              <ol className="space-y-4">
                {stops.map((s) => (
                  <StopItem
                    key={`${s.placeId}-${s.arrive}`}
                    stop={s}
                    spot={spots.get(s.placeId)}
                    order={keo.stops.indexOf(s) + 1}
                    gap={freeBefore(stops, s, spots)}
                  />
                ))}
              </ol>
              {stops.length > MAX_LEG ? (
                <p className="text-ink-soft">
                  Google Maps chỉ nhận {MAX_LEG} chỗ một lần. Từ chỗ thứ {MAX_LEG + 1} thì bấm chỉ đường riêng nha.
                </p>
              ) : null}
              {days.length > 1 && routeOf(stops) ? (
                <ButtonLink variant="secondary" href={routeOf(stops) ?? ''} className="w-full">
                  <Navigation size={20} aria-hidden="true" />
                  Chỉ đường cả ngày {day}
                </ButtonLink>
              ) : null}
              {d === 0 && dest && keo.kind === 'overnight' ? (
                <Note icon={<BedDouble size={24} aria-hidden="true" />} title="Ngủ ở đâu">
                  <p>
                    {dest.stayNote ??
                      'Mình chưa có gợi ý chỗ ngủ vùng này. Bạn đặt phòng trước khi đi nha, nhất là cuối tuần và ngày lễ.'}
                  </p>
                </Note>
              ) : null}
            </div>
          ))}
          <p className="font-semibold tabular-nums">
            {received ? 'Người rủ về tới nhà khoảng' : 'Về tới nhà khoảng'} {fmtAbout(keo.end)}
          </p>
        </section>

        {items.length > 0 ? (
          <section aria-labelledby="do" className="space-y-3">
            <h2 id="do" className="text-h2 font-bold">
              Nên mang theo
            </h2>
            <ul className="space-y-2">
              {items.map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <Check size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ok" />
                  {x}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {wide ? null : map}

        {phone || !route ? null : (
          <p className="text-ink-soft">
            Google Maps trên máy tính chưa có đường xe máy, nên nút chỉ đường ở đây lấy đường ô tô né cao tốc. Lúc đi
            thì mở kèo này trên điện thoại nha.
          </p>
        )}

        {actions}

        {route && today ? (
          <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
            <ButtonLink href={route}>
              <Navigation size={24} aria-hidden="true" />
              {days.length > 1 ? `Chỉ đường cả ngày ${today.day}` : 'Chỉ đường bằng Google Maps'}
            </ButtonLink>
          </div>
        ) : null}
      </div>
      {wide && map ? <div className="sticky top-6 self-start">{map}</div> : null}
    </div>
  )
}

function Note({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 rounded-card border-2 border-warn bg-surface p-4">
      <h2 className="flex items-center gap-2 text-lead font-semibold text-warn">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  )
}
