import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNow, useNow } from '../../lib/clock'
import { useCatalog } from '../../store/catalog'
import type { Round } from '../../store/data'
import { useUser } from '../../store/user'
import { useWeather } from '../../store/weather'
import type { Ask } from '../../types'
import { CatalogError } from '../../ui/CatalogError'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { HomePicker } from '../home/HomePicker'
import { isSame, planPath, upcoming } from '../itinerary/plan'
import { NextPlan } from './NextPlan'
import { QuickForm } from './QuickForm'
import { RoundView } from './RoundView'
import { drawRound, isStale, reroll, sameAsk } from './round'

export default function KeoPage() {
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const round = useUser((s) => s.data.round)
  const plans = useUser((s) => s.data.plans)
  const update = useUser((s) => s.update)
  const catalog = useCatalog((s) => s.catalog)
  const status = useCatalog((s) => s.status)
  const weather = useWeather(home, catalog)
  const now = useNow()
  const navigate = useNavigate()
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
  const next = upcoming(plans, now)
  // Chốt một kèo là xong lượt đó. Bỏ kèo đã chốt thì ba thẻ cũ hiện lại.
  const settled = round?.keos.some((k) => plans.some((p) => isSame(p.keo, k)))
  const active = round && !settled && !isStale(round, now) ? round : null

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
        onPick={(keo) => {
          update({ plans: [{ keo, savedAt: getNow(), status: 'planned' }, ...plans] })
          navigate(planPath(keo))
        }}
      />
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-h1 font-bold text-balance">Cuối tuần đi đâu?</h1>
      {next ? <NextPlan keo={next} now={now} /> : null}
      {status === 'error' ? <CatalogError /> : null}
      <QuickForm last={round?.ask ?? null} disabled={!catalog} onSubmit={draw} />
    </div>
  )
}
