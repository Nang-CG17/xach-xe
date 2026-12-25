import { type FormEvent, useState } from 'react'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { focusOnShow, revealOnShow } from '../../ui/focus'
import { TextField } from '../../ui/TextField'
import { cleanName, MAX_MEMBERS, MAX_NAME } from './protocol'
import { hasVoted, labels, nextPerson, type Room, setOpen, setPassing, undoVote } from './room'

/** Chuyền máy: người này quẹt xong, đưa máy cho người kế. Không lộ đã chọn gì. */
export function NextPerson({ room, onChange }: { room: Room; onChange: (fn: (r: Room) => Room) => void }) {
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string>()
  const names = labels(room)
  const done = room.ballots.filter((b) => hasVoted(room, b))
  const list = (all: typeof done) => all.map((b) => names.get(b.id)).join(', ')
  /** Phòng qua mạng thì có thể còn người đang quẹt trên máy của họ. */
  const away = room.ballots.filter((b) => !hasVoted(room, b))
  const next = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const clean = cleanName(name)
    const taken = room.ballots.some((b) => b.name.toLowerCase() === clean.toLowerCase())
    const bad =
      clean === ''
        ? 'Gõ tên người kế vào đây nha.'
        : taken
          ? 'Tên này có người dùng rồi, thêm chữ cho khỏi lộn.'
          : undefined
    setProblem(bad)
    if (bad) requestAnimationFrame(() => revealOnShow(form.querySelector('input')))
    else onChange((r) => nextPerson(r, clean))
  }
  return (
    <form onSubmit={next} noValidate className="space-y-6">
      <header>
        <BackButton fallback="/choi-chung" />
        <h1 ref={focusOnShow} tabIndex={-1} className="text-h1 font-bold text-balance outline-none">
          Xong, đưa máy cho người kế
        </h1>
        <p className="mt-1 text-ink-soft">
          Quẹt xong: {list(done)}. {away.length > 0 ? `Đang quẹt trên máy khác: ${list(away)}. ` : ''}Mình giấu kết quả
          tới cuối.
        </p>
      </header>
      {room.ballots.length < MAX_MEMBERS ? (
        <>
          <TextField
            label="Người kế tên gì?"
            value={name}
            maxLength={MAX_NAME}
            error={problem}
            onChange={(e) => {
              setName(e.target.value)
              setProblem(undefined)
            }}
          />
          <Button type="submit">Tới lượt người kế</Button>
        </>
      ) : null}
      {done.length >= 2 ? (
        <Button variant="secondary" className="w-full" onClick={() => onChange(setOpen)}>
          Đủ người rồi, coi kết quả
        </Button>
      ) : null}
      <Button variant="secondary" className="w-full" onClick={() => onChange(undoVote)}>
        {names.get(room.me)} lùi lại sửa phiếu
      </Button>
      {room.passing ? (
        <Button variant="secondary" className="w-full" onClick={() => onChange((r) => setPassing(r, false))}>
          Thôi chuyền, về phòng chờ
        </Button>
      ) : null}
    </form>
  )
}
