import { useCatalog } from '../store/catalog'
import { Button } from './Button'

/** Chưa tải được kho địa điểm: nói rõ và cho thử lại ngay tại chỗ. */
export function CatalogError({ as: Title = 'h1' }: { as?: 'h1' | 'h2' }) {
  const load = useCatalog((s) => s.load)
  return (
    <div role="alert" className="space-y-3 rounded-card border border-line bg-surface p-4">
      <Title className="text-h2 font-bold text-balance">Chưa tải được danh sách chỗ chơi</Title>
      <p>Coi lại mạng rồi thử lại nha.</p>
      <Button variant="secondary" onClick={() => void load()}>
        Thử lại
      </Button>
    </div>
  )
}
