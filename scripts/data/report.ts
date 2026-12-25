// Viết data/BAO-CAO.md: đã kiểm gì, còn chưa chắc gì. Chạy cùng build: npm run data
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Place } from '../../src/types.ts'
import { KNOWN_GAPS } from './check.ts'
import { loadPatches, ROOT } from './load.ts'
import type { Catalog } from './patch.ts'

const pct = (n: number, all: number) => `${n}/${all} (${Math.round((100 * n) / Math.max(1, all))}%)`
const list = (rows: string[]) => (rows.length > 0 ? rows.map((r) => `- ${r}`).join('\n') : '- Không có.')

export function report({ places, destinations, events }: Catalog, updatedAt: string): string {
  const patches = loadPatches()
  const drops = patches.flatMap((p) => Object.entries(p.drop ?? {}))
  const conflicts = new Set(
    patches.flatMap((p) => Object.entries(p.places ?? {}).flatMap(([id, f]) => (f._conflicts ? [id] : []))),
  )
  const count = (f: (p: Place) => boolean, of = places) => pct(of.filter(f).length, of.length)
  const city = places.filter((p) => p.region === 'hcm')
  const old = places.filter((p) => !p.srcDate || p.srcDate < '2025')
  const names = new Map(destinations.map((d) => [d.id, d.name]))
  return `# Báo cáo dữ liệu

File này do \`npm run data\` tự viết, đừng sửa tay. Bản dữ liệu ngày ${updatedAt}.

## Có gì

- ${places.length} địa điểm: ${city.length} trong TP.HCM, ${places.filter((p) => p.region === 'near').length} đi về trong ngày, ${places.filter((p) => p.region === 'far').length} đi qua đêm.
- ${destinations.length} vùng, trong đó ${destinations.filter((d) => d.access === 'moto').length} vùng chạy xe máy tới được.
- ${events.length} sự kiện, ${events.filter((e) => !e.sure).length} cái ngày còn là dự kiến.

## Kiểm bằng cách nào

1. Từng chỗ được tra trên mạng, đọc trang gốc, ghi link và ngày của nguồn. Bằng chứng nằm trong \`_evidence\` của \`data/patches/\`.
2. Quán xá chỉ giữ khi có nguồn từ năm 2025. Đã đóng cửa hoặc không xác nhận được thì bỏ.
3. Toạ độ đối chiếu với OpenStreetMap theo tên hoặc số nhà, rồi kiểm có nằm đúng quận huyện không.
4. \`node scripts/data/links.ts\` mở thử mọi link nguồn và xem trang có nhắc tên chỗ đó không.

Chưa ai tới tận nơi hay gọi điện cho chỗ nào. Giờ và giá là theo trang mạng, có thể đã đổi.

## Mức chắc chắn

| Mục | Có số liệu |
| --- | --- |
| Toạ độ đã đối chiếu, trong TP.HCM | ${count((p) => p.geo === 'exact', city)} |
| Toạ độ đã đối chiếu, tất cả | ${count((p) => p.geo === 'exact')} |
| Giờ mở cửa | ${count((p) => p.open !== null)} |
| Giá | ${count((p) => p.cost !== null)} |
| Ngày nghỉ trong tuần | ${count((p) => p.closedDays !== null)} |
| Nguồn từ năm 2025 | ${count((p) => !!p.srcDate && p.srcDate >= '2025')} |

Thiếu giờ hoặc giá thì app ghi rõ là chưa chắc, không tự đoán.

## Vùng còn thiếu

${list(Object.entries(KNOWN_GAPS).map(([id, g]) => `${names.get(id) ?? id}: ${[g.few, g.noFood].filter(Boolean).join('; ')}.`))}

## Nguồn cũ hơn năm 2025

${list(old.map((p) => `${p.name} (${p.dest ? names.get(p.dest) : p.area}): ${p.srcDate ?? 'không rõ ngày'}`))}

## Các nguồn nói khác nhau

${conflicts.size} chỗ có chi tiết lệch nhau giữa các trang (thường là giờ hoặc giá vé). Chi tiết ở \`_conflicts\` trong \`data/patches/\`.

## Đã bỏ khỏi kho

${list(drops.map(([id, why]) => `\`${id}\`: ${why}`))}
`
}

export function writeReport(catalog: Catalog, updatedAt: string): void {
  writeFileSync(join(ROOT, 'data/BAO-CAO.md'), report(catalog, updatedAt))
}
