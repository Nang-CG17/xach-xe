import 'leaflet/dist/leaflet.css'
import { Browser } from 'leaflet'
import { useState } from 'react'
import { AttributionControl, MapContainer, TileLayer, ZoomControl } from 'react-leaflet'
import { TILES } from '../../lib/tiles'
import type { Visit } from '../../types'
import { boundsOf, ClusterDots, FIT } from '../../ui/ClusterDots'

/** Bản đồ nơi đã đi. Nằm giữa trang dài nên trên máy cảm ứng không kéo bằng một ngón, để khỏi kẹt lúc cuộn. */
export default function BeenMap({ visits }: { visits: Visit[] }) {
  const [picked, setPicked] = useState<string[]>([])
  const dots = [...new Map(visits.map((v) => [v.placeId, { id: v.placeId, ...v.place }])).values()]
  const names = dots.filter((d) => picked.includes(d.id)).map((d) => d.name)
  return (
    <div className="space-y-2">
      <MapContainer
        bounds={boundsOf(dots)}
        boundsOptions={{ ...FIT, maxZoom: 13 }}
        dragging={!Browser.mobile}
        scrollWheelZoom={false}
        attributionControl={false}
        zoomControl={false}
        className="isolate h-72 rounded-card lg:h-map border border-line"
      >
        <TileLayer {...TILES} />
        <ZoomControl zoomInTitle="Phóng to" zoomOutTitle="Thu nhỏ" />
        <AttributionControl prefix={false} />
        <ClusterDots dots={dots} picked={picked} onPick={setPicked} />
      </MapContainer>
      <p role="status" className="text-ink-soft">
        {names.length > 0 ? names.join(', ') : `${dots.length} chỗ đã tới. Chạm vào chấm để coi tên.`}
      </p>
    </div>
  )
}
