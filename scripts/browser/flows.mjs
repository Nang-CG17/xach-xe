import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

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
  await page.tap('Văn hoá', { within: 'dialog' })
  await page.tap('Trong 10 km', { within: 'dialog' })
  await page.tap('Coi ', { within: 'dialog' })
  check(
    'lọc theo loại và tầm xa',
    (await page.eval('document.querySelectorAll("dialog").length')) === 0,
    await summary(page),
  )
  const [pick] = await names(page)
  await page.tap(pick, main)
  await page.waitFor('location.hash.startsWith("#/cho/") && !!document.querySelector("main h1")')
  await page.shot('.work/shots/smoke-cho.png')
  await page.tap('Muốn đi', main)
  await page.tap('Bốc kèo quanh chỗ này', main)
  await page.tap('Bốc kèo', { within: 'form' })
  await page.waitFor('document.querySelector("main article")')
  check(
    `bốc kèo quanh ${pick}`,
    (await page.eval('document.querySelector("main article ol").innerText')).includes(pick),
  )
  // Chợ nổi chỉ họp lúc sáng sớm và ở xa: app phải tự chọn giờ tới kịp, và không cuộn mất tiêu đề.
  const here = await page.eval('location.hash')
  await page.eval('location.hash = "#/quanh/cho-noi-cai-rang"')
  await page.waitFor('document.querySelector("main h1")?.innerText.includes("Cái Răng")')
  await page.tap('Bốc kèo', { within: 'form' })
  await page.waitFor('document.querySelector("main article")')
  check(
    'chỗ xa, họp sớm vẫn có trong kèo',
    await page.eval(
      'document.querySelector("main article ol").innerText.includes("Cái Răng") && scrollY === 0 && !document.querySelector("main [role=alert]")',
    ),
  )
  await page.eval(`location.hash = ${JSON.stringify(here)}`)
  await page.waitFor(`document.querySelector("main h1")?.innerText.includes(${JSON.stringify(pick)})`)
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

/** Sửa thẳng dữ liệu đã lưu trong máy rồi mở lại app, để giả làm chuyện đã xảy ra từ mấy hôm trước. fn viết bằng chữ, nhận d. */
export async function editSaved(page, fn) {
  await page.eval(`new Promise((done, fail) => {
    const open = indexedDB.open('keyval-store')
    open.onerror = () => fail(open.error)
    open.onsuccess = () => {
      const store = open.result.transaction('keyval', 'readwrite').objectStore('keyval')
      const get = store.get('xachxe-user')
      get.onsuccess = () => {
        const d = get.result
        ;(${fn})(d)
        store.put(d, 'xachxe-user').onsuccess = () => { open.result.close(); done(true) }
      }
    }
  })`)
  await page.reload(1200)
}

