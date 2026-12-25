import { useState } from 'react'
import { getNow } from '../../lib/clock'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import type { Ask } from '../../types'
import { Button } from '../../ui/Button'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { HomePicker } from '../home/HomePicker'
import { QuickForm } from './QuickForm'
import { drawRound } from './round'

export default function KeoPage() {
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const round = useUser((s) => s.data.round)
  const update = useUser((s) => s.update)
  const catalog = useCatalog((s) => s.catalog)
  const status = useCatalog((s) => s.status)
  const load = useCatalog((s) => s.load)
  const [choosing, setChoosing] = useState(false)

  if (!ready) return <PageSkeleton />
  if (!home) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Bạn xuất phát từ khu nào?</h1>
        <p className="text-ink-soft">Để mình tính đường chạy xe. Chỉ lưu trên máy bạn, đổi lúc nào cũng được.</p>
        <HomePicker current={null} onPick={(next) => update({ home: next })} />
      </div>
    )
  }

  const draw = (ask: Ask) => {
    if (!catalog) return
    update({
      round: drawRound(ask, { ...catalog, home, weather: null, visits: [], wishlist: [], hidden: [], now: getNow() }),
    })
    setChoosing(false)
    window.scrollTo(0, 0)
  }

  if (round && !choosing) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold">Kèo của bạn</h1>
        <ul className="list-disc pl-5">
          {round.keos.map((k) => (
            <li key={k.id}>{k.title}</li>
          ))}
        </ul>
        <Button variant="secondary" className="w-full" onClick={() => setChoosing(true)}>
          Đổi lựa chọn
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-h1 font-bold text-balance">Cuối tuần đi đâu?</h1>
      {status === 'error' ? (
        <div role="alert" className="space-y-3 rounded-card border border-line bg-surface p-4">
          <p>Chưa tải được danh sách chỗ chơi. Coi lại mạng rồi thử lại nha.</p>
          <Button variant="secondary" onClick={() => void load()}>
            Thử lại
          </Button>
        </div>
      ) : null}
      <QuickForm last={round?.ask ?? null} disabled={!catalog} onSubmit={draw} />
    </div>
  )
}
