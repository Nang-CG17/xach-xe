// Các luồng của người dùng, bấm bằng chạm thật. smoke.mjs gọi lần lượt; thêm tính năng mới thì thêm luồng ở đây.

const main = { within: 'main' }
const titles = (page) =>
  page.eval('[...document.querySelectorAll("main article h2")].map((h) => h.innerText.split("\\n")[0].trim())')
/** Giờ và tên từng chặng, để so lịch trình giữa hai máy. */
const stops = (page) =>
  page.eval(
    '[...document.querySelectorAll("main section ol > li")].map((l) => l.innerText.split("Chỉ đường")[0].trim())',
  )

/** Lần đầu mở app: chọn khu, bốc, đổi hết lượt, chốt, chỉ đường, gửi cho người khác. Trả về trang lịch trình đã lưu. */
export async function keoFlow({ browser, page, url, check }) {
  const t0 = Date.now()
  await page.tap('Bốc kèo', { within: 'nav' })
  await page.tap('Quận 3', { ...main, exact: true })
  await page.waitFor('document.querySelector("form button[type=submit]:not(:disabled)")')
  await page.tap('Bốc kèo', main)
  await page.waitFor('document.querySelectorAll("main article").length > 0')
  const first = await titles(page)
  check('bốc ra 3 kèo', first.length === 3, first.join(', '))

  const seen = new Set(first)
  for (const left of [3, 2, 1]) {
    await page.tap(`Đổi kèo (còn ${left} lần)`, main)
    for (const t of await titles(page)) seen.add(t)
  }
  const locked = await page.eval(
    '[...document.querySelectorAll("main button:disabled")].some((b) => b.innerText.includes("Hết lượt"))',
  )
  check('đổi đủ 3 lần thì khoá', locked && seen.size === 12, `${seen.size} kèo khác nhau`)

  const [pick] = await titles(page)
  await page.tap(pick, main)
  await page.tap('Chốt kèo này', main)
  await page.waitFor('location.hash.startsWith("#/lich-trinh/") && document.querySelector("#lich")')
  check(
    'từ mở app tới chốt kèo dưới 30 giây',
    Date.now() - t0 < 30_000,
    `${((Date.now() - t0) / 1000).toFixed(1)} giây`,
  )

  const links = await page.eval(
    '[...document.querySelectorAll("main a")].map((a) => a.href).filter((h) => h.includes("google.com/maps"))',
  )
  const good = links.every((h) => {
    const q = new URL(h).searchParams
    return q.get('travelmode') === 'two-wheeler' && !/^-?\d+\.\d+,/.test(q.get('destination') ?? '')
  })
  check('chỉ đường xe máy theo tên và địa chỉ', links.length > 0 && good, `${links.length} link`)
  await page.waitFor('[...document.querySelectorAll(".leaflet-tile")].some((t) => t.naturalWidth > 0)').then(
    () => check('bản đồ hiện được', true),
    () => check('bản đồ hiện được', false),
  )
  await page.shot('.work/shots/smoke-lich-trinh.png')

  await page.eval('navigator.clipboard.writeText = async (t) => { window.__copied = t }')
  await page.tap('Rủ người đi cùng', main)
  await page.waitFor('document.querySelector("main img[alt^=\\"Mã QR\\"]")?.naturalWidth > 0')
  await page.tap('Chép link', main)
  const link = await page.eval('window.__copied')
  const mine = await stops(page)
  await page.shot('.work/shots/smoke-ru.png')

  const friend = await browser.newPage({ isolated: true })
  await friend.goto(link)
  await friend.waitFor('document.querySelector("#lich")')
  const theirs = await stops(friend)
  check(
    'người khác mở link ra đúng lịch trình',
    mine.length > 0 && JSON.stringify(mine) === JSON.stringify(theirs),
    `${theirs.length} chặng, link ${link.length} ký tự`,
  )
  await friend.shot('.work/shots/smoke-nguoi-nhan.png')
  await friend.tap('Lưu kèo vào máy', main)
  await friend.waitFor('location.hash.startsWith("#/lich-trinh/")')
  await friend.goto(`${url}?hong${link.slice(link.indexOf('#'), -4)}`)
  check('link bị cắt thì báo rõ', (await friend.text()).includes('Link này bị thiếu hoặc quá cũ'))
  check('máy người nhận không có lỗi', friend.errors.length === 0, friend.errors.join(' | ').slice(0, 300))

  return { hash: await page.eval('location.hash'), title: pick }
}

