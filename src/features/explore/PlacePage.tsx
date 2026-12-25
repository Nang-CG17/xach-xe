import {
  CalendarDays,
  Clock,
  Dices,
  EyeOff,
  Heart,
  Hourglass,
  Lightbulb,
  type LucideIcon,
  MapPin,
  Navigation,
  Pencil,
  Stamp,
  TriangleAlert,
  Umbrella,
  Wallet,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { isPhone } from '../../lib/device'
import { HCM_CENTER, rideMinutes, roadKm } from '../../lib/geo'
import { directionsUrl } from '../../lib/gmaps'
import { fmtCost, fmtDayPast, fmtDuration, fmtHoursNote, fmtKm, fmtMinutes } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import type { UserData } from '../../store/data'
import { hide, toggleWish, unhide } from '../../store/personal'
import { useUser } from '../../store/user'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { ButtonLink } from '../../ui/ButtonLink'
import { CatalogError } from '../../ui/CatalogError'
import { CATS } from '../../ui/cat'
import { focusOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { StarRow } from '../../ui/Stars'
import { byTime } from '../passport/visit'
import { asPlace, isEvent } from './filter'
import { openLabel, TONE } from './labels'
import { monthsText, sourceText } from './source'

/** Mọi thứ biết được về một chỗ, và những việc làm được với nó. */
export default function PlacePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const now = useNow()
  const data = useUser((s) => s.data)
  const ready = useUser((s) => s.ready)
  const update = useUser((s) => s.update)
  const status = useCatalog((s) => s.status)
  const spot = useCatalog((s) => s.spots.get(id))
  const dest = useCatalog((s) => (spot?.dest ? s.dests.get(spot.dest) : undefined))
  /** Trạng thái ngay trước khi ẩn, để hoàn tác trả lại y như cũ. */
  const [before, setBefore] = useState<Pick<UserData, 'hidden' | 'wishlist' | 'round'> | null>(null)

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  if (!spot) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy chỗ này</h1>
        <p>Chỗ này đã bị xoá hoặc chỉ có trên máy khác.</p>
        <Button onClick={() => navigate('/kham-pha')}>Dạo Khám phá</Button>
      </div>
    )
  }

  const p = asPlace(spot)
  const event = isEvent(spot) ? spot : null
  const open = openLabel(p, event, now)
  const km = roadKm(data.home ?? HCM_CENTER, p)
  const wished = data.wishlist.includes(id)
  const been = byTime(data.visits)
    .reverse()
    .find((v) => v.placeId === id)
  const isHidden = data.hidden.includes(id)
  const route = directionsUrl([p], isPhone(navigator))
  const over = p.closed !== null || (event !== null && open.tone === 'danger')

  if (isHidden) {
    return (
      <div className="space-y-4">
        <BackButton fallback="/kham-pha" />
        <h1
          ref={before ? focusOnShow : undefined}
          tabIndex={-1}
          className="text-h1 font-bold text-balance outline-none"
        >
          Đã ẩn {p.name}
        </h1>
        <p>Từ giờ mình không rủ bạn tới đây nữa. Đổi ý thì vào Khám phá, mục Lọc, chọn Đã ẩn.</p>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            update(before ?? ((d) => unhide(d, id)))
            setBefore(null)
          }}
        >
          {before ? 'Hoàn tác' : 'Cho hiện lại'}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback="/kham-pha" />
        <p className="text-ink-soft tabular-nums">
          {event ? 'Sự kiện' : CATS[p.cat].label} · {p.area}
        </p>
        <h1 className="mt-1 text-h1 font-bold text-balance">{p.name}</h1>
        {p.desc ? <p className="mt-2">{p.desc}</p> : null}
      </header>

      <ul className="space-y-3 rounded-card border border-line bg-surface p-4 tabular-nums">
        <Fact icon={Clock}>
          <span className={`font-semibold ${TONE[open.tone]}`}>{open.text}</span>
          {p.hours && /\p{L}{2}/u.test(p.hours) && p.hours !== open.text ? (
            <span className="block text-ink-soft">{fmtHoursNote(p.hours)}</span>
          ) : null}
          {open.text.startsWith('Chưa rõ') ? (
            <span className="block text-ink-soft">Coi Google Maps trước khi đi nha.</span>
          ) : null}
          {event && !event.sure ? (
            <span className="block text-warn">Ngày chưa công bố chính thức, coi lại trước khi đi nha.</span>
          ) : null}
        </Fact>
        <Fact icon={Wallet}>
          {fmtCost(p.cost)}
          {p.cost && p.cost[1] > 0 ? ' mỗi người' : ''}
        </Fact>
        <Fact icon={MapPin}>
          {p.address ?? p.area}
          <span className="block text-ink-soft">
            {data.home ? 'Từ khu bạn ở' : 'Từ trung tâm'} khoảng {fmtKm(km)}, chạy xe {fmtMinutes(rideMinutes(km))}
          </span>
        </Fact>
        <Fact icon={Hourglass}>Thường ở lại {fmtDuration(p.dur)}</Fact>
        <Fact icon={Umbrella}>
          {p.indoor === 'mixed' ? 'Có cả trong nhà lẫn ngoài trời' : p.indoor ? 'Trong nhà' : 'Ngoài trời'}
        </Fact>
        {p.months && p.months.length > 0 ? <Fact icon={CalendarDays}>Đi đẹp nhất: {monthsText(p.months)}</Fact> : null}
        {p.tips ? <Fact icon={Lightbulb}>{p.tips}</Fact> : null}
      </ul>

      {dest?.motoNote ? (
        <section className="space-y-2 rounded-card border-2 border-warn bg-surface p-4">
          <h2 className="flex items-center gap-2 text-lead font-semibold text-warn">
            <TriangleAlert size={24} aria-hidden="true" />
            Đường đi cần biết
          </h2>
          <p>{dest.motoNote}</p>
        </section>
      ) : null}

      {been ? (
        <p className="flex flex-wrap items-center gap-x-3 font-semibold tabular-nums">
          Bạn tới đây {fmtDayPast(been.at, now)}
          <StarRow value={been.rating} />
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={wished}
          onClick={() => update((d) => toggleWish(d, id))}
          className={`press flex min-h-12 items-center justify-center gap-2 rounded-control border-2 px-4 font-semibold ${
            wished ? 'border-ink bg-ink text-bg' : 'border-line-strong bg-surface'
          }`}
        >
          <Heart size={20} aria-hidden="true" className={wished ? 'fill-current' : ''} />
          Muốn đi
        </button>
        {route ? (
          <ButtonLink variant="secondary" href={route}>
            <Navigation size={20} aria-hidden="true" />
            Chỉ đường<span className="sr-only"> bằng Google Maps</span>
          </ButtonLink>
        ) : null}
        <Button
          variant="secondary"
          className="col-span-2"
          onClick={() => navigate(`/dong-dau/cho/${encodeURIComponent(id)}`)}
        >
          <Stamp size={20} aria-hidden="true" />
          Mình tới đây rồi, đóng dấu
        </Button>
        {p.custom ? (
          <Button
            variant="secondary"
            className="col-span-2"
            onClick={() => navigate(`/sua-cho/${encodeURIComponent(id)}`)}
          >
            <Pencil size={20} aria-hidden="true" />
            Sửa hoặc xoá chỗ này
          </Button>
        ) : null}
        <Button
          variant="secondary"
          className="col-span-2"
          onClick={() => {
            setBefore({ hidden: data.hidden, wishlist: data.wishlist, round: data.round })
            update((d) => hide(d, id))
            window.scrollTo(0, 0)
          }}
        >
          <EyeOff size={20} aria-hidden="true" />
          Đừng rủ mình tới đây nữa
        </Button>
      </div>

      <p className="text-ink-soft">{sourceText(p, event)}</p>
      {p.src ? (
        <a
          href={p.src}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 items-center font-semibold text-brand-deep underline"
        >
          Đọc bài gốc trên {new URL(p.src).hostname.replace(/^www\./, '')}
        </a>
      ) : null}

      {over ? null : (
        <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
          <Button onClick={() => navigate(`/quanh/${encodeURIComponent(id)}`)}>
            <Dices size={24} aria-hidden="true" />
            Bốc kèo quanh chỗ này
          </Button>
        </div>
      )}
    </div>
  )
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-soft" />
      <div className="min-w-0">{children}</div>
    </li>
  )
}
