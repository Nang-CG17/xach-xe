const SOURCES = [
  {
    name: 'OpenStreetMap',
    href: 'https://www.openstreetmap.org/copyright',
    what: 'nền bản đồ và toạ độ, giấy phép ODbL',
  },
  {
    name: 'Báo lỗi bản đồ',
    href: 'https://www.openstreetmap.org/fixthemap',
    what: 'thấy đường sai thì báo cho OpenStreetMap',
  },
  { name: 'Open-Meteo', href: 'https://open-meteo.com/', what: 'dự báo thời tiết, CC BY 4.0' },
  { name: 'geoBoundaries', href: 'https://www.geoboundaries.org/', what: 'ranh giới quận huyện, CC BY 3.0 IGO' },
]

/** Ghi công bắt buộc theo giấy phép của từng nguồn. */
export function Credits() {
  return (
    <section aria-labelledby="nguon" className="space-y-3">
      <h2 id="nguon" className="text-title font-semibold">
        Nguồn dữ liệu
      </h2>
      <p className="text-ink-soft">
        Giờ mở cửa và giá lấy từ các trang trên mạng, có thể đã đổi. Coi lại trước khi đi xa nha.
      </p>
      <ul>
        {SOURCES.map(({ name, href, what }) => (
          <li key={name} className="border-t border-line">
            <a href={href} target="_blank" rel="noreferrer" className="press block min-h-12 py-3">
              <span className="font-semibold text-brand-deep underline">{name}</span>
              <span className="block text-small text-ink-soft">{what}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