/** Đang mất mạng: lịch trình đã chốt vẫn mở được, vẫn bốc kèo mới được. */
export async function offlineFlow({ page, saved, check }) {
  await page.tap('Bốc kèo', { within: 'nav' })
  await page.tap(saved.title, main)
  await page.waitFor('document.querySelector("#lich")')
  check('mất mạng vẫn mở được lịch trình', (await stops(page)).length > 0)
  await page.tap('Bốc kèo', { within: 'nav' })
  await page.tap('Vài tiếng', main)
  await page.tap('Bốc kèo', main)
  await page.waitFor('document.querySelectorAll("main article").length > 0')
  check('mất mạng vẫn bốc được', (await titles(page)).length === 3)
}

const names = (page) => page.eval('[...document.querySelectorAll("main li a .font-semibold")].map((e) => e.innerText)')
const summary = (page) => page.eval('document.querySelector("main [role=status]")?.innerText ?? ""')

/** Khám phá: tìm không dấu, lọc, xem một chỗ, muốn đi, ẩn rồi hoàn tác, bản đồ, tự thêm chỗ rồi bốc kèo ra chỗ đó. */
export async function exploreFlow({ page, check }) {
  await page.tap('Khám phá', { within: 'nav' })
  await page.waitFor('document.querySelectorAll("main li a").length > 20')
  await page.fill('Tìm chỗ chơi', 'ca phe yen tinh')
  const kinds = await page.eval('[...document.querySelectorAll("main li a")].slice(0, 8).map((a) => a.innerText)')
  check('tìm "ca phe yen tinh" ra quán cà phê', kinds.length > 4 && kinds.every((t) => t.includes('Cà phê ·')))

  await page.tap('Xoá chữ đang tìm', main)
  await page.tap('Lọc', main)
  await page.tap('Văn hóa', { within: 'dialog' })
  await page.tap('Trong 10 km', { within: 'dialog' })
  await page.tap('Xem ', { within: 'dialog' })
  check(
    'lọc theo loại và tầm xa',
    (await page.eval('document.querySelectorAll("dialog").length')) === 0,
    await summary(page),
  )
  const [pick] = await names(page)
  await page.tap(pick, main)
  await page.waitFor('location.hash.startsWith("#/cho/")')
  await page.shot('.work/shots/smoke-cho.png')
  await page.tap('Muốn đi', main)
  await page.tap('Bốc kèo quanh chỗ này', main)
  await page.tap('Bốc kèo', { within: 'form' })
  await page.waitFor('document.querySelector("main article")')
  check(
    `bốc kèo quanh ${pick}`,
    (await page.eval('document.querySelector("main article ol").innerText')).includes(pick),
  )
  await page.tap('Quay lại', main)
  await page.tap('Đừng rủ mình tới đây nữa', main)
  await page.tap('Hoàn tác', main)
  check(
    'hoàn tác ẩn thì vẫn còn muốn đi',
    await page.eval('document.querySelector("main button[aria-pressed=true]") !== null'),
  )
  await page.tap('Đừng rủ mình tới đây nữa', main)
  await page.tap('Quay lại', main)
  await page.waitFor('document.querySelectorAll("main li a").length > 0')
  check('chỗ đã ẩn không còn trong danh sách', !(await names(page)).includes(pick))

  await page.tap('Bản đồ', main)
  await page.waitFor('document.querySelectorAll(".map-pin").length > 1')
  await page.waitFor('[...document.querySelectorAll(".leaflet-tile")].some((t) => t.naturalWidth > 0)')
  for (let i = 0; i < 6 && !(await page.eval('document.querySelector(".map-spot") !== null')); i++) {
    await page.tapAt('.map-pin')
    await page.sleep(700)
  }
  await page.tapAt('.map-spot')
  await page.waitFor('document.querySelector("main .leaflet-container ~ div a")')
  check('chạm một chấm trên bản đồ ra thẻ', true)
  await page.shot('.work/shots/smoke-ban-do.png')
  await page.tap('Danh sách', main)

  await page.tap('Thêm chỗ', main)
  await page.tap('Thêm chỗ này', main)
  check('thiếu tên thì nhắc ngay tại ô', (await page.text()).includes('Đặt tên cho chỗ này'))
  await page.fill('Tên chỗ', 'Quán thử của mình')
  await page.eval(`(() => {
    const s = document.querySelector('#khu')
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, 'Quận 4')
    s.dispatchEvent(new Event('change', { bubbles: true }))
  })()`)
  await page.tap('Thêm chỗ này', main)
  await page.waitFor('location.hash.startsWith("#/cho/rieng-")')
  await page.tap('Bốc kèo quanh chỗ này', main)
  await page.tap('Bốc kèo', { within: 'form' })
  await page.waitFor('document.querySelector("main article")')
  check(
    'bốc kèo ra được chỗ tự thêm',
    (await page.eval('document.querySelector("main article ol").innerText')).includes('Quán thử của mình'),
  )
  await page.shot('.work/shots/smoke-cho-rieng.png')
}
