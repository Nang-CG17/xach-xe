import { useCatalog } from '../../store/catalog'
import type { Cat } from '../../types'
import { Button } from '../../ui/Button'
import { ChoiceGroup } from '../../ui/ChoiceGroup'
import { CATS } from '../../ui/cat'
import { MultiChoice } from '../../ui/MultiChoice'
import { Sheet } from '../../ui/Sheet'
import { INDOORS, MINES, RANGES } from './labels'
import { useExplore } from './state'

const CAT_CHOICES = (Object.keys(CATS) as Cat[]).map((value) => ({ value, label: CATS[value].label }))

interface Props {
  count: number
  hasHome: boolean
  onClose: () => void
}

/** Các điều kiện lọc. Chọn tới đâu danh sách đổi tới đó, nút ở đáy cho biết còn bao nhiêu chỗ. */
export function FilterSheet({ count, hasHome, onClose }: Props) {
  const filter = useExplore((s) => s.filter)
  const set = useExplore((s) => s.set)
  const reset = useExplore((s) => s.reset)
  const catalog = useCatalog((s) => s.catalog)
  const places = catalog?.places ?? []
  const areas = [...new Set(places.filter((p) => !p.dest).map((p) => p.area))].sort((a, b) =>
    a.localeCompare(b, 'vi', { numeric: true }),
  )
  const dests = [...(catalog?.dests ?? [])].sort((a, b) => a.km - b.km)
  // Chưa biết người dùng ở đâu thì "trong 5 km" không có nghĩa.
  const ranges = hasHome ? RANGES : RANGES.filter((r) => r.value !== '5' && r.value !== '10')

  return (
    <Sheet
      title="Lọc chỗ chơi"
      onClose={onClose}
      footer={
        <div className="grid grid-cols-[auto_1fr] items-center gap-2">
          <Button variant="secondary" className="min-h-14" onClick={reset}>
            Bỏ lọc
          </Button>
          <Button onClick={onClose}>{count > 0 ? `Coi ${count} chỗ` : 'Không có chỗ nào'}</Button>
        </div>
      }
    >
      <MultiChoice legend="Loại" choices={CAT_CHOICES} values={filter.cats} onChange={(cats) => set({ cats })} />
      <MultiChoice
        legend="Giờ này"
        choices={[{ value: 'open', label: 'Đang mở cửa' }]}
        values={filter.openNow ? ['open'] : []}
        onChange={(v) => set({ openNow: v.length > 0 })}
      />
      <ChoiceGroup legend="Tầm xa" choices={ranges} value={filter.range} onChange={(range) => set({ range })} />
      <label className="block">
        <span className="mb-2 block font-semibold">Khu vực</span>
        <select
          value={filter.area}
          onChange={(e) => set({ area: e.target.value })}
          className="h-12 w-full rounded-control border-2 border-line-strong bg-surface px-3"
        >
          <option value="">Mọi khu vực</option>
          <optgroup label="Trong và quanh thành phố">
            {areas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </optgroup>
          <optgroup label="Đi xa">
            {dests.map((d) => (
              <option key={d.id} value={`d:${d.id}`}>
                {d.name}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <ChoiceGroup
        legend="Trong nhà hay ngoài trời"
        choices={INDOORS}
        value={filter.indoor}
        columns={3}
        onChange={(indoor) => set({ indoor })}
      />
      <ChoiceGroup legend="Của mình" choices={MINES} value={filter.mine} onChange={(mine) => set({ mine })} />
    </Sheet>
  )
}
