import { divIcon, type LatLngBounds, type LeafletKeyboardEvent, type Map as LeafletMap, latLngBounds } from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { Marker, useMapEvents } from 'react-leaflet'
import { cluster } from '../lib/cluster'
import type { LatLng } from '../types'

export interface Dot extends LatLng {
  id: string
  name: string
}

const MAX_FIT = 16
export const FIT = { padding: [48, 48] as [number, number], maxZoom: MAX_FIT }
export const boundsOf = (dots: LatLng[]): LatLngBounds =>
  latLngBounds(dots.map((p): [number, number] => [p.lat, p.lng]))

const icon = (count: number, on: boolean) =>
  divIcon({
    className: '',
    iconSize: [48, 48],
    html: `<span class="map-pin ${count > 1 ? '' : 'map-spot'} ${on ? 'map-on' : ''}"><span>${count > 1 ? count : ''}</span></span>`,
  })

interface Props {
  dots: Dot[]
  picked: string[]
  onPick: (ids: string[]) => void
  /** Đổi giá trị này thì bản đồ tự lùi ra cho thấy hết các chấm. */
  sig?: string
  onMove?: (camera: { center: LatLng; zoom: number }) => void
}

/**
 * Các chấm trên bản đồ, gom cụm khi sát nhau. Chạm cụm thì phóng vào, chạm chấm thì chọn chỗ đó.
 * Chỉ vẽ những cụm đang nằm trong khung nhìn, nên kéo bản đồ hơn 400 chỗ vẫn nhẹ.
 */
export function ClusterDots({ dots, picked, onPick, sig = '', onMove }: Props) {
  const read = (map: LeafletMap) => ({ zoom: map.getZoom(), bounds: map.getBounds().pad(0.25) })
  const map: LeafletMap = useMapEvents({
    moveend: () => {
      setView(read(map))
      const { lat, lng } = map.getCenter()
      onMove?.({ center: { lat, lng }, zoom: map.getZoom() })
    },
    click: () => onPick([]),
  })
  const [view, setView] = useState(() => read(map))
  const last = useRef(sig)
  useEffect(() => {
    if (last.current === sig) return
    last.current = sig
    if (dots.length > 0) map.fitBounds(boundsOf(dots), FIT)
  }, [sig, dots, map])

  const byId = new Map(dots.map((d) => [d.id, d]))
  const seen = cluster(dots, view.zoom).filter((c) => view.bounds.contains([c.lat, c.lng]))
  return seen.map((c) => {
    const inside = c.ids.flatMap((id) => byId.get(id) ?? [])
    const open = () => {
      const bounds = boundsOf(inside)
      // Phóng hết cỡ mà vẫn dính nhau thì liệt kê ra luôn.
      const next = Math.min(map.getBoundsZoom(bounds), MAX_FIT)
      if (c.ids.length > 1 && next > map.getZoom()) map.fitBounds(bounds, FIT)
      else onPick(c.ids)
    }
    const name = c.ids.length > 1 ? `${c.ids.length} chỗ, chạm để phóng vào` : (inside[0]?.name ?? '')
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
          click: open,
          keydown: ({ originalEvent: e }: LeafletKeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== ' ') return
            e.preventDefault()
            open()
            // Phóng vào thì cụm này biến mất, giữ bàn phím lại trên bản đồ.
            if (c.ids.length > 1) map.getContainer().focus({ preventScroll: true })
          },
        }}
      />
    )
  })
}
