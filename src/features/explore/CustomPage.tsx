import { LocateFixed, X } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getNow } from '../../lib/clock'
import { AREAS } from '../../lib/geo'
import { likeSample, readSession, writeSession } from '../../lib/session'
import { useCatalog } from '../../store/catalog'
import { removeCustom, saveCustom } from '../../store/personal'
import { useUser } from '../../store/user'
import type { Cat, Place } from '../../types'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { CatalogError } from '../../ui/CatalogError'
import { ChoiceGroup } from '../../ui/ChoiceGroup'
import { Confirm } from '../../ui/Confirm'
import { CATS } from '../../ui/cat'
import { revealOnShow } from '../../ui/focus'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { TextField } from '../../ui/TextField'
import { check, type Draft, EMPTY_DRAFT, type Problems, toDraft, toPlace } from './custom'

const CAT_CHOICES = (Object.keys(CATS) as Cat[]).map((value) => ({ value, ...CATS[value] }))
const INDOOR_CHOICES: { value: Draft['indoor']; label: string }[] = [
  { value: 'in', label: 'Trong nhà' },
  { value: 'out', label: 'Ngoài trời' },
  { value: 'mixed', label: 'Có cả hai' },
]

const BAD_HOURS = { 'aria-invalid': true, 'aria-describedby': 'gio-loi' }

/** Thêm một chỗ riêng, hoặc sửa chỗ đã thêm. */
export default function CustomPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const ready = useUser((s) => s.ready)
  const old = useUser((s) => s.data.custom.find((p) => p.id === id))
  const status = useCatalog((s) => s.status)

  if (!ready || status === 'loading') return <PageSkeleton />
  if (status === 'error') return <CatalogError />
  if (id && !old) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy chỗ này</h1>
        <p>Chỗ này đã bị xoá hoặc chỉ có trên máy khác.</p>
        <Button onClick={() => navigate('/kham-pha')}>Dạo Khám phá</Button>
      </div>
    )
  }
  return <CustomForm key={id} old={old ?? null} />
}

