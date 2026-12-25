import 'leaflet/dist/leaflet.css'
import { X } from 'lucide-react'
import { type RefObject, useEffect, useRef } from 'react'
import { AttributionControl, MapContainer, TileLayer, useMap, ZoomControl } from 'react-leaflet'
import { TILES } from '../../lib/tiles'
import type { LatLng } from '../../types'
import { boundsOf, ClusterDots, FIT } from '../../ui/ClusterDots'
import type { Item } from './filter'
import { PlaceCard } from './PlaceCard'
import { useExplore } from './state'

interface Props {
  items: Item[]
  /** Nhìn vào đâu khi chưa lọc gì. */
  center: LatLng
  /** Đổi khi điều kiện lọc đổi: bản đồ tự lùi ra cho thấy hết kết quả. */
  sig: string
  /** Đang có điều kiện lọc hay không. */
  filtered: boolean
  now: number
  showKm: boolean
}

/** Bản đồ toàn kho. Chạm cụm thì phóng vào, chạm một chấm thì hiện thẻ của chỗ đó. */
export default function PlacesMap({ items, center, sig, filtered, now, showKm }: Props) {
  const picked = useExplore((s) => s.picked)
  const pick = useExplore((s) => s.pick)
  const camera = useExplore((s) => s.camera)
  const setCamera = useExplore((s) => s.setCamera)
  const dots = items.map((x) => x.place)
  const shown = items.filter((x) => picked.includes(x.place.id))
  const card = useRef<HTMLDivElement>(null)
  const start = camera ?? { center, zoom: 12 }
  return (
    <div className="relative">
      <MapContainer
        {...(!camera && filtered && items.length > 0
          ? { bounds: boundsOf(dots), boundsOptions: FIT }
          : { center: [start.center.lat, start.center.lng], zoom: start.zoom })}
        attributionControl={false}
        zoomControl={false}
        className="isolate h-[62dvh] min-h-80 rounded-card lg:h-map border border-line"
      >
        <TileLayer {...TILES} />
        <ZoomControl zoomInTitle="Phóng to" zoomOutTitle="Thu nhỏ" />
        <AttributionControl prefix={false} position="topright" />
        <KeepInSight picked={picked} items={items} card={card} />
        <ClusterDots dots={dots} sig={sig} picked={picked} onPick={pick} onMove={setCamera} />
      </MapContainer>
      {shown.length > 0 ? (
        <div
          ref={card}
          className="fixed inset-x-0 bottom-nav z-[1000] mx-auto max-h-[40dvh] max-w-app space-y-2 overflow-y-auto overscroll-contain rounded-t-sheet border-t-2 border-line-strong bg-bg p-2 lg:absolute lg:inset-x-3 lg:bottom-3 lg:rounded-card lg:border-2"
        >
          <div className="flex items-center justify-between pl-2">
            <p role="status" className="font-semibold">
              {shown.length > 1 ? `${shown.length} chỗ sát nhau` : 'Chỗ bạn vừa chọn'}
            </p>
            <button
              type="button"
              aria-label="Đóng thẻ"
              onClick={() => pick([])}
              className="press flex size-12 items-center justify-center"
            >
              <X size={24} aria-hidden="true" />
            </button>
          </div>
          {shown.map((item) => (
            <PlaceCard key={item.place.id} item={item} now={now} showKm={showKm} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

interface RevealProps {
  picked: string[]
  items: Item[]
  card: RefObject<HTMLDivElement | null>
}

/** Thẻ vừa hiện mà che mất chấm đã chọn thì dời bản đồ cho chấm lên giữa khoảng còn thấy. Đóng thẻ thì trả bàn phím về bản đồ. */
function KeepInSight({ picked, items, card }: RevealProps) {
  const map = useMap()
  const had = useRef(false)
  useEffect(() => {
    if (picked.length === 0) {
      if (had.current && document.activeElement === document.body) map.getContainer().focus({ preventScroll: true })
      had.current = false
      return
    }
    had.current = true
    const at = items.find((x) => x.place.id === picked[0])?.place
    if (!at || !card.current) return
    const top = map.getContainer().getBoundingClientRect().top
    const cover = card.current.getBoundingClientRect().top
    const y = top + map.latLngToContainerPoint([at.lat, at.lng]).y
    if (y > cover - 32) map.panBy([0, y - (Math.max(top, 0) + cover) / 2])
  }, [picked, items, card, map])
  return null
}
