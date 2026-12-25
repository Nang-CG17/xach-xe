import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui/Button'
import { revealOnShow } from '../../ui/focus'
import { QrCode } from '../../ui/QrCode'
import { ShareLink } from '../../ui/ShareLink'
import { TextField } from '../../ui/TextField'
import type { Room } from './room'
import { takeVote, voteUrl } from './vote'

/** Gửi phiếu cho chủ phòng qua Zalo hay mã QR, dùng khi không nối được phòng. */
export function SendVote({ room }: { room: Room }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    void voteUrl(room, window.location).then((u) => {
      if (alive) setUrl(u)
    })
    return () => {
      alive = false
    }
  }, [room])
  return (
    <section aria-labelledby="gui-phieu" className="space-y-4 rounded-card border border-line bg-surface p-4">
      <div>
        <h2 id="gui-phieu" ref={revealOnShow} tabIndex={-1} className="text-title font-semibold outline-none">
          Gửi phiếu cho {room.info.hostName}
        </h2>
        <p className="text-ink-soft">
          Chỉ máy trong phòng mở được phiếu này. {room.info.hostName} chốt xong sẽ gửi lại link kèo.
        </p>
      </div>
      {url ? (
        <>
          <QrCode text={url} label="Mã QR phiếu của bạn" />
          <ShareLink url={url} text="Phiếu của mình nè, bấm vào để nhận nha." />
        </>
      ) : null}
    </section>
  )
}

const BAD = 'Link này không phải phiếu của phòng nào trên máy bạn. Chép lại hết link rồi dán nha.'

/** Dán link phiếu. Cần khi app cài ra màn hình chính: bấm link thì trình duyệt mở, không phải app. */
export function ReceiveVote() {
  const [text, setText] = useState('')
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const take = async () => {
    const got = await takeVote(text)
    if (got.why !== 'ok') {
      setSaid({ ok: false, text: BAD })
      // Câu báo nằm dưới ô, kéo lên giữa màn hình cho khỏi bị thanh nút che.
      requestAnimationFrame(() => revealOnShow(form.current?.querySelector('input') ?? null))
      return
    }
    setText('')
    setSaid({ ok: true, text: `Đã nhận phiếu của ${got.names.join(', ')}.` })
  }
  return (
    <form
      ref={form}
      className="space-y-3 rounded-card border border-line bg-surface p-4"
      onSubmit={(e) => {
        e.preventDefault()
        void take()
      }}
    >
      <TextField
        label="Nhận phiếu bằng link"
        hint="Bấm thẳng vào link bạn bè gửi, hoặc dán vào đây."
        value={text}
        error={said && !said.ok ? said.text : undefined}
        onChange={(e) => {
          setText(e.target.value)
          setSaid(null)
        }}
      />
      <Button type="submit" variant="secondary" className="w-full" disabled={text.trim() === ''}>
        Nhận phiếu
      </Button>
      <p role="status" className="font-semibold text-ok empty:hidden">
        {said?.ok ? said.text : ''}
      </p>
    </form>
  )
}
