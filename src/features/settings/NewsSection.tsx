import { CalendarDays, CircleX, type LucideIcon, Pencil, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadNews } from '../../lib/catalog'
import { useNow } from '../../lib/clock'
import { DAY, fmtDate } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import type { NewsItem, NewsWeek } from '../../types'
import { Button } from '../../ui/Button'
import { currentNews } from './news'

const KIND: Record<NewsItem['kind'], { icon: LucideIcon; label: string }> = {
  new: { icon: Sparkles, label: 'Chỗ mới' },
  event: { icon: CalendarDays, label: 'Sự kiện' },
  closed: { icon: CircleX, label: 'Đóng cửa' },
  changed: { icon: Pencil, label: 'Có thay đổi' },
}

const dayOf = (date: string) => new Date(`${date}T00:00`).getTime()

/** Lần cập nhật dữ liệu gần nhất có gì đáng kể. */
export function NewsSection() {
  const now = useNow()
  const spots = useCatalog((s) => s.spots)
  const updatedAt = useCatalog((s) => s.catalog?.updatedAt)
  const [weeks, setWeeks] = useState<NewsWeek[] | 'loading' | null>('loading')
  const [tries, setTries] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: bấm thử lại thì tải lại
  useEffect(() => {
    let alive = true
    void loadNews().then((w) => {
      if (alive) setWeeks(w)
    })
    return () => {
      alive = false
    }
  }, [tries])
  const last = weeks === 'loading' ? undefined : weeks?.[0]
  const items = last ? currentNews(last.items, spots, now) : []
  const fresh = last !== undefined && now - dayOf(last.date) < 8 * DAY
  return (
    <section aria-labelledby="moi" className="space-y-3">
      <h2 id="moi" className="text-title font-semibold">
        {last && !fresh ? `Mới hôm ${fmtDate(dayOf(last.date))}` : 'Mới tuần này'}
      </h2>
      {items.length > 0 ? (
        <ul>
          {items.map(({ id, kind, text }) => {
            const { icon: Icon, label } = KIND[kind]
            return (
              <li key={`${id}-${kind}`} className="border-t border-line">
                <Link to={`/cho/${encodeURIComponent(id)}`} className="press flex min-h-12 items-start gap-3 py-3">
                  <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-soft" />
                  <span className="min-w-0">
                    <span className="block font-semibold">{spots.get(id)?.name ?? label}</span>
                    <span className="block text-ink-soft">
                      {label}. {text}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : weeks === 'loading' ? (
        <p className="skeleton-delay text-ink-soft">Đang coi có gì mới</p>
      ) : weeks ? (
        <p>Tuần này chưa có gì mới.</p>
      ) : (
        <div className="space-y-2">
          <p>Chưa tải được tin mới.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setWeeks('loading')
              setTries(tries + 1)
            }}
          >
            Thử lại
          </Button>
        </div>
      )}
      {updatedAt ? (
        <p className="text-ink-soft tabular-nums">Danh sách chỗ chơi cập nhật ngày {fmtDate(dayOf(updatedAt))}.</p>
      ) : null}
    </section>
  )
}
