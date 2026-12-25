import 'leaflet/dist/leaflet.css'
import { divIcon, type LatLngBounds, type Map as LeafletMap, latLngBounds } from 'leaflet'
import { X } from 'lucide-react'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { AttributionControl, MapContainer, Marker, TileLayer, useMap, useMapEvents, ZoomControl } from 'react-leaflet'
import { TILES } from '../../lib/tiles'
import type { LatLng } from '../../types'
import { cluster } from './cluster'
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

const MAX_FIT = 16
const boundsOf = (items: Item[]) => latLngBounds(items.map(({ place: p }): [number, number] => [p.lat, p.lng]))
const fit = (map: LeafletMap, bounds: LatLngBounds, animate = true) =>
  map.fitBounds(bounds, { padding: [48, 48], maxZoom: MAX_FIT, animate })

/** Bản đồ toàn kho. Chạm cụm thì phóng vào, chạm một chấm thì hiện thẻ của chỗ đó. */
export default function PlacesMap({ items, center, sig, filtered, now, showKm }: Props) {
  const picked = useExplore((s) => s.picked)
  const pick = useExplore((s) => s.pick)
  const camera = useExplore((s) => s.camera)
  const shown = items.filter((x) => picked.includes(x.place.id))
  const card = useRef<HTMLDivElement>(null)
  const start = camera ?? { center, zoom: 12 }
  return (
    <div>
      <MapContainer
        {...(!camera && filtered && items.length > 0
          ? { bounds: boundsOf(items), boundsOptions: { padding: [48, 48], maxZoom: MAX_FIT } }
          : { center: [start.center.lat, start.center.lng], zoom: start.zoom })}
        attributionControl={false}
        zoomControl={false}
        className="isolate h-[62dvh] min-h-80 rounded-card border border-line"
      >
        <TileLayer {...TILES} />
        <ZoomControl zoomInTitle="Phóng to" zoomOutTitle="Thu nhỏ" />
        <AttributionControl prefix={false} position="topright" />
        <KeepInSight picked={picked} items={items} card={card} />
        <Dots items={items} sig={sig} picked={picked} onPick={pick} />
      </MapContainer>
      {shown.length > 0 ? (
        <div
          ref={card}
          className="fixed inset-x-0 bottom-nav z-[1000] mx-auto max-h-[40dvh] max-w-app space-y-2 overflow-y-auto overscroll-contain rounded-t-sheet border-t-2 border-line-strong bg-bg p-2"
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

const icon = (count: number, on: boolean) =>
  divIcon({
    className: '',
    iconSize: [48, 48],
    html: `<span class="map-pin ${count > 1 ? '' : 'map-spot'} ${on ? 'map-on' : ''}"><span>${count > 1 ? count : ''}</span></span>`,
  })

interface DotsProps {
  items: Item[]
  sig: string
  picked: string[]
  onPick: (ids: string[]) => void
}

/** Chỉ vẽ những cụm đang nằm trong khung nhìn, nên kéo bản đồ hơn 400 chỗ vẫn nhẹ. */
function Dots({ items, sig, picked, onPick }: DotsProps) {
  const setCamera = useExplore((s) => s.setCamera)
  const read = (map: LeafletMap) => ({ zoom: map.getZoom(), bounds: map.getBounds().pad(0.25) })
  const map: LeafletMap = useMapEvents({
    moveend: () => {
      setView(read(map))
      const { lat, lng } = map.getCenter()
      setCamera({ center: { lat, lng }, zoom: map.getZoom() })
    },
    click: () => onPick([]),
  })
  const [view, setView] = useState(() => read(map))
  const last = useRef(sig)
  useEffect(() => {
    if (last.current === sig) return
    last.current = sig
    if (items.length > 0) fit(map, boundsOf(items))
  }, [sig, items, map])

  const byId = new Map(items.map((x) => [x.place.id, x]))
  const clusters = cluster(
    items.map((x) => x.place),
    view.zoom,
  ).filter((c) => view.bounds.contains([c.lat, c.lng]))

  return clusters.map((c) => {
    const inside = c.ids.flatMap((id) => byId.get(id) ?? [])
    const name = c.ids.length > 1 ? `${c.ids.length} chỗ, chạm để phóng vào` : (inside[0]?.place.name ?? '')
    return (
      <Marker
        key={`${c.key}-${c.ids.length}`}
        position={[c.lat, c.lng]}
        icon={icon(
          c.ids.length,
          c.ids.some((id) => picked.includes(id)),
        )}
        title={name}
        alt={name}
        eventHandlers={{
          click: () => {
            const bounds = boundsOf(inside)
            // Phóng hết cỡ mà vẫn dính nhau thì liệt kê ra luôn.
            const next = Math.min(map.getBoundsZoom(bounds), MAX_FIT)
            if (c.ids.length > 1 && next > map.getZoom()) fit(map, bounds)
            else onPick(c.ids)
          },
        }}
      />
    )
  })
}
