import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getNow } from '../../lib/clock'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { useWeather } from '../../store/weather'
import type { Ask } from '../../types'
import { BackButton } from '../../ui/BackButton'
import { CatalogError } from '../../ui/CatalogError'
import { focusOnShow, revealOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { TextField } from '../../ui/TextField'
import { HomePicker } from '../home/HomePicker'
import { QuickForm } from '../keo/QuickForm'
import { roundCtx } from '../keo/round'
import { cleanName, MAX_NAME } from './protocol'
import { createRoom, drawDeck, INVITE } from './room'
import { useRooms } from './rooms'
import { useRoomsReady } from './useRoomsReady'

/** Mở phòng (/choi-chung/mo) hoặc chơi chuyền một máy (/choi-chung/chuyen-may). */
export default function NewRoomPage() {
  const local = useLocation().pathname.endsWith('chuyen-may')
  const ready = useRoomsReady()
  const userReady = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const update = useUser((s) => s.update)
  const status = useCatalog((s) => s.status)
  if (!ready || !userReady || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  if (!home) {
    return (
      <div className="space-y-4">
        <BackButton fallback="/choi-chung" />
        <h1 className="text-h1 font-bold text-balance">Bạn xuất phát từ khu nào?</h1>
        <p>Để mình chọn mấy chỗ vừa tầm cho cả nhóm. Khu này chỉ lưu trên máy bạn, không gửi cho ai.</p>
        <HomePicker current={null} onPick={(next) => update({ home: next })} />
      </div>
    )
  }
  return <NewRoom key={String(local)} local={local} />
}

function NewRoom({ local }: { local: boolean }) {
  const navigate = useNavigate()
  const data = useUser((s) => s.data)
  const catalog = useCatalog((s) => s.catalog)
  const weather = useWeather(data.home, catalog)
  const lastName = useRooms((s) => s.name)
  const put = useRooms((s) => s.put)
  const [name, setName] = useState(lastName)
  const [problem, setProblem] = useState<'name' | 'few' | null>(null)
  /** Bấm lần nữa mà vẫn thiếu chỗ thì khung báo phải hiện lại từ đầu, không thì tưởng nút hỏng. */
  const [tries, setTries] = useState(0)
  const top = useRef<HTMLDivElement>(null)

  const start = (ask: Ask) => {
    if (cleanName(name) === '') {
      setProblem('name')
      requestAnimationFrame(() => revealOnShow(top.current?.querySelector('input') ?? null))
      return
    }
    if (!catalog || !data.home) return
    const now = getNow()
    const deck = drawDeck(ask, roundCtx(catalog, data, data.home, weather.data, now))
    if (!deck) {
      setTries((n) => n + 1)
      return setProblem('few')
    }
    const room = createRoom(name, ask, deck, local, now)
    put(room, cleanName(name))
    navigate(`/phong/${room.info.id}${local ? '' : INVITE}`, { replace: true })
  }

  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback="/choi-chung" />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          {local ? 'Chuyền máy' : 'Mở phòng'}
        </h1>
        <p className="mt-1 text-ink-soft">
          {local ? 'Bạn quẹt trước, xong thì đưa máy cho người kế.' : 'Chọn xong mình đưa link để gửi cả nhóm.'}
        </p>
      </header>
      {problem === 'few' ? (
        <p
          key={tries}
          ref={revealOnShow}
          role="alert"
          tabIndex={-1}
          className="rounded-card border-2 border-warn bg-surface p-4"
        >
          Giờ đó ít chỗ hợp quá, không đủ để quẹt. Đổi giờ đi hoặc bỏ bớt mục "Kén thêm chút" nha.
        </p>
      ) : null}
      <QuickForm
        last={data.round?.ask ?? null}
        resume={false}
        group
        disabled={!catalog}
        action={local ? 'Bắt đầu quẹt' : 'Mở phòng'}
        onSubmit={start}
      >
        <div ref={top}>
          <TextField
            label="Bạn tên gì?"
            value={name}
            maxLength={MAX_NAME}
            placeholder="tên cả nhóm hay gọi"
            error={problem === 'name' ? 'Cho mình cái tên để cả nhóm biết ai đã quẹt.' : undefined}
            onChange={(e) => {
              setName(e.target.value)
              setProblem(null)
            }}
          />
        </div>
      </QuickForm>
    </div>
  )
}
