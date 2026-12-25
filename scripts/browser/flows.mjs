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
