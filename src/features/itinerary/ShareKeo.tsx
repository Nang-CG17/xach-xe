import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { fmtDayShort, fmtTime } from '../../lib/time'
import type { Keo } from '../../types'
import { Button } from '../../ui/Button'
import { focusOnShow } from '../../ui/focus'
import { QrCode } from '../../ui/QrCode'
import { ShareLink } from '../../ui/ShareLink'
import { shareUrl } from './shared'

/** Rủ người khác đi cùng: quét mã khi ngồi cạnh nhau, gửi link khi ở xa. */
export function ShareKeo({ keo }: { keo: Keo }) {
  const [state, setState] = useState<'idle' | 'open' | 'closed'>('idle')
  const url = shareUrl(keo, window.location)
  if (!url) return null
  if (state !== 'open') {
    return (
      <Button
        ref={state === 'closed' ? focusOnShow : undefined}
        variant="secondary"
        className="w-full"
        onClick={() => setState('open')}
      >
        <UserPlus size={20} aria-hidden="true" />
        Rủ người đi cùng
      </Button>
    )
  }
  return (
    <section aria-labelledby="ru" className="space-y-4 rounded-card border border-line bg-surface p-4">
      <div>
        <h2 id="ru" ref={focusOnShow} tabIndex={-1} className="text-title font-semibold outline-none">
          Rủ người đi cùng
        </h2>
        <p className="text-ink-soft">Người kia mở ra đúng lịch trình này. Link không cho biết bạn ở đâu.</p>
      </div>
      <QrCode text={url} label={`Mã QR mở kèo ${keo.title}`} />
      <ShareLink url={url} text={`Đi ${keo.title} không? ${fmtDayShort(keo.start)}, ${fmtTime(keo.start)} xách xe.`} />
      <Button variant="secondary" className="w-full" onClick={() => setState('closed')}>
        Đóng
      </Button>
    </section>
  )
}
