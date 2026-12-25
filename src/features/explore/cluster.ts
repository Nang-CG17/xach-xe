import type { LatLng } from '../../types'

export interface Cluster extends LatLng {
  key: string
  ids: string[]
}

/** Toạ độ trên mặt bản đồ (Web Mercator), tính bằng điểm ảnh ở mức phóng này. */
function project({ lat, lng }: LatLng, zoom: number): [number, number] {
  const size = 256 * 2 ** zoom
  const sin = Math.sin((lat * Math.PI) / 180)
  return [((lng + 180) / 360) * size, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size]
}

/** Gom những điểm chạm vào nhau trên màn hình thành một cụm. radius tính bằng điểm ảnh, bằng vùng chạm của một chấm. */
export function cluster(points: (LatLng & { id: string })[], zoom: number, radius = 44): Cluster[] {
  const out: (Cluster & { x: number; y: number })[] = []
  for (const p of points) {
    const [x, y] = project(p, zoom)
    const near = out.find((c) => Math.abs(c.x - x) < radius && Math.abs(c.y - y) < radius)
    if (near) near.ids.push(p.id)
    else out.push({ key: p.id, lat: p.lat, lng: p.lng, ids: [p.id], x, y })
  }
  return out.map(({ x: _x, y: _y, ...c }) => c)
}