/** Hộ chiếu: app hỏi "đi chưa", đóng dấu cả kèo có ảnh, mở huy hiệu, sửa dấu, sao lưu rồi xoá sạch rồi nhập lại. */
export async function passportFlow({ page, check }) {
  await page.tap('Bốc kèo', { within: 'nav' })
  await editSaved(
    page,
    '(d) => { const p = d.plans[0].keo; const t = 2 * 864e5; p.start -= t; p.end -= t; for (const s of p.stops) s.arrive -= t }',
  )
  await page.waitFor('document.querySelector("#di-chua")')
  check('kèo qua giờ về thì hỏi đi chưa', true, await page.eval('document.querySelector("#di-chua").innerText'))
  await page.tap('Đi rồi', main)
  await page.waitFor('document.querySelectorAll("main form section").length > 0')
  await page.tap('Đóng ', { within: 'form' })
  check('chưa chấm sao thì nhắc', (await page.text()).includes('Chấm giùm mình mấy sao'))
  const n = await page.eval('document.querySelectorAll("main form section").length')
  for (let i = 0; i < n; i++) {
    await page.eval(
      `document.querySelectorAll("main form section")[${i}].querySelectorAll("input[type=radio]")[4].click()`,
    )
  }
  await page.reload(1200)
  await page.waitFor('document.querySelector("main form")')
  check(
    'tải lại giữa chừng vẫn còn sao đã chấm',
    (await page.eval('document.querySelectorAll("main form input[type=radio]:checked").length')) === n,
  )
  await page.upload('main form input[type=file]', resolve('.work/shots/smoke-cho.png'))
  await page.waitFor('document.querySelector("main form img")?.naturalWidth > 0')
  await page.shot('.work/shots/smoke-dong-dau.png')
  await page.tap('Đóng ', { within: 'form' })
  await page.waitFor('document.querySelector("main h1").innerText.startsWith("Đã đóng")')
  check(`đóng ${n} dấu, mở huy hiệu đầu tiên`, (await page.text()).includes('Huy hiệu Khai trương'))
  await page.sleep(900)
  await page.shot('.work/shots/smoke-an-mung.png')
  await page.tap('Coi hộ chiếu', main)
  await page.waitFor('document.querySelectorAll("main a[href*=dau]").length > 0')
  const total = await page.eval('document.querySelector("main [aria-label^=Cấp]").innerText')
  check('hộ chiếu lên điểm', /[1-9]\d* điểm/.test(total), total.replace(/\n+/g, ', '))
  await page.shot('.work/shots/smoke-ho-chieu.png')
  check('không hỏi lại kèo đã đóng dấu', !(await page.eval('document.querySelector("#di-chua") !== null')))

  await page.eval('document.querySelector("main a[href*=dau]").click()')
  await page.waitFor('document.querySelector("main textarea")')
  await page.eval('document.querySelector("main textarea").focus()')
  await page.call('Input.insertText', { text: 'Lần sau đi sớm hơn' })
  await page.tap('Lưu thay đổi', main)
  await page.waitFor('document.body.innerText.includes("Lần sau đi sớm hơn")')
  check('sửa được ghi chú', true)

  await page.tap('Cài đặt', { within: 'nav' })
  await page.eval(`(() => {
    const make = URL.createObjectURL
    URL.createObjectURL = (b) => { if (b.type === 'application/json') window.__file = b; return make(b) }
    HTMLAnchorElement.prototype.click = function () {}
  })()`)
  await page.tap('Xuất file', main)
  await page.waitFor('window.__file')
  const file = resolve('.work/shots/sao-luu.json')
  writeFileSync(file, await page.eval('window.__file.text()'))
  await page.tap('Xoá sạch dữ liệu', main)
  await page.tap('Xoá sạch', { ...main, exact: true })
  await page.waitFor('document.body.innerText.includes("Đã xoá sạch.")')
  await page.tap('Hộ chiếu', { within: 'nav' })
  check('xoá sạch thì không còn dấu nào', (await page.text()).includes('Chưa có dấu nào'))
  await page.tap('Cài đặt', { within: 'nav' })
  await page.upload('main input[type=file]', file)
  await page.tap('Nhập và thay', main)
  await page.waitFor('document.body.innerText.includes("Đã nhập xong")')
  await page.tap('Hộ chiếu', { within: 'nav' })
  await page.waitFor('document.querySelector("main li img")?.naturalWidth > 0')
  const again = await page.eval('document.querySelector("main [aria-label^=Cấp]").innerText')
  check(
    'nhập lại thấy đủ dấu, điểm và ảnh',
    again.split('điểm')[0] !== '' && (await page.text()).includes('Lần sau đi sớm hơn'),
    again.replace(/\n+/g, ', '),
  )
}

const swipeAll = async (page, pattern) => {
  for (const c of pattern) await page.tap(c === '1' ? 'Thích' : 'Bỏ qua', main)
}

const typeName = async (page, name) => {
  await page.eval('document.querySelector("main form input").focus(); document.activeElement.select()')
  await page.call('Input.insertText', { text: name })
}

const seesText = (page, text, timeout = 20_000) =>
  page.waitFor(`document.querySelector("main").innerText.includes(${JSON.stringify(text)})`, timeout)

