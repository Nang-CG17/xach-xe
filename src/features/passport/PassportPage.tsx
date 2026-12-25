import { Check, Flag, Stamp } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { readSession, writeSession } from '../../lib/session'
import { fmtDayPast, weekKey } from '../../lib/time'
import { useWide } from '../../lib/useWide'
import { useUser } from '../../store/user'
import type { Visit } from '../../types'
import { Button } from '../../ui/Button'
import { CATS } from '../../ui/cat'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { StarRow } from '../../ui/Stars'
import { BADGES, type Badge } from './badges'
import { ConfirmTrip } from './ConfirmTrip'
import { challengeOf } from './challenge'
import { levelOf, totalPoints } from './level'
import { Photo } from './Photo'
import { byTime } from './visit'

const BeenMap = lazy(() => import('./BeenMap'))
const FIRST = 6
const PAGE = 20
/** Đang mở bao nhiêu dòng nhật ký, để coi một dấu rồi quay lại không bị đóng bớt. */
const OPEN = 'nhat-ky'

/** Hộ chiếu: đã đi đâu, được gì, tuần này thử gì. */
export default function PassportPage() {
  const now = useNow()
  const wide = useWide()
  const navigate = useNavigate()
  const ready = useUser((s) => s.ready)
  const visits = useUser((s) => s.data.visits)
  const challenges = useUser((s) => s.data.challenges)
  const [limit, setLimit] = useState(() => Number(readSession(OPEN)) || FIRST)

  if (!ready) return <PageSkeleton />
  const points = totalPoints(visits, challenges.length)
  const level = levelOf(points)
  const challenge = challengeOf(now)
  const weekDone = challenges.includes(weekKey(now))
  const diary = byTime(visits).reverse()
  const places = new Set(visits.map((v) => v.placeId)).size
  const badges = BADGES.map((b) => ({ b, have: Math.min(b.need, b.count(visits)) }))
  const earned = badges.filter((x) => x.have >= x.b.need).length

  const map =
    visits.length > 0 ? (
      <section aria-labelledby="da-di" className="space-y-3">
        <h2 id="da-di" className="text-h2 font-bold lg:sr-only">
          Nơi đã đi
        </h2>
        <Suspense fallback={<div className="skeleton-delay h-72 rounded-card bg-line lg:h-map" />}>
          <BeenMap key={visits.length} visits={visits} />
        </Suspense>
      </section>
    ) : null

  return (
    <div
      data-wide={map ? true : undefined}
      className={map ? 'lg:grid lg:grid-cols-2 xl:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-8' : undefined}
    >
      <div className="space-y-8">
        <h1 className="text-h1 font-bold">Hộ chiếu</h1>
        <ConfirmTrip />

        <section aria-label="Cấp độ" className="space-y-3 rounded-card border border-line bg-surface p-4">
          <div>
            <p className="text-ink-soft">Cấp {level.rank}</p>
            <p className="text-h2 font-bold">{level.name}</p>
          </div>
          <Bar value={level.progress} label="Đường tới cấp sau" />
          <p className="tabular-nums">
            {points} điểm{level.left === null ? ', cấp cao nhất rồi đó' : `, còn ${level.left} điểm nữa lên cấp`}
          </p>
          <p className="text-ink-soft tabular-nums">
            {visits.length > 0 ? `${visits.length} dấu ở ${places} chỗ` : 'Mỗi chỗ mới được 10 điểm, đi xa được thêm.'}
          </p>
        </section>

        <section aria-labelledby="thu-thach" className="flex items-start gap-3 rounded-card bg-sun p-4 text-on-sun">
          {weekDone ? (
            <Check size={24} aria-hidden="true" className="mt-0.5 shrink-0" />
          ) : (
            <Flag size={24} aria-hidden="true" className="mt-0.5 shrink-0" />
          )}
          <div>
            <h2 id="thu-thach" className="font-semibold">
              {weekDone ? 'Xong thử thách tuần này' : 'Thử thách tuần này'}
            </h2>
            <p>{challenge.text}.</p>
            <p>{weekDone ? 'Được cộng 20 điểm rồi. Thứ 2 có cái mới.' : 'Được 20 điểm. Không làm cũng không sao.'}</p>
          </div>
        </section>

        <section aria-labelledby="nhat-ky" className="space-y-3">
          <h2 id="nhat-ky" className="text-h2 font-bold">
            Nhật ký
          </h2>
          {diary.length === 0 ? (
            <div className="space-y-3 rounded-card border border-line bg-surface p-4">
              <p className="flex items-start gap-3">
                <Stamp size={24} aria-hidden="true" className="shrink-0 text-brand-deep" />
                Chưa có dấu nào. Đi một kèo rồi về đóng dấu nha.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => navigate('/')}>
                  Bốc kèo
                </Button>
                <Button variant="secondary" onClick={() => navigate('/kham-pha')}>
                  Tìm chỗ đã đi
                </Button>
              </div>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {diary.slice(0, limit).map((v) => (
                  <DiaryRow key={v.id} visit={v} now={now} />
                ))}
              </ul>
              {diary.length > limit ? (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    writeSession(OPEN, limit + PAGE)
                    setLimit(limit + PAGE)
                  }}
                >
                  Xem thêm
                </Button>
              ) : null}
            </>
          )}
        </section>

        {wide ? null : map}

        <section aria-labelledby="huy-hieu" className="space-y-3">
          <h2 id="huy-hieu" className="text-h2 font-bold">
            Huy hiệu{' '}
            <span className="text-title font-semibold text-ink-soft tabular-nums">
              {earned}/{BADGES.length}
            </span>
          </h2>
          <ul className="grid grid-cols-2 gap-3">
            {badges.map(({ b, have }) => (
              <BadgeCard key={b.id} badge={b} have={have} />
            ))}
          </ul>
        </section>
      </div>
      {wide && map ? <div className="sticky top-6 self-start">{map}</div> : null}
    </div>
  )
}

