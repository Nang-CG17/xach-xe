import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNow, useNow } from '../../lib/clock'
import { useCatalog } from '../../store/catalog'
import type { Round } from '../../store/data'
import { useUser } from '../../store/user'
import { useWeather } from '../../store/weather'
import type { Ask, Home } from '../../types'
import { CatalogError } from '../../ui/CatalogError'
import { focusOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { HomePicker } from '../home/HomePicker'
import { isSame, planPath, upcoming } from '../itinerary/plan'
import { ConfirmTrip } from '../passport/ConfirmTrip'
import { NextPlans } from './NextPlans'
import { QuickForm } from './QuickForm'
import { RoundView } from './RoundView'
import { drawRound, isStale, reroll, roundCtx, sameAsk } from './round'

export default function KeoPage() {
  const ready = useUser((s) => s.ready)
  const data = useUser((s) => s.data)
  const { home, round, plans } = data
  const update = useUser((s) => s.update)
  const catalog = useCatalog((s) => s.catalog)
  const status = useCatalog((s) => s.status)
  const weather = useWeather(home, catalog)
  const now = useNow()
  const navigate = useNavigate()
  const [choosing, setChoosing] = useState(false)
  const [flip, setFlip] = useState(false)
  /** Vừa bấm để tới màn hình chọn, cần đưa tiêu điểm theo. */
  const [moved, setMoved] = useState(false)

  if (!ready) return <PageSkeleton />
  const pickHome = (next: Home) => {
    update({ home: next })
    setMoved(true)
    window.scrollTo(0, 0)
  }
  if (!home) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Bạn xuất phát từ khu nào?</h1>
        <p>Xách Xe chọn giùm bạn 3 kèo đi chơi cuối tuần, kèm lịch trình, thời tiết và đường đi.</p>
        <p className="text-ink-soft">
          Cần biết khu để tính đường chạy xe. Chỉ lưu trên máy bạn, đổi lúc nào cũng được.
        </p>
        <HomePicker current={null} onPick={pickHome} />
      </div>
    )
  }

  const ctx = catalog ? roundCtx(catalog, data, home, weather.data, getNow()) : null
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
      <div className="space-y-6">
        {/* Vừa bốc xong thì để yên cho người ta coi kèo, lần sau mở lại mới hỏi. */}
        {flip ? null : <ConfirmTrip />}
        <RoundView
          key={active.keos.map((k) => k.id).join()}
          round={active}
          weather={weather}
          flip={flip}
          onReroll={() => {
            if (ctx) show(reroll(active, ctx))
          }}
          onChange={() => {
            setChoosing(true)
            setMoved(true)
            window.scrollTo(0, 0)
          }}
          onPick={(keo) => {
            update((d) => ({ plans: [{ keo, savedAt: getNow(), status: 'planned' }, ...d.plans] }))
            navigate(planPath(keo))
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 ref={moved ? focusOnShow : undefined} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
        Cuối tuần đi đâu?
      </h1>
      <ConfirmTrip />
      <NextPlans keos={upcoming(plans, now)} now={now} />
      {status === 'error' ? <CatalogError as="h2" /> : null}
      <QuickForm last={round?.ask ?? null} resume={active !== null} disabled={!catalog} onSubmit={draw} />
    </div>
  )
}
