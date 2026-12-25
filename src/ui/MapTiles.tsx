import { useState } from 'react'
import { TileLayer } from 'react-leaflet'
import { TILES } from '../lib/tiles'

/** Nền bản đồ. Không tải được ô nào thì nói rõ, chứ đừng để một khung trống. */
export function MapTiles() {
  const [state, setState] = useState<'wait' | 'ok' | 'bad'>('wait')
  return (
    <>
      <TileLayer
        {...TILES}
        eventHandlers={{
          tileload: () => setState('ok'),
          tileerror: () => setState((old) => (old === 'ok' ? old : 'bad')),
        }}
      />
      {state === 'bad' ? (
        <p
          role="status"
          className="pointer-events-none absolute inset-x-3 bottom-8 z-[900] rounded-control border border-line bg-surface p-3 text-small text-ink"
        >
          Nền bản đồ chưa tải được. Các chấm vẫn nằm đúng chỗ.
        </p>
      ) : null}
    </>
  )
}