function CustomForm({ old }: { old: Place | null }) {
  const navigate = useNavigate()
  const data = useUser((s) => s.data)
  const update = useUser((s) => s.update)
  const dests = useCatalog((s) => s.dests)
  const clean = old ? toDraft(old) : EMPTY_DRAFT
  const draftKey = `cho-${old?.id ?? 'moi'}`
  const [saved] = useState(() => likeSample(clean, readSession(draftKey)))
  const [d, setD] = useState<Draft>(saved ?? clean)
  const [restored, setRestored] = useState(saved !== null)
  const [problems, setProblems] = useState<Problems>({})
  const [locating, setLocating] = useState<'idle' | 'busy' | 'failed'>('idle')
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }))
  // Gõ dở mà lỡ tay sang trang khác hay tải lại thì quay về vẫn còn.
  useEffect(() => {
    if (d !== saved && d.name + d.where + d.address + d.note !== '') writeSession(draftKey, d)
  }, [d, saved, draftKey])

  const locate = () => {
    if (!('geolocation' in navigator)) return setLocating('failed')
    setLocating('busy')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        set({ pos: { lat: coords.latitude, lng: coords.longitude } })
        setLocating('idle')
      },
      () => setLocating('failed'),
      { timeout: 10_000, enableHighAccuracy: true },
    )
  }

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = check(d)
    setProblems(found)
    const form = e.currentTarget
    if (Object.keys(found).length > 0) {
      // Đợi React gắn dấu lỗi xong rồi đưa người dùng tới ô đầu tiên cần sửa.
      requestAnimationFrame(() => revealOnShow(form.querySelector<HTMLElement>('[aria-invalid=true]')))
      return
    }
    const place = toPlace(d, old?.id ?? `rieng-${getNow().toString(36)}`, dests)
    if (!place) return setProblems({ where: 'Khu này không còn trong danh sách, chọn khu khác nha.' })
    writeSession(draftKey, null)
    update(saveCustom(data, place))
    if (old) navigate(-1)
    else navigate(`/cho/${place.id}`, { replace: true })
  }

  return (
    <form onSubmit={save} noValidate className="space-y-6">
      <header>
        <BackButton fallback="/kham-pha" />
        <h1 className="text-h1 font-bold text-balance">{old ? 'Sửa chỗ của bạn' : 'Thêm chỗ của bạn'}</h1>
        <p className="mt-1 text-ink-soft">Chỉ lưu trên máy này. Thêm xong là bốc kèo ra được.</p>
      </header>
      {restored ? (
        <div className="space-y-3 rounded-card border border-line bg-surface p-4">
          <p>Mình còn giữ phần bạn nhập dở lúc nãy.</p>
          <Button
            variant="secondary"
            onClick={() => {
              writeSession(draftKey, null)
              setD(clean)
              setRestored(false)
            }}
          >
            {old ? 'Bỏ phần sửa dở' : 'Nhập lại từ đầu'}
          </Button>
        </div>
      ) : null}
      <TextField
        label="Tên chỗ"
        value={d.name}
        maxLength={80}
        error={problems.name}
        onChange={(e) => set({ name: e.target.value })}
      />
      <ChoiceGroup legend="Loại" choices={CAT_CHOICES} value={d.cat} onChange={(cat) => set({ cat })} />
      <div>
        <label htmlFor="khu" className="mb-2 block font-semibold">
          Ở khu nào?
        </label>
        <select
          id="khu"
          value={d.where}
          aria-invalid={problems.where ? true : undefined}
          aria-describedby={problems.where ? 'khu-loi' : undefined}
          onChange={(e) => set({ where: e.target.value })}
          className="h-12 w-full rounded-control border-2 border-line-strong bg-surface px-3 aria-invalid:border-danger"
        >
          <option value="">Chọn khu</option>
          <optgroup label="Trong và quanh thành phố">
            {AREAS.map((a) => (
              <option key={a.name}>{a.name}</option>
            ))}
          </optgroup>
          <optgroup label="Đi xa">
            {[...dests.values()].map((x) => (
              <option key={x.id} value={`d:${x.id}`}>
                {x.name}
              </option>
            ))}
          </optgroup>
        </select>
        {problems.where ? (
          <p id="khu-loi" className="mt-1 text-danger">
            {problems.where}
          </p>
        ) : null}
      </div>
      <TextField
        label="Địa chỉ"
        hint="Không bắt buộc. Có thì chỉ đường mới trúng."
        value={d.address}
        maxLength={160}
        onChange={(e) => set({ address: e.target.value })}
      />
      <div className="space-y-2">
        {d.pos ? (
          <div className="flex items-center justify-between gap-4 rounded-card border border-line bg-surface py-1 pr-1 pl-4">
            <p role="status">Đã ghim vị trí bạn đứng lúc thêm.</p>
            <button
              type="button"
              aria-label="Bỏ ghim vị trí"
              onClick={() => set({ pos: null })}
              className="press flex size-12 shrink-0 items-center justify-center"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <Button variant="secondary" className="w-full" disabled={locating === 'busy'} onClick={locate}>
            <LocateFixed size={20} aria-hidden="true" />
            {locating === 'busy' ? 'Đang dò vị trí' : 'Mình đang đứng ở đây'}
          </Button>
        )}
        {locating === 'failed' ? (
          <p role="status">Chưa lấy được vị trí. Không sao, mình tính theo khu bạn chọn.</p>
        ) : null}
      </div>
      <ChoiceGroup
        legend="Trong nhà hay ngoài trời"
        choices={INDOOR_CHOICES}
        value={d.indoor}
        columns={3}
        onChange={(indoor) => set({ indoor })}
      />
      <div className="space-y-1">
        <div className="grid grid-cols-2 gap-2">
          <TextField
            label="Mở cửa lúc"
            type="time"
            value={d.open}
            {...(problems.hours && (!d.open || d.close) ? BAD_HOURS : {})}
            onChange={(e) => set({ open: e.target.value })}
          />
          <TextField
            label="Đóng cửa lúc"
            type="time"
            value={d.close}
            {...(problems.hours && (!d.close || d.open) ? BAD_HOURS : {})}
            onChange={(e) => set({ close: e.target.value })}
          />
        </div>
        {problems.hours ? (
          <p id="gio-loi" className="text-danger">
            {problems.hours}
          </p>
        ) : (
          <p className="text-ink-soft">Không rõ thì bỏ trống.</p>
        )}
      </div>
      <TextField
        label="Tốn khoảng bao nhiêu một người?"
        hint="Tính bằng nghìn đồng. Miễn phí thì ghi 0, không rõ thì bỏ trống."
        inputMode="numeric"
        value={d.cost}
        maxLength={5}
        onChange={(e) => set({ cost: e.target.value.replace(/\D/g, '') })}
      />
      <TextField
        label="Ghi chú"
        placeholder="gửi xe ở đâu, nên gọi món gì"
        value={d.note}
        maxLength={200}
        onChange={(e) => set({ note: e.target.value })}
      />
      {old ? (
        <Confirm
          label="Xoá chỗ này"
          question={`Xoá ${old.name} khỏi máy nha? Xoá rồi thì phải nhập lại từ đầu.`}
          yes="Xoá luôn"
          onYes={() => {
            writeSession(draftKey, null)
            update(removeCustom(data, old.id))
            navigate('/kham-pha', { replace: true })
          }}
        />
      ) : null}
      <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
        <Button type="submit">{old ? 'Lưu thay đổi' : 'Thêm chỗ này'}</Button>
      </div>
    </form>
  )
}
