import { Smartphone } from 'lucide-react'
import { useState } from 'react'
import { isInstalled, type System, systemOf } from '../../lib/device'
import { useInstall } from '../../store/install'
import { Button } from '../../ui/Button'
import { focusOnShow } from '../../ui/focus'

const STEPS: Record<System, { name: string; steps: string[] }> = {
  ios: {
    name: 'iPhone và iPad',
    steps: [
      'Mở trang này bằng Safari.',
      'Bấm nút Chia sẻ (ô vuông có mũi tên lên). Không thấy thì bấm nút ba chấm trước.',
      'Kéo xuống, chọn Thêm vào MH chính, rồi bấm Thêm.',
    ],
  },
  android: {
    name: 'Android',
    steps: [
      'Mở trang này bằng Chrome.',
      'Bấm nút ba chấm ở góc trên.',
      'Chọn Thêm vào màn hình chính hoặc Cài đặt ứng dụng.',
    ],
  },
  desktop: { name: 'máy tính', steps: ['Mở trang này trên điện thoại rồi vào lại mục này, mình chỉ từng bước.'] },
}

/** Cách đưa app ra màn hình chính, đúng theo máy đang cầm. */
export function InstallSection() {
  const install = useInstall()
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null)
  if (isInstalled()) return null
  const system = systemOf(navigator)
  const { name, steps } = STEPS[system]
  return (
    <section aria-labelledby="cai" className="space-y-3">
      <h2 id="cai" className="text-title font-semibold">
        Đưa app ra màn hình chính
      </h2>
      <p className="text-ink-soft">Mở nhanh như app thường, mất mạng vẫn xài được.</p>
      {answer ? (
        <p ref={focusOnShow} tabIndex={-1} className="font-semibold outline-none">
          {answer === 'yes'
            ? 'Máy đang cài, lát nữa icon nằm ở màn hình chính.'
            : 'Chưa cài. Muốn cài thì làm theo đây.'}
        </p>
      ) : null}
      {answer === 'yes' ? null : install ? (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => void install().then((ok) => setAnswer(ok ? 'yes' : 'no'))}
        >
          <Smartphone size={20} aria-hidden="true" />
          Cài vào máy này
        </Button>
      ) : (
        <ol aria-label={`Cách làm trên ${name}`} className="space-y-3 rounded-card border border-line bg-surface p-4">
          {steps.map((text, i) => (
            <li key={text} className="flex gap-3">
              {steps.length > 1 ? (
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sun font-semibold text-on-sun"
                >
                  {i + 1}
                </span>
              ) : null}
              {text}
            </li>
          ))}
        </ol>
      )}
      {system === 'ios' ? (
        <p className="text-ink-soft">
          Trên iPhone, app ở màn hình chính giữ dữ liệu riêng với Safari. Lỡ có dấu trong Safari rồi thì xuất file ở mục
          Sao lưu, xong mở app mới và nhập vào.
        </p>
      ) : null}
    </section>
  )
}
