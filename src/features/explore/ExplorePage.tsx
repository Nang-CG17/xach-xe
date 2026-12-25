import { Heart, List, Map as MapIcon, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { lazy, Suspense, useDeferredValue, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { HCM_CENTER } from '../../lib/geo'
import { useOnline } from '../../lib/useOnline'
import { useWide } from '../../lib/useWide'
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

const PlacesMap = lazy(() => import('./PlacesMap'))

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
  const view = useExplore((s) => s.view)
  const setView = useExplore((s) => s.setView)
  const online = useOnline()
  const wide = useWide()
  const mapBox = useRef<HTMLDivElement>(null)
  const [filtering, setFiltering] = useState(false)
  // Gõ nhanh thì chữ hiện ngay, danh sách theo sau một nhịp.
  const settled = useDeferredValue(filter)

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />

  const items = explore(spots.values(), settled, { home, wishlist, hidden }, now)
  // Nút Muốn đi ở trên đã tự nói rồi, khỏi hiện thêm một viên nữa.
  const chips = activeFilters(filter, dests).filter((c) => c.key !== 'mine' || filter.mine !== 'wish')
  const onlyWish = filter.mine === 'wish'
  const map = (
    <>
      {online ? null : <p>Mất mạng thì bản đồ chỉ có những phần đã xem. Danh sách thì vẫn đủ.</p>}
      <Suspense fallback={<div className="skeleton-delay h-[62dvh] min-h-80 rounded-card bg-line lg:h-map" />}>
        <PlacesMap
          items={items}
          center={home ?? HCM_CENTER}
          sig={JSON.stringify(settled)}
          filtered={settled.text.trim() !== '' || countFilters(settled) > 0}
          now={now}
          showKm={home !== null}
        />
      </Suspense>
      <p className="text-ink-soft">Vị trí là ước chừng. Muốn tới đúng chỗ thì mở chỗ đó ra rồi bấm Chỉ đường.</p>
    </>
  )

  return (
    <div data-wide className="lg:grid lg:grid-cols-2 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-8">
      <div className="space-y-4">
        {wide ? (
          // Danh sách tự dài thêm khi Tab tới cuối, không có lối này thì bàn phím khó mà ra tới bản đồ.
          <button
            type="button"
            onClick={() => mapBox.current?.querySelector<HTMLElement>('.leaflet-container')?.focus()}
            className="sr-only font-semibold text-brand-deep focus:not-sr-only focus:flex focus:min-h-12 focus:items-center"
          >
            Nhảy tới bản đồ
          </button>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="whitespace-nowrap text-h1 font-bold">Khám phá</h1>
          <Button
            variant="secondary"
            className="whitespace-nowrap lg:hidden"
            onClick={() => setView(view === 'map' ? 'list' : 'map')}
          >
            {view === 'map' ? (
              <List size={20} aria-hidden="true" className="max-[359px]:hidden" />
            ) : (
              <MapIcon size={20} aria-hidden="true" className="max-[359px]:hidden" />
            )}
            {view === 'map' ? 'Danh sách' : 'Bản đồ'}
          </Button>
        </div>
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
            <div className="flex items-center justify-between gap-4">
              <p role="status" className="text-ink-soft tabular-nums">
                {items.length} chỗ
                {view === 'map' && !wide
                  ? ''
                  : settled.text.trim()
                    ? ', khớp nhất trước'
                    : home
                      ? ', gần nhất trước'
                      : ', gần trung tâm trước'}
              </p>
              <Link
                to="/them-cho"
                className="press inline-flex min-h-12 shrink-0 items-center gap-1 font-semibold text-brand-deep"
              >
                <Plus size={20} aria-hidden="true" />
                Thêm chỗ
              </Link>
            </div>
            {view === 'map' && !wide ? (
              map
            ) : (
              <>
                <ul className="space-y-3">
                  {items.slice(0, limit).map((item) => (
                    <li key={item.place.id} data-row={item.place.id} className="lazy-row">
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
            )}
          </>
        ) : (
          <Nothing filter={settled} />
        )}
        {filtering ? (
          <FilterSheet count={items.length} hasHome={home !== null} onClose={() => setFiltering(false)} />
        ) : null}
      </div>
      {wide ? (
        <div ref={mapBox} className="sticky top-6 space-y-2 self-start">
          {map}
        </div>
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
  const navigate = useNavigate()
  const onlyText = countFilters(filter) === 0
  const alone = filter.text.trim() === '' && countFilters(filter) === 1 ? EMPTY[filter.mine] : undefined
  return (
    <div role="status" className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-4">
      <p>
        {alone ??
          (onlyText
            ? 'Mình chưa biết chỗ nào như vậy. Thử gõ ngắn lại xem.'
            : 'Không có chỗ nào khớp hết. Thử bớt một điều kiện xem.')}
      </p>
      <Button variant="secondary" onClick={reset}>
        {alone ? 'Dạo hết các chỗ' : onlyText ? 'Xoá chữ đang tìm' : 'Bỏ lọc'}
      </Button>
      {filter.mine === 'custom' || filter.text.trim() ? (
        <Button variant="secondary" onClick={() => navigate('/them-cho')}>
          <Plus size={20} aria-hidden="true" />
          Tự thêm chỗ này
        </Button>
      ) : null}
    </div>
  )
}
