import { Bike, Check, Dices, TriangleAlert, Wallet } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { fmtAbout, fmtKeoCost, fmtKm, fmtMinutes } from '../../lib/time'
import type { Spot } from '../../store/catalog'
import type { Keo, WeatherBrief } from '../../types'
import { CATS } from '../../ui/cat'
import { isCaution } from './round'
import { WeatherLine } from './WeatherLine'

interface Props {
  keo: Keo
  spots: ReadonlyMap<string, Spot>
  weather: WeatherBrief | null
  weatherLoading: boolean
  reasons: string[]
  /** Lý do hiện lúc thẻ thu gọn. */
  headline: string | null
  open: boolean
  /** Bỏ trống khi thẻ đứng một mình, luôn mở. */
  onOpen?: () => void
  /** Thứ tự lật, null là hiện luôn không lật. */
  flip: number | null
}

/** Một kèo. Thu gọn thì đủ để so ba thẻ với nhau, chạm vào mới mở lịch trình. */
export function KeoCard({ keo, spots, weather, weatherLoading, reasons, headline, open, onOpen, flip }: Props) {
  const box = useRef<HTMLLIElement>(null)

  // Thẻ đứng một mình thì không có gì dồn lên, kéo theo chỉ làm khuất tiêu đề trang.
  const canClose = onOpen !== undefined
  // Mở thẻ này thì thẻ kia đóng lại, nội dung dồn lên: kéo thẻ đang mở về đúng tầm mắt.
  useEffect(() => {
    if (open && canClose) box.current?.scrollIntoView({ block: 'nearest' })
  }, [open, canClose])

  const head = (
    <>
      <span className={`block text-balance ${open ? 'text-h2 font-bold' : 'text-title font-semibold'}`}>
        {keo.title}
      </span>
      <span className="mt-1 block font-normal text-ink-soft">{keo.subtitle}</span>
      {open ? null : (
        <>
          <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-normal tabular-nums">
            <WeatherLine weather={weather} loading={weatherLoading} />
            {/* Đi xa thì quãng đường đã nằm ở dòng trên. */}
            <span>{keo.kind === 'city' ? fmtKm(keo.km) : `ngồi xe ${fmtMinutes(keo.rideMin)}`}</span>
            <span>{fmtKeoCost(keo)}</span>
          </span>
          {headline ? <ReasonLine text={headline} /> : null}
        </>
      )}
    </>
  )

  return (
    <li
      ref={box}
      className={`relative scroll-mt-4 scroll-mb-40 ${flip === null ? '' : 'flip-card'}`}
      style={flip === null ? undefined : { animationDelay: `${flip * 80}ms` }}
    >
      {flip === null ? null : (
        <div
          aria-hidden="true"
          className="flip-back pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-card bg-sun text-on-sun"
        >
          <Dices size={48} />
        </div>
      )}
      <article className={`rounded-card border-2 bg-surface ${open ? 'border-ink' : 'border-line-strong'}`}>
        <h2>
          {onOpen ? (
            <button type="button" aria-expanded={open} onClick={onOpen} className="press w-full p-4 text-left">
              {head}
            </button>
          ) : (
            <span className="block p-4">{head}</span>
          )}
        </h2>
        {open ? (
          <div className="space-y-4 px-4 pb-4">
            <Stops keo={keo} spots={spots} />
            <div className="space-y-2 border-t border-line pt-4 tabular-nums">
              <WeatherLine weather={weather} loading={weatherLoading} advice />
              <p className="flex items-start gap-2">
                <Bike size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
                Cả đi lẫn về {fmtKm(keo.km)}, ngồi xe {fmtMinutes(keo.rideMin)}
              </p>
              <p className="flex items-start gap-2">
                <Wallet size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
                {fmtKeoCost(keo)}
              </p>
            </div>
            {reasons.length > 0 ? (
              <ul className="border-t border-line pt-3">
                {reasons.slice(0, 3).map((r) => (
                  <li key={r}>
                    <ReasonLine text={r} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </article>
    </li>
  )
}

function ReasonLine({ text }: { text: string }) {
  const caution = isCaution(text)
  const Icon = caution ? TriangleAlert : Check
  return (
    <span className="mt-1 flex items-start gap-2 font-normal">
      <Icon size={20} aria-hidden="true" className={`mt-0.5 shrink-0 ${caution ? 'text-warn' : 'text-ok'}`} />
      {text}
    </span>
  )
}

function Stops({ keo, spots }: { keo: Keo; spots: ReadonlyMap<string, Spot> }) {
  return (
    <ol className="space-y-2">
      {keo.stops.map((s, i) => {
        const p = spots.get(s.placeId)
        const Icon = p ? CATS[p.cat].icon : null
        const newDay = s.day !== undefined && s.day !== keo.stops[i - 1]?.day
        return (
          <li key={`${s.placeId}-${s.arrive}`}>
            {newDay ? <p className="mb-1 text-small font-semibold text-ink-soft">Ngày {s.day}</p> : null}
            <div className="flex items-start gap-3">
              <span className="min-w-12 shrink-0 whitespace-nowrap font-semibold tabular-nums">
                {fmtAbout(s.arrive)}
              </span>
              {Icon ? <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-soft" /> : null}
              <span>{p?.name ?? 'Chỗ này không còn trong danh sách'}</span>
            </div>
          </li>
        )
      })}
      <li className="flex items-start gap-3 text-ink-soft">
        <span className="min-w-12 shrink-0 whitespace-nowrap tabular-nums">{fmtAbout(keo.end)}</span>
        Về tới nhà
      </li>
    </ol>
  )
}
