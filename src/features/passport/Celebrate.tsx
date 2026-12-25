import { Flag, Stamp, TrendingUp, TriangleAlert } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../ui/Button'
import { focusOnShow } from '../../ui/focus'
import type { Gain } from './stamp'

interface Props {
  gain: Gain
  names: string[]
  /** Có ảnh mà máy không lưu được. */
  photoLost: boolean
}

/** Khoảnh khắc ăn mừng ngay sau khi đóng dấu. Chỉ hiện một lần này. */
export function Celebrate({ gain, names, photoLost }: Props) {
  const navigate = useNavigate()
  const big = gain.badges.length > 0 || gain.level !== null || gain.challenge

  useEffect(() => {
    if (!big) return
    let stop = () => {}
    let alive = true
    void import('canvas-confetti').then(({ default: fire }) => {
      if (!alive) return
      stop = () => fire.reset()
      void fire({ particleCount: 90, spread: 75, origin: { y: 0.35 }, ticks: 48, disableForReducedMotion: true })
    })
    return () => {
      alive = false
      stop()
    }
  }, [big])

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-4 pt-4 text-center">
        <span
          aria-hidden="true"
          className="stamp-in flex size-32 -rotate-12 items-center justify-center rounded-full border-4 border-double border-brand-deep text-brand-deep"
        >
          <Stamp size={56} />
        </span>
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          {names.length > 1 ? `Đã đóng ${names.length} dấu` : `Đã đóng dấu ${names[0] ?? ''}`}
        </h1>
        <p className="text-lead font-semibold tabular-nums">Thêm {gain.points} điểm</p>
      </div>
      {photoLost ? (
        <p role="alert" className="flex items-start gap-2 rounded-card border-2 border-warn bg-surface p-4">
          <TriangleAlert size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" />
          Dấu đã lưu, còn ảnh thì máy không cho lưu. Thử dọn bớt bộ nhớ hoặc tắt chế độ ẩn danh.
        </p>
      ) : null}
      {big ? (
        <ul className="space-y-3">
          {gain.level ? (
            <Won icon={TrendingUp} title={`Lên cấp ${gain.level.rank}: ${gain.level.name}`} text="Đi nhiều có khác." />
          ) : null}
          {gain.challenge ? <Won icon={Flag} title="Xong thử thách tuần này" text="20 điểm, đã tính ở trên." /> : null}
          {gain.badges.map((b) => (
            <Won key={b.id} icon={b.icon} title={`Huy hiệu ${b.name}`} text={b.how} />
          ))}
        </ul>
      ) : null}
      <Button variant="secondary" className="w-full" onClick={() => navigate('/', { replace: true })}>
        Bốc kèo tiếp
      </Button>
      <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
        <Button onClick={() => navigate('/ho-chieu', { replace: true })}>Coi hộ chiếu</Button>
      </div>
    </div>
  )
}

function Won({ icon: Icon, title, text }: { icon: typeof Flag; title: string; text: string }) {
  return (
    <li className="flex items-center gap-4 rounded-card bg-sun p-4 text-on-sun">
      <Icon size={32} aria-hidden="true" className="shrink-0" />
      <div>
        <p className="text-lead font-semibold">{title}</p>
        <p>{text}</p>
      </div>
    </li>
  )
}
