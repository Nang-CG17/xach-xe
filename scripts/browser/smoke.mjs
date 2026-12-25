// Thử nhanh bản đang chạy: mở từng trang ở khổ điện thoại, bốc và chốt một kèo, gửi link cho máy khác, rồi cắt mạng và mở lại.
// Dùng: node scripts/browser/smoke.mjs [địa chỉ]   mặc định là link GitHub Pages
//       node scripts/browser/smoke.mjs --local     bản build trong dist/, mất mạng bằng cách tắt hẳn máy chủ
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { launch } from './cdp.mjs'
import { exploreFlow, keoFlow, offlineFlow, passPhoneFlow, passportFlow, roomFlow, wideFlow } from './flows.mjs'

const local = process.argv[2] === '--local'
const url = local ? 'http://localhost:4174/' : (process.argv[2] ?? 'https://nang-cg17.github.io/xach-xe/')
const server = local
  ? spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4174', '--strictPort'])
  : null
if (server) await new Promise((r) => server.stdout.once('data', r))
const TABS = ['Bốc kèo', 'Khám phá', 'Chơi chung', 'Hộ chiếu', 'Cài đặt']
mkdirSync('.work/shots', { recursive: true })

const browser = await launch()
let failed = false
const check = (name, ok, detail = '') => {
  if (!ok) failed = true
  console.log(`${ok ? 'ĐẠT' : 'HỎNG'}  ${name}${detail ? ` (${detail})` : ''}`)
}

let page
try {
  page = await browser.newPage()
  await page.goto(url)
  for (const tab of TABS) {
    await page.tap(tab, { within: 'nav' })
    await page.waitFor('document.querySelectorAll("main h1").length === 1')
    const wide = await page.eval('document.documentElement.scrollWidth > innerWidth')
    check(`trang ${tab}`, !wide, wide ? 'có cuộn ngang' : await page.eval('document.querySelector("h1").innerText'))
  }
  const saved = await keoFlow({ browser, page, url, check })
  await wideFlow({ page, plan: saved.hash, check })
  await exploreFlow({ page, check })
  await roomFlow({ browser, page, url, check })

  const fonts = await page.eval(
    'document.fonts.ready.then((f) => [...f].filter((x) => x.family.includes("Be Vietnam Pro") && x.status === "loaded").length)',
  )
  check('phông Be Vietnam Pro đã nạp', fonts > 0, `${fonts} mặt chữ`)

  await page.eval('navigator.serviceWorker.ready.then(() => true)')
  await page.waitFor('caches.keys().then((k) => k.length > 0)')
  await page.reload(1500)
  check('service worker nắm trang', await page.eval('navigator.serviceWorker.controller !== null'))

  await page.offline(true)
  if (server) {
    server.kill()
    await new Promise((r) => server.once('exit', r))
    const dead = await fetch(url).then(
      () => false,
      () => true,
    )
    check('máy chủ đã tắt hẳn', dead)
  }
  await page.reload()
  check('mở lại khi mất mạng', (await page.eval('document.querySelectorAll("main h1").length')) === 1)
  check('có dải báo mất mạng', (await page.text()).includes('Đang mất mạng'))
  for (const tab of TABS) {
    await page.tap(tab, { within: 'nav' })
    await page.waitFor('document.querySelectorAll("main h1").length === 1')
  }
  check('đổi đủ 5 trang khi mất mạng', !(await page.text()).includes('vừa bị vấp'))
  await offlineFlow({ page, saved, check })
  // Vẫn đang mất mạng: hộ chiếu và sao lưu không được cần tới mạng.
  await passportFlow({ page, check })
  await passPhoneFlow({ page, check })
  await page.shot('.work/shots/smoke-mat-mang.png')
  check('console không có lỗi', page.errors.length === 0, page.errors.join(' | ').slice(0, 300))
} catch (e) {
  check('chạy trọn kịch bản', false, e.message)
  await page?.shot('.work/shots/smoke-hong.png').catch(() => {})
  if (page?.errors.length) console.log(page.errors.join('\n').slice(0, 600))
} finally {
  server?.kill()
  await browser.close()
}
process.exit(failed ? 1 : 0)
