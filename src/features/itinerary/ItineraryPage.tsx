import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { revealOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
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
  const [asking, setAsking] = useState(false)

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
          <ShareKeo keo={keo} />
          {asking ? (
            <div className="space-y-3 rounded-card border border-line bg-surface p-4">
              <p ref={revealOnShow} tabIndex={-1} className="outline-none">
                Bỏ kèo này khỏi máy nha? Bỏ rồi thì không lấy lại lịch trình được.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setAsking(false)}>
                  Giữ lại
                </Button>
                <Button variant="danger" onClick={drop}>
                  Bỏ kèo
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => setAsking(true)}>
              Bỏ kèo này
            </Button>
          )}
        </div>
      }
    />
  )
}
