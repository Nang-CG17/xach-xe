import { Heart } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNow } from '../../lib/clock'
import { encodeKeo } from '../../lib/share'
import { useCatalog } from '../../store/catalog'
import { useUser } from '../../store/user'
import { useWeather } from '../../store/weather'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { focusOnShow, revealOnShow } from '../../ui/focus'
import { roundCtx } from '../keo/round'
import { useCardName } from './DeckCard'
import { LinkStatus } from './LinkStatus'
import { outcome, type Score } from './protocol'
import { isHost, keoFor, type Room, setFinal } from './room'
import type { RoomLink } from './useRoomLink'

interface Props {
  room: Room
  link: RoomLink
  /** Vừa chốt xong rồi chủ phòng đổi ý. */
  reopened: boolean
  onChange: (fn: (r: Room) => Room) => void
}

/** Không có chỗ nào ai cũng thích thì bày chừng này chỗ nhiều phiếu nhất. */
const TOP = 3

/** Kết quả: chỗ cả nhóm thích, không có thì chỗ nhiều phiếu nhất. Chủ phòng chọn một rồi chốt. */
export function ResultView({ room, link, reopened, onChange }: Props) {
  const navigate = useNavigate()
  const { voters, all, rest } = outcome(room.ballots, room.info.deck)
  const nameOf = useCardName()
  const host = isHost(room)
  const shown = all.length > 0 ? all : rest.slice(0, TOP)
  const others = all.length > 0 ? rest.slice(0, TOP) : []
  // Chọn sẵn chỗ đứng đầu lúc mở ra rồi giữ nguyên: phiếu tới muộn đổi thứ hạng cũng không được đổi chỗ sắp chốt.
  const [first] = useState(shown[0]?.key ?? null)
  const [choice, setChoice] = useState(first)
  const lost = rest.find((s) => s.key === choice && !shown.includes(s) && !others.includes(s))
  const title =
    all.length > 0
      ? all.length > 1
        ? `Có ${all.length} chỗ ai cũng thích`
        : 'Ai cũng thích chỗ này'
      : shown.length > 0
        ? 'Chưa có chỗ ai cũng thích'
        : 'Không ai thích chỗ nào hết'
  const row = (s: Score) => (
    <ScoreRow
      key={s.key}
      name={nameOf(s.key)}
      text={s.likes === voters ? `Cả ${voters} người thích` : `${s.likes} trên ${voters} người thích`}
      pick={host ? { on: s.key === choice, set: () => setChoice(s.key) } : null}
    />
  )
  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback="/choi-chung" />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          {title}
        </h1>
        <p className="mt-1 text-ink-soft">
          {shown.length === 0
            ? 'Kén ghê. Mở phòng khác với giờ hoặc kiểu chơi khác thử coi.'
            : all.length > 0
              ? 'Hợp nhau vậy còn chờ gì nữa.'
              : 'Đây là mấy chỗ được nhiều phiếu nhất.'}
        </p>
      </header>
      <fieldset className="min-w-0 space-y-6">
        <legend className="sr-only">{host ? 'Chọn chỗ để chốt' : 'Chỗ được thích'}</legend>
        {shown.length > 0 ? <ul className="space-y-3">{shown.map(row)}</ul> : null}
        {others.length > 0 || lost ? (
          <section aria-labelledby="gan-dc" className="space-y-3">
            <h2 id="gan-dc" className="text-title font-semibold">
              Suýt được
            </h2>
            <ul className="space-y-3">{[...others, ...(lost ? [lost] : [])].map(row)}</ul>
          </section>
        ) : null}
      </fieldset>
      {host && shown.length > 0 && shown[0]?.key !== first ? (
        <p role="status" className="font-semibold">
          Có phiếu mới tới nên thứ hạng vừa đổi. Coi lại rồi hẵng chốt nha.
        </p>
      ) : null}
      {host && choice ? <Decide room={room} choice={choice} onChange={onChange} /> : null}
      {!host && shown.length > 0 ? (
        <p role="status" className="font-semibold">
          {reopened
            ? `${room.info.hostName} đang đổi chỗ khác. Chốt lại xong là lịch trình mới hiện ở đây.`
            : `Chờ ${room.info.hostName} chốt rồi lịch trình hiện ở đây.`}
        </p>
      ) : null}
      {host ? null : (
        <LinkStatus link={link}>
          <p>Nối lại được là thấy kèo liền. Gấp thì nhờ {room.info.hostName} gửi link kèo cho bạn.</p>
        </LinkStatus>
      )}
      {shown.length === 0 ? (
        <Button onClick={() => navigate(room.local ? '/choi-chung/chuyen-may' : '/choi-chung/mo')}>
          {room.local ? 'Chơi ván khác' : 'Mở phòng khác'}
        </Button>
      ) : null}
    </div>
  )
}

/** Nút chốt: ghép lịch trình, lưu vào máy chủ phòng và gửi cho cả nhóm. */
function Decide({ room, choice, onChange }: Pick<Props, 'room' | 'onChange'> & { choice: string }) {
  const data = useUser((s) => s.data)
  const update = useUser((s) => s.update)
  const catalog = useCatalog((s) => s.catalog)
  const weather = useWeather(data.home, catalog)
  const nameOf = useCardName()
  const [failed, setFailed] = useState<string | null>(null)
  const decide = () => {
    const { ask } = room
    if (!ask || !catalog || !data.home) return
    const now = getNow()
    const keo = keoFor(choice, ask, roundCtx(catalog, data, data.home, weather.data, now))
    const code = keo && encodeKeo(keo)
    if (!keo || !code) return setFailed(choice)
    update((d) => ({ plans: [{ keo, savedAt: now, status: 'planned' }, ...d.plans] }))
    onChange((r) => setFinal(r, code))
  }
  return (
    <>
      {failed === choice ? (
        <p ref={revealOnShow} role="alert" tabIndex={-1} className="rounded-card border-2 border-warn bg-surface p-4">
          Giờ này không ghép được lịch trình tới {nameOf(choice)} nữa. Chọn chỗ khác nha.
        </p>
      ) : null}
      <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
        <Button disabled={!catalog} onClick={decide}>
          <span>
            Chốt <span className="font-bold">{nameOf(choice)}</span>
          </span>
        </Button>
      </div>
    </>
  )
}

interface RowProps {
  name: string
  text: string
  /** Null là chỉ coi, không chọn được. */
  pick: { on: boolean; set: () => void } | null
}

function ScoreRow({ name, text, pick }: RowProps) {
  const body = (
    <>
      <Heart size={24} aria-hidden="true" className="shrink-0 fill-brand text-brand-deep" />
      <span className="min-w-0 flex-1">
        <span className="block text-lead font-semibold">{name}</span>
        <span className="block text-ink-soft tabular-nums">{text}</span>
      </span>
    </>
  )
  const box = 'flex items-center gap-3 rounded-card border-2 bg-surface p-4'
  if (!pick) return <li className={`${box} border-line`}>{body}</li>
  return (
    <li>
      <label
        className={`press cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-deep ${box} ${pick.on ? 'border-ink' : 'border-line-strong'}`}
      >
        {body}
        <input type="radio" name="chot" checked={pick.on} onChange={pick.set} className="size-6 shrink-0 accent-ink" />
      </label>
    </li>
  )
}
