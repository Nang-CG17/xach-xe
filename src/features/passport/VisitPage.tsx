import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getNow } from '../../lib/clock'
import { fmtDayPast, fmtTime } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import { dropPhotos, savePhoto } from '../../store/photos'
import { useUser } from '../../store/user'
import type { Visit } from '../../types'
import { BackButton, useBack } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Confirm } from '../../ui/Confirm'
import { CATS } from '../../ui/cat'
import { NoteField } from '../../ui/NoteField'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { Stars } from '../../ui/Stars'
import { Photo } from './Photo'
import { PhotoPicker } from './PhotoPicker'
import { editVisit, removeVisit } from './stamp'
import { type DraftRow, readDraft, writeDraft } from './stampDraft'

/** Một dấu trong hộ chiếu: xem lại, sửa sao, ghi chú, ảnh, hoặc xoá. */
export default function VisitPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const ready = useUser((s) => s.ready)
  const visit = useUser((s) => s.data.visits.find((v) => v.id === id))
  if (!ready) return <PageSkeleton />
  if (!visit) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Không thấy dấu này</h1>
        <p>Dấu này đã bị xoá hoặc nằm trên máy khác.</p>
        <Button onClick={() => navigate('/ho-chieu')}>Mở hộ chiếu</Button>
      </div>
    )
  }
  return <VisitForm key={visit.id} visit={visit} />
}

function VisitForm({ visit }: { visit: Visit }) {
  const navigate = useNavigate()
  const back = useBack('/ho-chieu')
  const update = useUser((s) => s.update)
  const inCatalog = useCatalog((s) => s.spots.has(visit.placeId))
  const [draft] = useState(() => readDraft(visit.id).get(visit.id))
  const [rating, setRating] = useState(draft?.rating ?? visit.rating)
  const [note, setNote] = useState(draft?.note ?? visit.note)
  const [busy, setBusy] = useState(false)
  const keepDraft = (patch: Partial<DraftRow>) =>
    writeDraft(visit.id, [{ id: visit.id, at: visit.at, went: true, rating, note, hadPhoto: false, ...patch }])
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [keepPhoto, setKeepPhoto] = useState(visit.hasPhoto)
  const [problem, setProblem] = useState(false)
  const changed =
    rating !== visit.rating || note.trim() !== visit.note || photo !== null || keepPhoto !== visit.hasPhoto

  const save = async () => {
    if (photo && !(await savePhoto(visit.id, photo))) return setProblem(true)
    if (!photo && !keepPhoto && visit.hasPhoto) await dropPhotos([visit.id])
    writeDraft(visit.id, null)
    const next = { ...visit, rating, note: note.trim(), hasPhoto: photo !== null || keepPhoto }
    update((d) => editVisit(d, next))
    back()
  }
  const remove = () => {
    void dropPhotos([visit.id])
    writeDraft(visit.id, null)
    update((d) => removeVisit(d, visit))
    navigate('/ho-chieu', { replace: true })
  }

  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback="/ho-chieu" />
        <p className="text-ink-soft tabular-nums">
          {CATS[visit.place.cat].label} · {visit.place.area} · {fmtDayPast(visit.at, getNow())}, {fmtTime(visit.at)}
        </p>
        <h1 className="mt-1 text-h1 font-bold text-balance">{visit.place.name}</h1>
      </header>
      {keepPhoto && !photo ? (
        <div className="space-y-2">
          <Photo id={visit.id} alt={`Ảnh ở ${visit.place.name}`} whole className="aspect-square w-full" />
          <Button variant="secondary" className="w-full" onClick={() => setKeepPhoto(false)}>
            Bỏ hoặc đổi ảnh
          </Button>
        </div>
      ) : (
        <PhotoPicker value={photo} onChange={setPhoto} onBusy={setBusy} />
      )}
      {problem ? (
        <p role="alert" className="text-danger">
          Máy không cho lưu ảnh này. Thử dọn bớt bộ nhớ hoặc tắt chế độ ẩn danh.
        </p>
      ) : null}
      <Stars
        legend="Bạn thấy sao?"
        value={rating}
        onChange={(x) => {
          setRating(x)
          keepDraft({ rating: x })
        }}
      />
      <NoteField
        value={note}
        onChange={(x) => {
          setNote(x)
          keepDraft({ note: x })
        }}
      />
      <div className="space-y-2">
        {inCatalog ? (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => navigate(`/cho/${encodeURIComponent(visit.placeId)}`)}
          >
            Coi lại chỗ này
          </Button>
        ) : null}
        <Confirm
          label="Xoá dấu này"
          question="Xoá dấu này nha? Điểm, ghi chú và ảnh của nó mất luôn."
          yes="Xoá dấu"
          onYes={remove}
        />
      </div>
      {changed ? (
        <div className="sticky bottom-nav z-10 -mx-4 bg-bg px-4 py-3">
          <Button disabled={busy} onClick={() => void save()}>
            {busy ? 'Chờ ảnh một chút' : 'Lưu thay đổi'}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