function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className="h-3 overflow-hidden rounded-full border border-line-strong bg-bg"
    >
      <div className="h-full origin-left bg-brand" style={{ transform: `scaleX(${value})` }} />
    </div>
  )
}

function DiaryRow({ visit: v, now }: { visit: Visit; now: number }) {
  const Icon = CATS[v.place.cat].icon
  return (
    <li data-row={v.id}>
      <Link
        to={`/dau/${encodeURIComponent(v.id)}`}
        className="press flex gap-3 rounded-card border border-line bg-surface p-4"
      >
        {v.hasPhoto ? (
          <Photo id={v.id} alt="" className="size-16 shrink-0" />
        ) : (
          <Icon size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-brand-deep" />
        )}
        <span className="min-w-0 space-y-1">
          <span className="block text-lead font-semibold wrap-anywhere">{v.place.name}</span>
          <span className="flex flex-wrap items-center gap-x-3 text-ink-soft tabular-nums">
            <StarRow value={v.rating} />
            {fmtDayPast(v.at, now)}
          </span>
          {v.note ? <span className="line-clamp-2 wrap-anywhere">{v.note}</span> : null}
        </span>
      </Link>
    </li>
  )
}

function BadgeCard({ badge: b, have }: { badge: Badge; have: number }) {
  const done = have >= b.need
  return (
    <li
      className={`flex flex-col gap-1 rounded-card p-4 ${done ? 'bg-sun text-on-sun' : 'border border-line bg-surface'}`}
    >
      <b.icon size={32} aria-hidden="true" className={done ? '' : 'text-ink-soft'} />
      <p className="mt-1 font-semibold">{b.name}</p>
      <p className={done ? '' : 'text-ink-soft'}>{b.how}</p>
      <p className="mt-auto pt-1 text-small font-semibold tabular-nums">{done ? 'Đã có' : `${have}/${b.need}`}</p>
    </li>
  )
}
