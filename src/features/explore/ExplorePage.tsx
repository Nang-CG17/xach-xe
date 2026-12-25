import { Heart, Search, SlidersHorizontal, X } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useNow } from '../../lib/clock'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { FilterSheet } from './FilterSheet'
import { countFilters, explore, type Filter } from './filter'
import { activeFilters } from './labels'
import { PlaceCard } from './PlaceCard'
import { useExplore } from './state'

/** Toàn bộ chỗ chơi: tìm, lọc, lưu lại. */
export default function ExplorePage() {
  const now = useNow()
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const wishlist = useUser((s) => s.data.wishlist)
  const hidden = useUser((s) => s.data.hidden)
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)
  const status = useCatalog((s) => s.status)
  const filter = useExplore((s) => s.filter)
  const set = useExplore((s) => s.set)
  const limit = useExplore((s) => s.limit)
  const more = useExplore((s) => s.more)
  const [filtering, setFiltering] = useState(false)
  // Gõ nhanh thì chữ hiện ngay, danh sách theo sau một nhịp.
  const settled = useDeferredValue(filter)

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />

  const items = explore(spots.values(), settled, { home, wishlist, hidden }, now)
  const chips = activeFilters(filter, dests)
  const onlyWish = filter.mine === 'wish'

  return (
    <div className="space-y-4">
      <h1 className="text-h1 font-bold">Khám phá</h1>
      <div className="relative">
        <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 text-ink-soft" />
        <input
          type="search"
          aria-label="Tìm chỗ chơi"
          value={filter.text}
          onChange={(e) => set({ text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          placeholder="cà phê yên tĩnh, quận 3"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={80}
          className="h-12 w-full rounded-control border-2 border-line-strong bg-surface pr-12 pl-10 placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden"
        />
        {filter.text ? (
          <button
            type="button"
            aria-label="Xoá chữ đang tìm"
            onClick={() => set({ text: '' })}
            className="press absolute top-0 right-0 flex size-12 items-center justify-center"
          >
            <X size={20} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setFiltering(true)}>
          <SlidersHorizontal size={20} aria-hidden="true" />
          Lọc{countFilters(filter) > 0 ? ` (${countFilters(filter)})` : ''}
        </Button>
        <button
          type="button"
          aria-pressed={onlyWish}
          onClick={() => set({ mine: onlyWish ? 'all' : 'wish' })}
          className={`press flex min-h-12 items-center justify-center gap-2 rounded-control border-2 px-4 font-semibold ${
            onlyWish ? 'border-ink bg-ink text-bg' : 'border-line-strong bg-surface'
          }`}
        >
          <Heart size={20} aria-hidden="true" />
          Muốn đi{wishlist.length > 0 ? ` (${wishlist.length})` : ''}
        </button>
      </div>
      {chips.length > 0 ? (
        <ul aria-label="Đang lọc theo" className="flex flex-wrap gap-2">
          {chips.map(({ key, label, off }) => (
            <li key={key}>
              <button
                type="button"
                aria-label={`Bỏ lọc ${label}`}
                onClick={() => set(off)}
                className="press flex min-h-12 items-center gap-2 rounded-full border-2 border-ink bg-ink px-4 font-semibold text-bg"
              >
                {label}
                <X size={20} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {items.length > 0 ? (
        <>
          <p role="status" className="text-ink-soft tabular-nums">
            {items.length} chỗ, {settled.text.trim() ? 'khớp nhất' : home ? 'gần bạn nhất' : 'gần trung tâm nhất'} đứng
            trước
          </p>
          <ul className="space-y-3">
            {items.slice(0, limit).map((item) => (
              <li key={item.place.id} className="lazy-row">
                <PlaceCard item={item} now={now} showKm={home !== null} />
              </li>
            ))}
          </ul>
          {items.length > limit ? (
            <Button ref={(el) => whenNear(el, more)} variant="secondary" className="w-full" onClick={more}>
              Xem thêm
            </Button>
          ) : null}
        </>
      ) : (
        <Nothing filter={settled} />
      )}
      {filtering ? (
        <FilterSheet count={items.length} hasHome={home !== null} onClose={() => setFiltering(false)} />
      ) : null}
    </div>
  )
}

/** Còn cách vài màn hình là vẽ thêm rồi, người cuộn không phải bấm. Nút vẫn bấm được bằng bàn phím. */
function whenNear(el: HTMLElement | null, run: () => void) {
  if (!el) return
  const watch = new IntersectionObserver((seen) => seen.some((x) => x.isIntersecting) && run(), {
    rootMargin: '1600px',
  })
  watch.observe(el)
  return () => watch.disconnect()
}

const EMPTY: Partial<Record<Filter['mine'], string>> = {
  wish: 'Thấy chỗ nào ưng thì bấm trái tim, nó nằm ở đây.',
  custom: 'Bạn chưa tự thêm chỗ nào.',
  hidden: 'Bạn chưa ẩn chỗ nào.',
}

/** Không có gì để hiện: nói vì sao và cho lối ra. */
function Nothing({ filter }: { filter: Filter }) {
  const reset = useExplore((s) => s.reset)
  const alone = filter.text.trim() === '' && countFilters(filter) === 1 ? EMPTY[filter.mine] : undefined
  return (
    <div role="status" className="space-y-3 rounded-card border border-line bg-surface p-4">
      <p>{alone ?? 'Không có chỗ nào khớp hết. Thử bớt một điều kiện xem.'}</p>
      <Button variant="secondary" onClick={reset}>
        {alone ? 'Dạo hết các chỗ' : 'Bỏ lọc'}
      </Button>
    </div>
  )
}
