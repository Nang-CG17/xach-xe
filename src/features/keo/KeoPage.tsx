import { useState } from 'react'
import { getNow, useNow } from '../../lib/clock'
import { useCatalog } from '../../store/catalog'
import type { Round } from '../../store/data'
import { useUser } from '../../store/user'
import { useWeather } from '../../store/weather'
import type { Ask } from '../../types'
import { Button } from '../../ui/Button'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { HomePicker } from '../home/HomePicker'
import { QuickForm } from './QuickForm'
import { RoundView } from './RoundView'
import { drawRound, isStale, reroll, sameAsk } from './round'

export default function KeoPage() {
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const round = useUser((s) => s.data.round)
  const update = useUser((s) => s.update)
  const catalog = useCatalog((s) => s.catalog)
  const status = useCatalog((s) => s.status)
  const load = useCatalog((s) => s.load)
  const weather = useWeather(home, catalog)
  const now = useNow()
  const [choosing, setChoosing] = useState(false)
  const [flip, setFlip] = useState(false)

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

  const ctx = catalog
    ? { ...catalog, home, weather: weather.data, visits: [], wishlist: [], hidden: [], now: getNow() }
    : null
  const active = round && !isStale(round, now) ? round : null

  const show = (next: Round) => {
    update({ round: next })
    setFlip(true)
    setChoosing(false)
    window.scrollTo(0, 0)
  }
  const draw = (ask: Ask) => {
    if (active && sameAsk(active.ask, ask)) setChoosing(false)
    else if (ctx) show(drawRound(ask, ctx))
  }

  if (active && !choosing) {
    if (status === 'loading') return <PageSkeleton />
    return (
      <RoundView
        key={active.keos.map((k) => k.id).join()}
        round={active}
        weather={weather}
        flip={flip}
        onReroll={() => {
          if (ctx) show(reroll(active, ctx))
        }}
        onChange={() => setChoosing(true)}
        onPick={() => {}}
      />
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
