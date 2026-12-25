import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fmtDayShort, fmtTime } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import { dropPhoto, savePhoto } from '../../store/photos'
import { useUser } from '../../store/user'
import type { Visit } from '../../types'
import { BackButton } from '../../ui/BackButton'
import { Button } from '../../ui/Button'
import { Confirm } from '../../ui/Confirm'
import { CATS } from '../../ui/cat'
import { NoteField } from '../../ui/NoteField'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { Stars } from '../../ui/Stars'
import { Photo } from './Photo'
import { PhotoPicker } from './PhotoPicker'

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
  const visits = useUser((s) => s.data.visits)
  const update = useUser((s) => s.update)
  const inCatalog = useCatalog((s) => s.spots.has(visit.placeId))
  const [rating, setRating] = useState(visit.rating)
  const [note, setNote] = useState(visit.note)
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [keepPhoto, setKeepPhoto] = useState(visit.hasPhoto)
  const [problem, setProblem] = useState(false)
  const changed =
    rating !== visit.rating || note.trim() !== visit.note || photo !== null || keepPhoto !== visit.hasPhoto

  const save = async () => {
    if (photo && !(await savePhoto(visit.id, photo))) return setProblem(true)
    if (!photo && !keepPhoto && visit.hasPhoto) await dropPhoto(visit.id)
    const next = { ...visit, rating, note: note.trim(), hasPhoto: photo !== null || keepPhoto }
    update({ visits: visits.map((v) => (v.id === visit.id ? next : v)) })
    navigate(-1)
  }
  const remove = () => {
    void dropPhoto(visit.id)
    update({ visits: visits.filter((v) => v.id !== visit.id) })
    navigate('/ho-chieu', { replace: true })
  }

  return (
    <div className="space-y-6">
      <header>
        <BackButton fallback="/ho-chieu" />
        <p className="text-ink-soft tabular-nums">
          {CATS[visit.place.cat].label} · {visit.place.area} · {fmtDayShort(visit.at)}, {fmtTime(visit.at)}
        </p>
        <h1 className="mt-1 text-h1 font-bold text-balance">{visit.place.name}</h1>
      </header>
      {keepPhoto && !photo ? (
        <div className="space-y-2">
          <Photo id={visit.id} alt={`Ảnh ở ${visit.place.name}`} className="aspect-4/3 w-full" />
          <Button variant="secondary" className="w-full" onClick={() => setKeepPhoto(false)}>
            Bỏ hoặc đổi ảnh
          </Button>
        </div>
      ) : (
        <PhotoPicker value={photo} onChange={setPhoto} />
      )}
      {problem ? (
        <p role="alert" className="text-danger">
          Máy không cho lưu ảnh này. Thử dọn bớt bộ nhớ hoặc tắt chế độ ẩn danh.
        </p>
      ) : null}
      <Stars legend="Bạn thấy sao?" value={rating} onChange={setRating} />
      <NoteField value={note} onChange={setNote} />
      <div className="space-y-2">
        {inCatalog ? (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => navigate(`/cho/${encodeURIComponent(visit.placeId)}`)}
          >
            Xem lại chỗ này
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
          <Button onClick={() => void save()}>Lưu thay đổi</Button>
        </div>
      ) : null}
    </div>
  )
}
