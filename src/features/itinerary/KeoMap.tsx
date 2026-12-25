import 'leaflet/dist/leaflet.css'
import { Browser, divIcon } from 'leaflet'
import { AttributionControl, MapContainer, Marker, Polyline, TileLayer, ZoomControl } from 'react-leaflet'
import { TILES } from '../../lib/tiles'
import type { LatLng } from '../../types'

export interface MapPoint extends LatLng {
  key: string
  label: string
  name: string
}

interface Props {
  points: MapPoint[]
}

/** Vòng tròn đánh số theo thứ tự ghé, vùng chạm 48px. */
const pin = (label: string) =>
  divIcon({ className: '', iconSize: [48, 48], html: `<span class="map-pin"><span>${label}</span></span>` })

/** Bản đồ các chặng. Trên máy cảm ứng không kéo bằng một ngón để khỏi kẹt lúc cuộn trang. */
export default function KeoMap({ points }: Props) {
  const line = points.map((p): [number, number] => [p.lat, p.lng])
  return (
    <MapContainer
      bounds={line}
      boundsOptions={{ padding: [40, 40], maxZoom: 15 }}
      dragging={!Browser.mobile}
      scrollWheelZoom={false}
      attributionControl={false}
      zoomControl={false}
      className="isolate h-72 rounded-card lg:h-map border border-line"
    >
      <TileLayer {...TILES} />
      <ZoomControl zoomInTitle="Phóng to" zoomOutTitle="Thu nhỏ" />
      <AttributionControl prefix={false} />
      <Polyline positions={line} className="map-line" />
      {points.map((p) => (
        <Marker
          key={p.key}
          position={[p.lat, p.lng]}
          icon={pin(p.label)}
          title={p.name}
          alt={`${p.label}. ${p.name}`}
        />
      ))}
    </MapContainer>
  )
}
