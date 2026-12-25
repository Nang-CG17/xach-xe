import { Monitor, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import type { Theme } from '../../store/data'
import { applyTheme } from '../../store/theme'
import { useUser } from '../../store/user'
import { Button } from '../../ui/Button'
import { type Choice, ChoiceGroup } from '../../ui/ChoiceGroup'
import { focusOnShow } from '../../ui/focus'
import { HomePicker } from '../home/HomePicker'
import { BackupSection } from '../passport/BackupSection'
import { Credits } from './Credits'
import { InstallSection } from './InstallSection'
import { NewsSection } from './NewsSection'

const THEMES: Choice<Theme>[] = [
  { value: 'auto', label: 'Theo máy', icon: Monitor },
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
]

export default function SettingsPage() {
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const theme = useUser((s) => s.data.theme)
  const update = useUser((s) => s.update)
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState(false)

  return (
    <div className="space-y-8">
      <h1 className="text-h1 font-bold">Cài đặt</h1>

      <section aria-labelledby="khu" className="space-y-3">
        <h2 id="khu" className="text-title font-semibold">
          Khu bạn ở
        </h2>
        <p className="text-ink-soft">Để tính đường và giờ chạy xe. Chỉ lưu trên máy bạn.</p>
        {ready && !picking ? (
          <div className="flex items-center justify-between gap-4 rounded-card border border-line bg-surface p-4">
            <p className="text-lead font-semibold">{home?.label ?? 'Chưa chọn khu'}</p>
            <Button
              ref={picked ? focusOnShow : undefined}
              variant="secondary"
              className="shrink-0"
              onClick={() => setPicking(true)}
            >
              {home ? 'Đổi khu' : 'Chọn khu'}
            </Button>
          </div>
        ) : null}
        {picking ? (
          <HomePicker
            autoFocus
            current={home}
            onPick={(next) => {
              // Kèo đang mở tính đường từ khu cũ, đổi khu thì bốc lại.
              update(next.label === home?.label ? { home: next } : { home: next, round: null })
              setPicking(false)
              setPicked(true)
            }}
          />
        ) : null}
      </section>

      <ChoiceGroup
        legend="Giao diện"
        choices={THEMES}
        value={theme}
        columns={3}
        onChange={(next) => {
          applyTheme(next)
          update({ theme: next })
        }}
      />

      <InstallSection />

      <BackupSection />

      <NewsSection />

      <Credits />
    </div>
  )
}
