import { Stamp } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getNow } from '../../lib/clock'
import { fmtAbout, fmtDayShort } from '../../lib/time'
import { type Spot, useCatalog } from '../../store/catalog'
import { savePhoto } from '../../store/photos'
import { userStore, useUser } from '../../store/user'
import type { Keo } from '../../types'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { NoteField } from '../../ui/NoteField'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { Stars } from '../../ui/Stars'
import { asPlace } from '../explore/filter'
import { Celebrate } from './Celebrate'
import { PhotoPicker } from './PhotoPicker'
import { type Gain, stampAll, visitId } from './stamp'

interface Row {
  spot: Spot
  /** Giờ tới, epoch ms. */
  at: number
  went: boolean
  rating: number
  note: string
  photo: Blob | null
}

/** Đóng dấu một chỗ (/dong-dau/cho/:id) hoặc mọi chặng của một kèo đã đi (/dong-dau/keo/:id/:start). */
export default function StampPage() {
  const { id = '', start } = useParams()
  const navigate = useNavigate()
  const ready = useUser((s) => s.ready)
  const plans = useUser((s) => s.data.plans)
  const status = useCatalog((s) => s.status)
  const spots = useCatalog((s) => s.spots)

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  const keo = start ? plans.find((p) => p.keo.id === id && String(p.keo.start) === start)?.keo : undefined
  const stops = keo ? keo.stops.map((s) => ({ id: s.placeId, at: s.arrive })) : [{ id, at: getNow() }]
  const rows = stops.flatMap(({ id: placeId, at }) => {
    const spot = spots.get(placeId)
    return spot ? [{ spot, at }] : []
  })
  if (rows.length === 0 || (start && !keo)) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy chỗ để đóng dấu</h1>
        <p>Kèo hoặc chỗ này đã bị xoá, hoặc nằm trên máy khác.</p>
        <Button onClick={() => navigate('/ho-chieu')}>Mở hộ chiếu</Button>
      </div>
    )
  }
  return <StampForm rows={rows} keo={keo ?? null} />
}

/** "2026-12-26T14:30" theo giờ máy, đúng dạng ô chọn ngày giờ cần. */
function toLocalInput(ms: number): string {
  const d = new Date(ms)
  return new Date(ms - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function StampForm({ rows: initial, keo }: { rows: Pick<Row, 'spot' | 'at'>[]; keo: Keo | null }) {
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((r) => ({ ...r, went: true, rating: 0, note: '', photo: null })),
  )
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<{ gain: Gain; names: string[]; photoLost: boolean } | null>(null)
  const set = (i: number, patch: Partial<Row>) =>
    setRows((all) => all.map((r, k) => (k === i ? { ...r, ...patch } : r)))
  const went = rows.filter((r) => r.went)
  const [only] = rows

  if (result) return <Celebrate {...result} />

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTried(true)
    if (went.some((r) => r.rating === 0)) {
      const form = e.currentTarget
      requestAnimationFrame(() => {
        const bad = form.querySelector<HTMLElement>('[aria-invalid=true]')
        bad?.closest('fieldset')?.scrollIntoView({ block: 'center' })
        bad?.focus({ preventScroll: true })
      })
      return
    }
    setSaving(true)
    const now = getNow()
    // Lưu ảnh trước: ảnh không lưu được thì dấu vẫn đóng, chỉ là không có ảnh.
    const saved = await Promise.all(went.map((r, i) => (r.photo ? savePhoto(visitId(now, i), r.photo) : false)))
    const entries = went.map((r, i) => ({
      place: asPlace(r.spot),
      at: Math.min(r.at, now),
      rating: r.rating,
      note: r.note,
      hasPhoto: saved[i] ?? false,
    }))
    const { data, update } = userStore.getState()
    const { patch, gain } = stampAll(data, entries, now, keo)
    update(patch)
    // Xin trình duyệt đừng tự dọn dữ liệu. Không cho cũng không sao, vẫn có sao lưu.
    void navigator.storage?.persist?.().catch(() => false)
    window.scrollTo(0, 0)
    setResult({ gain, names: went.map((r) => r.spot.name), photoLost: went.some((r, i) => r.photo && !saved[i]) })
  }

  return (
    <form onSubmit={save} noValidate className="space-y-6">
      <header>
        <BackButton fallback="/ho-chieu" />
        <h1 className="text-h1 font-bold text-balance">{keo ? 'Đi vui không?' : 'Đóng dấu'}</h1>
        <p className="mt-1 text-ink-soft">
          {keo
            ? 'Chỗ nào có ghé thì chấm sao, chỗ nào bỏ qua thì tắt đi.'
            : 'Chấm sao để lần sau mình biết đường mà rủ.'}
        </p>
      </header>
      {rows.map((r, i) => (
        <section
          key={`${r.spot.id}-${r.at}`}
          aria-labelledby={`cho-${i}`}
          className="space-y-4 rounded-card border border-line bg-surface p-4"
        >
          <div>
            <h2 id={`cho-${i}`} className="text-title font-semibold">
              {r.spot.name}
            </h2>
            {keo ? (
              <p className="text-ink-soft tabular-nums">
                {fmtDayShort(r.at)}, khoảng {fmtAbout(r.at)}
              </p>
            ) : null}
          </div>
          {rows.length > 1 ? (
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 font-semibold">
              Có ghé chỗ này
              <input
                type="checkbox"
                checked={r.went}
                onChange={(e) => set(i, { went: e.target.checked })}
                className="size-7 accent-brand-deep"
              />
            </label>
          ) : null}
          {r.went ? (
            <>
              {keo ? null : (
                <label className="block">
                  <span className="mb-2 block font-semibold">Tới lúc nào?</span>
                  <input
                    type="datetime-local"
                    value={toLocalInput(r.at)}
                    max={toLocalInput(getNow())}
                    onChange={(e) => {
                      const at = new Date(e.target.value).getTime()
                      if (!Number.isNaN(at)) set(i, { at })
                    }}
                    className="h-12 w-full min-w-0 rounded-control border-2 border-line-strong bg-surface px-3"
                  />
                </label>
              )}
              <Stars
                legend="Bạn thấy sao?"
                value={r.rating}
                onChange={(rating) => set(i, { rating })}
                error={tried && r.rating === 0 ? 'Chấm giùm mình mấy sao đã nha.' : undefined}
              />
              <NoteField value={r.note} onChange={(note) => set(i, { note })} />
              <PhotoPicker value={r.photo} onChange={(photo) => set(i, { photo })} />
            </>
          ) : null}
        </section>
      ))}
      <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
        <Button type="submit" disabled={saving || went.length === 0}>
          <Stamp size={24} aria-hidden="true" />
          {went.length === 0 ? 'Chưa chọn chỗ nào' : went.length > 1 ? `Đóng ${went.length} dấu` : 'Đóng dấu'}
          {rows.length === 1 && only ? <span className="sr-only"> {only.spot.name}</span> : null}
        </Button>
      </div>
    </form>
  )
}
