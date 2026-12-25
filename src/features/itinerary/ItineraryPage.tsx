import { Stamp } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { useNow } from '../../lib/clock'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { Confirm } from '../../ui/Confirm'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { stampPath } from '../passport/ConfirmTrip'
import { KeoDetail } from './KeoDetail'
import { isSame } from './plan'
import { ShareKeo } from './ShareKeo'

/** Lịch trình của một kèo đã chốt trên máy này. */
export default function ItineraryPage() {
  const { id = '', start = '' } = useParams()
  const navigate = useNavigate()
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const plans = useUser((s) => s.data.plans)
  const update = useUser((s) => s.update)
  const status = useCatalog((s) => s.status)
  const now = useNow()

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  const keo = plans.find((p) => p.keo.id === id && String(p.keo.start) === start)?.keo
  if (!keo) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy kèo này</h1>
        <p>Kèo này đã bị bỏ hoặc nằm trên máy khác.</p>
        <Button onClick={() => navigate('/')}>Bốc kèo mới</Button>
      </div>
    )
  }

  const drop = () => {
    update({ plans: plans.filter((p) => !isSame(p.keo, keo)) })
    navigate('/', { replace: true })
  }

  return (
    <KeoDetail
      keo={keo}
      home={home}
      actions={
        <div className="space-y-3">
          {keo.start <= now ? (
            <Button variant="secondary" className="w-full" onClick={() => navigate(stampPath(keo))}>
              <Stamp size={20} aria-hidden="true" />
              Đóng dấu các chỗ đã ghé
            </Button>
          ) : null}
          <ShareKeo keo={keo} />
          <Confirm
            label="Bỏ kèo này"
            question="Bỏ kèo này khỏi máy nha? Bỏ rồi thì không lấy lại lịch trình được."
            yes="Bỏ kèo"
            onYes={drop}
          />
        </div>
      }
    />
  )
}
