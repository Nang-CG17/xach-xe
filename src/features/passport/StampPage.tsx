import { Stamp } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getNow } from '../../lib/clock'
import { fmtAbout, fmtDayPast, fmtDayShort } from '../../lib/time'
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
import { dateProblem, type Gain, sameDay, stampAll, stampable, visitId } from './stamp'
import { readDraft, writeDraft } from './stampDraft'

interface Row {
  spot: Spot
  /** Giờ tới, epoch ms. */
  at: number
  went: boolean
  rating: number
  note: string
  photo: Blob | null
  /** Đang thu nhỏ ảnh. */
  busy: boolean
  /** Lần trước có đính ảnh mà tải lại trang nên mất. */
  hadPhoto: boolean
}

interface Result {
  gain: Gain
  names: string[]
  photoLost: boolean
}

const wasStamped = (state: unknown): boolean => typeof state === 'object' && state !== null && 'stamped' in state

/** Đóng dấu một chỗ (/dong-dau/cho/:id) hoặc mọi chặng của một kèo đã đi (/dong-dau/keo/:id/:start). */
export default function StampPage() {
  const { id = '', start } = useParams()
  const navigate = useNavigate()
  const ready = useUser((s) => s.ready)
  const plans = useUser((s) => s.data.plans)
  const visits = useUser((s) => s.data.visits)
  const status = useCatalog((s) => s.status)
  const spots = useCatalog((s) => s.spots)
  const { pathname, state } = useLocation()
  const [result, setResult] = useState<Result | null>(null)

  if (result) return <Celebrate {...result} />
  // Tải lại lúc đang ăn mừng: dấu đã lưu rồi, đừng bày lại form trống.
  if (wasStamped(state)) return <Navigate to="/ho-chieu" replace />
  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  const plan = start ? plans.find((p) => p.keo.id === id && String(p.keo.start) === start) : undefined
  const keo = plan?.keo
  const known = keo?.stops.filter((s) => spots.has(s.placeId)).length ?? 0
  const open = keo ? stampable(keo, visits, (x) => spots.has(x)) : []
  if (known > 0 && (plan?.status === 'done' || open.length === 0)) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Kèo này đóng dấu rồi</h1>
        <p>Muốn thêm ảnh hay sửa ghi chú thì mở dấu trong hộ chiếu.</p>
        <Button onClick={() => navigate('/ho-chieu')}>Mở hộ chiếu</Button>
      </div>
    )
  }
  const stops = keo ? open.map((s) => ({ id: s.placeId, at: s.arrive })) : [{ id, at: getNow() }]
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
  return (
    <StampForm
      draftKey={`${id}:${start ?? ''}`}
      rows={rows}
      keo={keo ?? null}
      missing={keo ? keo.stops.length - known : 0}
      onDone={(done) => {
        window.scrollTo(0, 0)
        setResult(done)
        navigate(pathname, { replace: true, state: { stamped: true } })
      }}
    />
  )
}