/** Chơi chung: hai người trên hai máy riêng, qua máy chủ thật. Khách tải lại giữa chừng. Phòng nào cũng phải ra cùng lịch trình. */
export async function roomFlow({ browser, page, url, check }) {
  await page.tap('Chơi chung', { within: 'nav' })
  await page.tap('Mở phòng', main)
  await page.waitFor('document.querySelector("main form input")')
  await typeName(page, 'Ớt')
  await page.tap('Ngày mai', { within: 'form' })
  await page.tap('Mở phòng', { within: 'form' })
  await seesText(page, 'Mời cả nhóm vào')
  await page.eval('navigator.share = undefined; navigator.clipboard.writeText = async (t) => { window.__link = t }')
  await page.tap('Chép link', main)
  await page.waitFor('window.__link')
  const link = await page.eval('window.__link')
  check('link phòng đúng dạng', link.startsWith(`${url}#/p/1_`), `${link.length} ký tự`)

  const guest = await browser.newPage({ isolated: true })
  await guest.goto(link, 1500)
  await seesText(guest, 'Ớt rủ bạn')
  await typeName(guest, 'Lan')
  await guest.tap('Vào quẹt', main)
  await seesText(guest, 'Thẻ 1 trên')
  await seesText(page, 'Đã vào: Lan')
  check('chủ phòng thấy khách vào', true)
  const deck = await guest.eval('parseInt(document.querySelector("main [role=status]").innerText.split(" trên ")[1])')
  await swipeAll(guest, '101')
  await guest.reload(1500)
  await seesText(guest, 'Thẻ 4 trên')
  check('khách tải lại giữa chừng không mất phiếu', true)
  await swipeAll(guest, '0'.repeat(deck - 3))
  await page.tap('Bắt đầu quẹt', main)
  await swipeAll(page, `1${'0'.repeat(deck - 1)}`)
  await seesText(page, 'Ai cũng quẹt xong rồi')
  await page.tap('Coi kết quả', main)
  await seesText(guest, 'Cả 2 người thích')
  check('hai máy cùng thấy chỗ ai cũng thích', (await page.text()).includes('Cả 2 người thích'))
  await page.tap('Chốt ', main)
  await seesText(guest, 'Chốt! Đi')
  await seesText(page, 'Chốt! Đi')
  const list = 'document.querySelector("main ol").innerText'
  check('chốt xong cả nhóm cùng lịch trình', (await page.eval(list)) === (await guest.eval(list)))
  await page.shot('.work/shots/smoke-phong.png')
  check('máy khách không có lỗi', guest.errors.length === 0, guest.errors.join(' | ').slice(0, 300))
}

/** Mất mạng: chuyền một máy cho nhau, chơi trọn một ván. */
export async function passPhoneFlow({ page, check }) {
  await page.tap('Chơi chung', { within: 'nav' })
  await page.tap('Chuyền một máy', main)
  await page.waitFor('document.querySelector("main form input")')
  await typeName(page, 'Ba')
  await page.tap('Ngày mai', { within: 'form' })
  await page.tap('Bắt đầu quẹt', { within: 'form' })
  await seesText(page, 'Ba quẹt nè')
  const deck = await page.eval('parseInt(document.querySelector("main [role=status]").innerText.split(" trên ")[1])')
  await swipeAll(page, `10${'1'.repeat(deck - 2)}`)
  await typeName(page, 'Mẹ')
  await page.tap('Tới lượt người kế', main)
  await seesText(page, 'Mẹ quẹt nè')
  await swipeAll(page, `01${'0'.repeat(deck - 2)}`)
  await page.tap('Đủ người rồi', main)
  await seesText(page, 'Chưa có chỗ ai cũng thích')
  await page.tap('Chốt ', main)
  await seesText(page, 'Chốt! Đi')
  check('mất mạng vẫn chuyền máy chơi trọn ván', true)
}

/** Khổ máy tính bảng và máy tính: không cuộn ngang, máy tính có bản đồ bên phải và chỉ đường không đòi chế độ xe máy. */
export async function wideFlow({ page, plan, check }) {
  for (const [width, height] of [
    [768, 1024],
    [1280, 800],
  ]) {
    await page.resize(width, height)
    const bad = []
    for (const hash of ['#/', '#/kham-pha', '#/choi-chung', '#/ho-chieu', '#/cai-dat', plan]) {
      await page.eval(`location.hash = ${JSON.stringify(hash)}`)
      await page.waitFor('document.querySelectorAll("main h1").length === 1')
      await page.sleep(300)
      if (await page.eval('document.documentElement.scrollWidth > innerWidth')) bad.push(hash)
    }
    check(`khổ ${width} không cuộn ngang`, bad.length === 0, bad.join(' '))
  }
  await page.waitFor('document.querySelector("main .leaflet-container")')
  const [map, title] = await page.eval(
    '["main .leaflet-container", "main h1"].map((s) => document.querySelector(s).getBoundingClientRect().left)',
  )
  check('máy tính có bản đồ bên phải lịch trình', map > title + 300)
  const link = await page.eval('[...document.querySelectorAll("main a")].find((a) => a.href.includes("maps/dir")).href')
  check('máy tính chỉ đường né cao tốc', link.includes('travelmode=driving') && link.includes('avoid=highways'))
  await page.shot('.work/shots/smoke-may-tinh.png')
  await page.resize(375, 812)
  await page.eval('location.hash = "#/"')
}
