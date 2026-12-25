import { ChevronDown, Dices } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { VIBE_LABEL } from '../../engine'
import { getNow, useNow } from '../../lib/clock'
import type { DayOption } from '../../lib/time'
import { useCatalog } from '../../store/catalog'
import type { Ask, Span, Vibe, Who } from '../../types'
import { Button } from '../../ui/Button'
import { ChoiceGroup } from '../../ui/ChoiceGroup'
import { MultiChoice } from '../../ui/MultiChoice'
import { SlowNotice } from '../../ui/SlowNotice'
import { initialQuick, needsPart, pickedWhen, type Quick, resumeQuick, toAsk, whenOptions } from './quick'

export const SPANS: { value: Span; label: string }[] = [
  { value: 'short', label: 'Vài tiếng' },
  { value: 'half', label: 'Nửa ngày' },
  { value: 'day', label: 'Cả ngày' },
  { value: 'overnight', label: 'Qua đêm' },
]
const WHOS: { value: Who; label: string }[] = [
  { value: 'solo', label: 'Một mình' },
  { value: 'doi', label: 'Hai đứa' },
  { value: 'ban', label: 'Nhóm bạn' },
  { value: 'gia-dinh', label: 'Gia đình' },
]
const PARTS: { value: Quick['part']; label: string }[] = [
  { value: 'morning', label: 'Sáng' },
  { value: 'afternoon', label: 'Chiều' },
  { value: 'evening', label: 'Tối' },
]
const BUDGETS = [
  { value: '', label: 'Sao cũng được' },
  { value: '100', label: 'Dưới 100k' },
  { value: '200', label: 'Dưới 200k' },
  { value: '500', label: 'Dưới 500k' },
]
const MOODS = (Object.keys(VIBE_LABEL) as Vibe[]).map((value) => {
  const label = VIBE_LABEL[value]
  return { value, label: label.charAt(0).toUpperCase() + label.slice(1) }
})

interface Props {
  /** Chỉ cho chọn những thời lượng này. Mặc định là đủ cả bốn. */
  spans?: Span[]
  /** Chỉ cho đi những ngày này, dùng cho sự kiện. */
  days?: DayOption[]
  /** Bỏ phần "Kén thêm chút", dùng khi đã biết sẽ đi đâu. */
  brief?: boolean
  last: Ask | null
  /** Đang sửa lượt vừa bốc: giữ nguyên mọi lựa chọn. */
  resume: boolean
  /** Kho địa điểm còn đang tải thì chưa bốc được. */
  disabled: boolean
  /** Rủ cả nhóm nên bỏ lựa chọn đi một mình. */
  group?: boolean
  /** Chữ trên nút chính. */
  action?: string
  /** Phần điền thêm, nằm trên cùng. */
  children?: ReactNode
  onSubmit: (ask: Ask) => void
}

/** Chọn vài thứ rồi bốc. Mọi mục đều có sẵn mặc định nên bấm ngay cũng được. */
export function QuickForm({
  spans,
  days,
  brief = false,
  last,
  resume,
  disabled,
  group = false,
  action = 'Bốc kèo',
  children,
  onSubmit,
}: Props) {
  const now = useNow()
  const [q, setQ] = useState(() => {
    if (resume && last) return resumeQuick(getNow(), last, days)
    const span = spans && !(last && spans.includes(last.span)) ? spans[0] : last?.span
    const who = group && (!last || last.who === 'solo') ? 'ban' : (last?.who ?? 'doi')
    return initialQuick(getNow(), { span: span ?? 'half', who })
  })
  const spanChoices = spans ? SPANS.filter((s) => spans.includes(s.value)) : SPANS
  const set = (patch: Partial<Quick>) => setQ((old) => ({ ...old, ...patch }))
  const extras = q.moods.length + (q.budget === null ? 0 : 1) + (q.text.trim() ? 1 : 0)

  const whens = whenOptions(q.span, now, days)
  const [startOpen] = useState(extras > 0)

  const loading = useCatalog((s) => s.status === 'loading')
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    if (!loading) return
    // Thường tải xong trong chớp mắt, chờ lâu mới đổi chữ trên nút.
    const timer = setTimeout(() => setWaiting(true), 1000)
    return () => {
      clearTimeout(timer)
      setWaiting(false)
    }
  }, [loading])
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!disabled) onSubmit(toAsk(q, getNow(), days))
      }}
    >
      {children}
      <ChoiceGroup legend="Rảnh bao lâu?" choices={spanChoices} value={q.span} onChange={(span) => set({ span })} />
      <ChoiceGroup
        legend="Đi lúc nào?"
        choices={whens}
        value={pickedWhen(q, now, days)}
        onChange={(when) => set({ when })}
        columns={whens.length === 4 ? 2 : 3}
      />
      {needsPart(q, now, days) ? (
        <ChoiceGroup legend="Buổi nào?" choices={PARTS} value={q.part} onChange={(part) => set({ part })} columns={3} />
      ) : null}
      <ChoiceGroup
        legend="Đi với ai?"
        choices={group ? WHOS.filter((w) => w.value !== 'solo') : WHOS}
        value={q.who}
        onChange={(who) => set({ who })}
        columns={group ? 3 : 2}
      />

      {brief ? null : (
        <details
          className="group scroll-mt-4"
          open={startOpen}
          onToggle={(e) => {
            // Mở ra thì kéo lên đầu màn hình, không thì nội dung nằm khuất dưới nút Bốc kèo.
            if (e.currentTarget.open && !startOpen) e.currentTarget.scrollIntoView()
          }}
        >
          <summary className="press flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
            Kén thêm chút{extras > 0 ? ` (đã chọn ${extras})` : ''}
            <ChevronDown size={24} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          <div className="space-y-6 pt-2">
            <label className="block">
              <span className="mb-2 block font-semibold">Gõ điều bạn đang thèm</span>
              <input
                type="text"
                value={q.text}
                onChange={(e) => set({ text: e.target.value })}
                placeholder="cà phê yên tĩnh, dưới 100k"
                enterKeyHint="go"
                autoComplete="off"
                maxLength={120}
                className="h-12 w-full rounded-control border-2 border-line-strong bg-surface px-3 placeholder:text-ink-soft"
              />
            </label>
            <MultiChoice legend="Tâm trạng" choices={MOODS} values={q.moods} onChange={(moods) => set({ moods })} />
            <ChoiceGroup
              legend="Tiền chơi mỗi người"
              choices={BUDGETS}
              value={q.budget === null ? '' : String(q.budget)}
              onChange={(v) => set({ budget: v === '' ? null : Number(v) })}
            />
          </div>
        </details>
      )}

      <div className="sticky bottom-nav -mx-4 space-y-3 bg-bg px-4 py-3">
        {loading ? <SlowNotice /> : null}
        <Button type="submit" disabled={disabled}>
          {group || waiting ? null : <Dices size={24} aria-hidden="true" />}
          {waiting ? 'Đang tải chỗ chơi' : action}
        </Button>
      </div>
    </form>
  )
}
