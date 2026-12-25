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
import { stampable } from '../passport/stamp'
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
  const spots = useCatalog((s) => s.spots)
  const visits = useUser((s) => s.data.visits)
  const now = useNow()

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  const plan = plans.find((p) => p.keo.id === id && String(p.keo.start) === start)
  const keo = plan?.keo
  if (!keo) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy kèo này</h1>
        <p>Kèo này đã bị bỏ hoặc nằm trên máy khác.</p>
        <Button onClick={() => navigate('/')}>Bốc kèo mới</Button>
      </div>
    )
  }

  const canStamp = plan.status !== 'done' && stampable(keo, visits, (x) => spots.has(x)).length > 0

  const drop = () => {
    update((d) => ({ plans: d.plans.filter((p) => !isSame(p.keo, keo)) }))
    navigate('/', { replace: true })
  }

  return (
    <KeoDetail
      keo={keo}
      home={home}
      actions={
        <div className="space-y-3">
          {plan.status === 'done' ? (
            <p className="flex items-center gap-2 font-semibold">
              <Stamp size={20} aria-hidden="true" />
              Kèo này đóng dấu rồi
            </p>
          ) : null}
          {canStamp && keo.start <= now ? (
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
