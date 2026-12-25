import { BookmarkPlus } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { getNow, useNow } from '../../lib/clock'
import { HCM_CENTER } from '../../lib/geo'
import { decodeKeo } from '../../lib/share'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import type { Home } from '../../types'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { KeoDetail } from './KeoDetail'
import { isSame, planPath } from './plan'
import { restoreKeo } from './shared'

/** Người nhận chưa chọn khu thì chỉ cần một điểm để hỏi dự báo. */
const CENTER: Home = { label: 'Sài Gòn', ...HCM_CENTER }

/** Kèo người khác gửi. Xem được ngay, không bắt chọn khu trước. */
export default function SharedKeoPage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const now = useNow()
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const plans = useUser((s) => s.data.plans)
  const update = useUser((s) => s.update)
  const status = useCatalog((s) => s.status)
  const spots = useCatalog((s) => s.spots)
  const dests = useCatalog((s) => s.dests)

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  const shared = decodeKeo(code)
  const keo = shared && restoreKeo(shared, spots, dests)
  if (!keo) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không mở được kèo này</h1>
        <p>Link này bị thiếu hoặc quá cũ nên mình không mở được kèo.</p>
        <Button onClick={() => navigate('/')}>Bốc kèo mới</Button>
      </div>
    )
  }

  const saved = plans.some((p) => isSame(p.keo, keo))
  const save = () => {
    if (!saved) update((d) => ({ plans: [{ keo, savedAt: getNow(), status: 'planned' }, ...d.plans] }))
    navigate(planPath(keo), { replace: true })
  }

  return (
    <KeoDetail
      keo={keo}
      home={home ?? CENTER}
      intro={keo.end < now ? 'Kèo này qua ngày đi rồi, coi cho biết thôi nha.' : 'Có người rủ bạn đi kèo này nè.'}
      actions={
        <Button variant="secondary" className="w-full" onClick={save}>
          <BookmarkPlus size={20} aria-hidden="true" />
          {saved ? 'Mở kèo đã lưu' : 'Lưu kèo vào máy'}
        </Button>
      }
    />
  )
}