/** "2026-12-26T14:30" theo giờ máy, đúng dạng ô chọn ngày giờ cần. */
function toLocalInput(ms: number): string {
  const d = new Date(ms)
  return new Date(ms - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

interface FormProps {
  draftKey: string
  rows: Pick<Row, 'spot' | 'at'>[]
  keo: Keo | null
  /** Số chặng của kèo không còn trong app. */
  missing: number
  onDone: (result: Result) => void
}

function StampForm({ draftKey, rows: initial, keo, missing, onDone }: FormProps) {
  const visits = useUser((s) => s.data.visits)
  const [rows, setRows] = useState<Row[]>(() => {
    const draft = readDraft(draftKey)
    return initial.map((r) => {
      const old = draft.get(r.spot.id)
      return {
        spot: r.spot,
        // Giờ của kèo là cố định, chỉ giờ tự chọn mới lấy lại từ bản nháp.
        at: keo ? r.at : (old?.at ?? r.at),
        went: old?.went ?? true,
        rating: old?.rating ?? 0,
        note: old?.note ?? '',
        photo: null,
        busy: false,
        hadPhoto: old?.hadPhoto ?? false,
      }
    })
  })
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const set = (i: number, patch: Partial<Row>) =>
    setRows((all) => {
      const next = all.map((r, k) => (k === i ? { ...r, ...patch } : r))
      writeDraft(
        draftKey,
        next.map((r) => ({
          id: r.spot.id,
          at: r.at,
          went: r.went,
          rating: r.rating,
          note: r.note,
          hadPhoto: r.photo !== null || r.hadPhoto,
        })),
      )
      return next
    })
  const went = rows.filter((r) => r.went)
  const [only] = rows
  const busy = went.some((r) => r.busy)
  const twin = !keo && only ? sameDay(visits, only.spot.id, only.at) : undefined
  const badDate = !keo && only ? dateProblem(only.at, getNow()) : null

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTried(true)
    if (busy || saving) return
    if (twin || badDate || went.some((r) => r.rating === 0)) {
      const form = e.currentTarget
      requestAnimationFrame(() => {
        const bad = form.querySelector<HTMLElement>('[aria-invalid=true]')
        bad?.closest('fieldset, label')?.scrollIntoView({ block: 'center' })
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
    const { gain } = stampAll(data, entries, now, keo)
    writeDraft(draftKey, null)
    onDone({ gain, names: went.map((r) => r.spot.name), photoLost: went.some((r, i) => r.photo && !saved[i]) })
    update((d) => stampAll(d, entries, now, keo).patch)
    // Xin trình duyệt đừng tự dọn dữ liệu. Không cho cũng không sao, vẫn có sao lưu.
    void navigator.storage?.persist?.().catch(() => false)
  }

  return (
    <form onSubmit={save} noValidate className="space-y-6">
      <header>
        <BackButton fallback="/ho-chieu" />
        <h1 className="text-h1 font-bold text-balance">{keo ? 'Đi vui không?' : 'Đóng dấu'}</h1>
        <p className="mt-1 text-ink-soft">
          {keo
            ? 'Chỗ nào có ghé thì chấm sao, chỗ nào không ghé thì bỏ chọn.'
            : 'Chấm sao để lần sau mình biết đường mà rủ.'}
        </p>
        {missing > 0 ? (
          <p className="mt-1 text-ink-soft">{missing} chỗ trong kèo không còn trong app nên không đóng dấu được.</p>
        ) : null}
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
                <div>
                  <label htmlFor="toi-luc" className="mb-2 block font-semibold">
                    Tới lúc nào?
                  </label>
                  <input
                    id="toi-luc"
                    type="datetime-local"
                    min="2000-01-01T00:00"
                    aria-invalid={twin || badDate ? true : undefined}
                    aria-describedby="toi-luc-loi"
                    value={toLocalInput(r.at)}
                    max={toLocalInput(getNow())}
                    onChange={(e) => {
                      const at = new Date(e.target.value).getTime()
                      if (!Number.isNaN(at)) set(i, { at })
                    }}
                    className="h-12 w-full min-w-0 rounded-control border-2 border-line-strong bg-surface px-3"
                  />
                  <p id="toi-luc-loi" role="status" className="mt-1 text-danger empty:hidden">
                    {badDate ??
                      (twin ? (
                        <>
                          Chỗ này có dấu ngày {fmtDayPast(twin.at, getNow())} rồi. Đi ngày khác thì đổi ngày ở trên, còn
                          không thì{' '}
                          <Link to={`/dau/${encodeURIComponent(twin.id)}`} className="font-semibold underline">
                            sửa dấu đó
                          </Link>
                          .
                        </>
                      ) : null)}
                  </p>
                </div>
              )}
              <Stars
                legend="Bạn thấy sao?"
                value={r.rating}
                onChange={(rating) => set(i, { rating })}
                error={tried && r.rating === 0 ? 'Chấm giùm mình mấy sao đã nha.' : undefined}
              />
              <NoteField value={r.note} onChange={(note) => set(i, { note })} />
              <PhotoPicker
                value={r.photo}
                onChange={(photo) => set(i, { photo, hadPhoto: false })}
                onBusy={(x) => set(i, { busy: x })}
              />
              {r.hadPhoto && !r.photo ? (
                <p className="text-ink-soft">Tấm ảnh lúc nãy chưa kịp lưu, đính lại giùm mình nha.</p>
              ) : null}
            </>
          ) : null}
        </section>
      ))}
      <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
        {went.length === 0 ? (
          <p className="flex min-h-14 items-center justify-center text-center">Chọn ít nhất một chỗ có ghé nha.</p>
        ) : (
          <Button type="submit" disabled={saving || busy}>
            <Stamp size={24} aria-hidden="true" />
            {busy ? 'Chờ ảnh một chút' : went.length > 1 ? `Đóng ${went.length} dấu` : 'Đóng dấu'}
            {rows.length === 1 && only ? <span className="sr-only"> {only.spot.name}</span> : null}
          </Button>
        )}
      </div>
    </form>
  )
}
