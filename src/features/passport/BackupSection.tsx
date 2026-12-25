import { Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { getNow } from '../../lib/clock'
import { emptyData } from '../../store/data'
import { clearPhotos, dumpPhotos, restorePhotos } from '../../store/photos'
import { applyTheme } from '../../store/theme'
import { userStore, useUser } from '../../store/user'
import { Button } from '../../ui/Button'
import { Confirm } from '../../ui/Confirm'
import { revealOnShow } from '../../ui/focus'
import { type Backup, backupName, readBackup, writeBackup } from './backup'

type Good = Extract<Backup, { ok: true }>
type Step = { at: 'idle'; message?: string; bad?: boolean } | { at: 'confirm-import'; file: Good }

const WHY: Record<'bad' | 'newer', string> = {
  bad: 'File này không phải bản sao lưu của Xách Xe, hoặc bị hỏng rồi.',
  newer: 'File này do bản app mới hơn tạo ra. Mở app lúc có mạng để cập nhật rồi nhập lại nha.',
}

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
          if (got.ok) setStep({ at: 'confirm-import', file: got })
          else say(WHY[got.why], true)
        }, WHY.bad)
      : undefined

  const importFile = (file: Good) =>
    run(async () => {
      await restorePhotos(file.photos)
      const { version: _version, ...rest } = file.data
      userStore.getState().update(rest)
      applyTheme(rest.theme)
      say(`Đã nhập xong: ${rest.visits.length} dấu, ${file.photos.length} ảnh.`)
    }, 'Máy không đủ chỗ để nhập file này. Dữ liệu chữ đang có vẫn còn nguyên.')

  const wipe = () =>
    run(async () => {
      await clearPhotos()
      const { version: _version, ...rest } = emptyData()
      userStore.getState().update(rest)
      applyTheme(rest.theme)
      say('Đã xoá sạch.')
    }, 'Chưa xoá được. Thử lại lần nữa xem.')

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
          text={`File có ${step.file.data.visits.length} dấu và ${step.file.photos.length} ảnh. Nhập vào thì mọi thứ đang có trên máy này bị thay hết.`}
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
