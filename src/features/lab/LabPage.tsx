import { useEffect, useMemo, useState } from 'react'
import { type Ctx, suggest, VIBE_LABEL } from '../../engine'
import { type Catalog, loadCatalog } from '../../lib/catalog'
import { fakeWeather, parseLocal, toLocal } from '../../lib/fakeWeather'
import { loadWeather } from '../../lib/forecast'
import { AREAS } from '../../lib/geo'
import { fmtDayShort, fmtDuration, fmtKeoCost, fmtKm, fmtMinutes, fmtTime } from '../../lib/time'
import { describe, type WeatherData } from '../../lib/weather'
import type { Ask, Keo, Span, Vibe, Who } from '../../types'

const SPANS: Span[] = ['short', 'half', 'day', 'overnight']
const WHOS: Who[] = ['solo', 'doi', 'ban', 'gia-dinh']
const VIBES = Object.keys(VIBE_LABEL) as Vibe[]
const SKIES = ['chưa có', 'thật', 'khô', 'mưa', 'nắng gắt'] as const

/** Trang thử bộ gợi ý, chỉ có ở bản dev: nhập yêu cầu, xem điểm và lý do từng kèo. */
export default function LabPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [real, setReal] = useState<WeatherData | null>(null)
  const [sky, setSky] = useState<(typeof SKIES)[number]>('khô')
  const [span, setSpan] = useState<Span>('half')
  const [who, setWho] = useState<Who>('doi')
  const [start, setStart] = useState(() => toLocal(Date.now()))
  const [moods, setMoods] = useState<Vibe[]>([])
  const [budget, setBudget] = useState('')
  const [text, setText] = useState('')
  const [area, setArea] = useState('Quận 1')
  const [salt, setSalt] = useState(0)
  const home = AREAS.find((a) => a.name === area) ?? AREAS[0]

  useEffect(() => {
    let alive = true
    loadCatalog().then((c) => {
      if (alive) setCatalog(c)
    })
    return () => {
      alive = false
    }
  }, [])

  const points = useMemo(() => (catalog && home ? [home, ...catalog.dests] : []), [catalog, home])
  useEffect(() => {
    if (sky !== 'thật' || points.length === 0) return
    let alive = true
    loadWeather(points).then((w) => {
      if (alive) setReal(w)
    })
    return () => {
      alive = false
    }
  }, [sky, points])

  if (!catalog || !home) return <p>Chưa có dữ liệu. Chạy: npm run data -- --loose</p>

  const startMs = parseLocal(start)
  const ask: Ask = { span, start: startMs, who, moods, budget: budget ? Number(budget) : null, text }
  const ctx: Ctx = {
    ...catalog,
    home: { label: home.name, lat: home.lat, lng: home.lng },
    weather: sky === 'thật' ? real : fakeWeather(sky, points, startMs),
    visits: [],
    wishlist: [],
    hidden: [],
    seen: [],
    now: startMs,
  }
  const t0 = performance.now()
  const list = suggest(ask, ctx, 5, salt)
  const ms = Math.round(performance.now() - t0)
  const box = 'rounded-control border border-line-strong bg-surface p-2'

  return (
    <div className="space-y-4">
      <h1 className="text-h2 font-bold">Phòng thử bộ gợi ý</h1>
      <div className="grid grid-cols-2 gap-2">
        <Pick label="Rảnh" value={span} options={SPANS} onPick={setSpan} />
        <Pick label="Đi với" value={who} options={WHOS} onPick={setWho} />
        <Pick label="Trời" value={sky} options={SKIES} onPick={setSky} />
        <Pick label="Ở" value={area} options={AREAS.map((a) => a.name)} onPick={setArea} />
        <input
          aria-label="Giờ đi"
          type="datetime-local"
          className={box}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
        <input
          aria-label="Ngân sách (nghìn)"
          placeholder="Ngân sách (nghìn)"
          inputMode="numeric"
          className={box}
          value={budget}
          onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))}
        />
      </div>
      <input
        aria-label="Câu gõ tự do"
        placeholder="Câu gõ tự do"
        className={`${box} w-full`}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex flex-wrap gap-2 text-small">
        {VIBES.map((v) => (
          <label key={v} className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={moods.includes(v)}
              onChange={() => setMoods(moods.includes(v) ? moods.filter((m) => m !== v) : [...moods, v])}
            />
            {VIBE_LABEL[v]}
          </label>
        ))}
      </div>
      <button type="button" className={`${box} press min-h-12`} onClick={() => setSalt(salt + 1)}>
        Đổi hạt giống ({salt}), tính mất {ms} ms
      </button>
      {list.map((k) => (
        <KeoDump key={k.id} keo={k} catalog={catalog} />
      ))}
    </div>
  )
}

interface PickProps<T extends string> {
  label: string
  value: T
  options: readonly T[]
  onPick: (v: T) => void
}

function Pick<T extends string>({ label, value, options, onPick }: PickProps<T>) {
  return (
    <label className="flex items-center gap-2 text-small">
      {label}
      <select
        className="min-w-0 flex-1 rounded-control border border-line-strong bg-surface p-2"
        value={value}
        onChange={(e) => {
          const next = options.find((o) => o === e.target.value)
          if (next) onPick(next)
        }}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  )
}

function KeoDump({ keo, catalog }: { keo: Keo; catalog: Catalog }) {
  const byId = new Map([...catalog.places, ...catalog.events].map((p) => [p.id, p]))
  return (
    <article className="rounded-card border border-line bg-surface p-4 text-small">
      <h2 className="text-title font-semibold">{keo.title}</h2>
      <p>
        {keo.subtitle} · điểm {keo.score.toFixed(1)} · {keo.id}
      </p>
      <p>
        {fmtDayShort(keo.start)} {fmtTime(keo.start)} tới {fmtTime(keo.end)} · {fmtKm(keo.km)} · trên xe{' '}
        {fmtMinutes(keo.rideMin)} · {fmtKeoCost(keo)} · {keo.weather ? describe(keo.weather) : 'chưa có dự báo'}
      </p>
      <ol className="my-2 list-decimal pl-5">
        {keo.stops.map((s) => {
          const p = byId.get(s.placeId)
          return (
            <li key={s.placeId}>
              {s.day ? `Ngày ${s.day}, ` : ''}
              {fmtTime(s.arrive)}, ở {fmtDuration(s.stay)}: {p?.name} ({p?.cat}, {p?.area}, {p?.hours ?? 'chưa rõ giờ'})
            </li>
          )
        })}
      </ol>
      <ul className="list-disc pl-5">
        {keo.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </article>
  )
}
