import { Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { getNow } from '../../lib/clock'
import { emptyData, type UserData } from '../../store/data'
import { addPhotos, dropPhotos, dumpPhotos, keepOnly, parsePhotos } from '../../store/photos'
import { applyTheme } from '../../store/theme'
import { userStore, useUser } from '../../store/user'
import { Button } from '../../ui/Button'
import { Confirm } from '../../ui/Confirm'
import { revealOnShow } from '../../ui/focus'
import { backupName, matchPhotos, readBackup, writeBackup } from './backup'

interface Good {
  data: UserData
  photos: Map<string, Blob>
  /** Số dấu và ảnh hỏng nên phải bỏ. */
  lost: number
}
type Step = { at: 'idle'; message?: string; bad?: boolean } | { at: 'confirm-import'; file: Good }

const WHY: Record<'bad' | 'newer', string> = {
  bad: 'File này không phải bản sao lưu của Xách Xe, hoặc bị hỏng rồi.',
  newer: 'File này do bản app mới hơn tạo ra. Mở app lúc có mạng để cập nhật rồi nhập lại nha.',
}

const NO_ROOM = 'Máy không cho lưu file này, chắc là hết chỗ. Mọi thứ đang có vẫn còn nguyên.'
const NEWER_HERE =
  'Dữ liệu trên máy này do bản app mới hơn lưu nên mình không dám thay. Tải lại trang lúc có mạng rồi nhập lại nha.'
const CANT_WIPE = 'Chưa xoá được. Thử lại lần nữa xem.'

/** Sao lưu ra file, nhập lại, xoá sạch. Không có server nên đây là cách duy nhất để đổi máy. */
export function BackupSection() {
  const data = useUser((s) => s.data)
  const [step, setStep] = useState<Step>({ at: 'idle' })
  const [busy, setBusy] = useState(false)
  const say = (message: string, bad = false) => setStep({ at: 'idle', message, bad })

  const run = async (job: () => Promise<void>, failed: string) => {
    setBusy(true)
    try {
      await job()
    } catch {
      say(failed, true)
    }
    setBusy(false)
  }

  const exportFile = () =>
    run(async () => {
      const now = getNow()
      const parts = writeBackup(data, await dumpPhotos(), now)
      const url = URL.createObjectURL(new Blob(parts, { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = backupName(now)
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      say(`Đã tạo file ${backupName(now)}. Cất nó ở chỗ khác ngoài máy này nha.`)
    }, 'Chưa tạo được file. Thử lại lần nữa xem.')

  const readFile = (file: File | undefined) =>
    file
      ? run(async () => {
          const got = readBackup(await file.text())
          if (!got.ok) return say(WHY[got.why], true)
          const photos = await parsePhotos(got.photos)
          const data = matchPhotos(got.data, new Set(photos.keys()))
          setStep({ at: 'confirm-import', file: { data, photos, lost: got.lost + got.photos.length - photos.size } })
        }, WHY.bad)
      : undefined

  const importFile = (file: Good) =>
    run(async () => {
      // Thêm ảnh mới, ghi phần chữ, rồi mới bỏ ảnh cũ: hỏng ở bước nào thì thứ đang có vẫn còn nguyên.
      const added = await addPhotos(file.photos)
      if (!added) return say(NO_ROOM, true)
      if (!(await userStore.getState().replace(file.data))) {
        await dropPhotos(added)
        return say(userStore.getState().problem === 'newer' ? NEWER_HERE : NO_ROOM, true)
      }
      await keepOnly(new Set(file.photos.keys()))
      applyTheme(file.data.theme)
      say(`Đã nhập xong: ${file.data.visits.length} dấu, ${file.photos.size} ảnh.`)
    }, NO_ROOM)

  const wipe = () =>
    run(async () => {
      if (!(await userStore.getState().replace(emptyData(), true))) return say(CANT_WIPE, true)
      await keepOnly(new Set())
      applyTheme('auto')
      say('Đã xoá sạch.')
    }, CANT_WIPE)

  return (
    <section aria-labelledby="sao-luu" className="space-y-3">
      <h2 id="sao-luu" className="text-title font-semibold">
        Sao lưu
      </h2>
      <p className="text-ink-soft">
        Dấu, ảnh và danh sách của bạn chỉ nằm trên máy này. Đổi máy hay xoá trình duyệt là mất, nên lâu lâu cất một bản.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => void exportFile()}>
          <Download size={20} aria-hidden="true" />
          Xuất file
        </Button>
        <label className="press flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-control border-2 border-line-strong bg-surface px-4 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-deep">
          <input
            type="file"
            accept="application/json,.json"
            disabled={busy}
            onChange={(e) => {
              void readFile(e.target.files?.[0])
              e.target.value = ''
            }}
            className="sr-only"
          />
          <Upload size={20} aria-hidden="true" />
          Nhập file
        </label>
      </div>
      <p role="status" className={`empty:hidden ${step.at === 'idle' && step.bad ? 'text-danger' : ''}`}>
        {step.at === 'idle' ? step.message : null}
      </p>
      {step.at === 'confirm-import' ? (
        <Ask
          text={`File có ${step.file.data.visits.length} dấu và ${step.file.photos.size} ảnh${step.file.lost > 0 ? `, bỏ qua ${step.file.lost} mục bị hỏng` : ''}. Nhập vào thì mọi thứ đang có trên máy này bị thay hết.`}
          yes="Nhập và thay"
          onYes={() => void importFile(step.file)}
          onNo={() => setStep({ at: 'idle' })}
        />
      ) : null}
      <Confirm
        label="Xoá sạch dữ liệu"
        question="Xoá hết dấu, ảnh, kèo đã chốt và danh sách trên máy này nha? Không lấy lại được nếu chưa xuất file."
        yes="Xoá sạch"
        no="Thôi"
        disabled={busy}
        onYes={() => void wipe()}
      />
    </section>
  )
}

function Ask({ text, yes, onYes, onNo }: { text: string; yes: string; onYes: () => void; onNo: () => void }) {
  return (
    <div className="space-y-3 rounded-card border-2 border-danger bg-surface p-4">
      <p ref={revealOnShow} tabIndex={-1} className="outline-none">
        {text}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onNo}>
          Thôi
        </Button>
        <Button variant="danger" onClick={onYes}>
          {yes}
        </Button>
      </div>
    </div>
  )
}
