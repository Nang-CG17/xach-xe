// Điều khiển Chrome có sẵn trên máy qua giao thức DevTools, không cần thêm thư viện.
// Dùng để thử những thứ khung xem trước không làm được: service worker, mất mạng, chụp ảnh khổ điện thoại.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** App coi máy là điện thoại hay máy tính qua dòng này, ví dụ để chọn kiểu chỉ đường. */
const PHONE_UA =
  'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'

/** Mở Chrome headless với hồ sơ tạm. Luôn gọi close() khi xong. */
export async function launch() {
  const bin = CANDIDATES.find((p) => p && existsSync(p))
  if (!bin) throw new Error('Không tìm thấy Chrome. Đặt CHROME_PATH rồi chạy lại.')
  const profile = mkdtempSync(join(tmpdir(), 'xx-chrome-'))
  const child = spawn(
    bin,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  const endpoint = await new Promise((resolve, reject) => {
    let err = ''
    child.stderr.on('data', (chunk) => {
      err += chunk
      const m = err.match(/DevTools listening on (ws:\S+)/)
      if (m) resolve(m[1])
    })
    child.on('exit', () => reject(new Error(`Chrome thoát sớm: ${err.slice(-300)}`)))
    setTimeout(() => reject(new Error('Chrome mở quá lâu')), 15_000)
  })

  const ws = new WebSocket(endpoint)
  await new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = () => reject(new Error('Không nối được với Chrome'))
  })
  let nextId = 0
  const pending = new Map()
  const listeners = new Set()
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data)
    if (msg.id) {
      const p = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`))
      else p.resolve(msg.result)
    } else for (const fn of listeners) fn(msg)
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId
      pending.set(id, { resolve, reject, method })
      ws.send(JSON.stringify({ id, method, params, sessionId }))
    })

  /** Mở một tab ở khổ điện thoại. isolated: hồ sơ riêng, như tab ẩn danh hoặc một người khác. */
  async function newPage({ width = 375, height = 812, dark = false, reducedMotion = false, isolated = false } = {}) {
    const context = isolated ? await send('Target.createBrowserContext') : {}
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', ...context })
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
    const call = (method, params) => send(method, params, sessionId)
    const errors = []
    listeners.add((msg) => {
      if (msg.sessionId !== sessionId) return
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails
        errors.push(d.exception?.description ?? d.text)
      }
      if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
        errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '))
      }
    })
    await call('Page.enable')
    await call('Runtime.enable')
    await call('Network.enable')
    const page = {
      call,
      errors,
      sleep,
      async resize(w, h) {
        const mobile = w < 768
        await call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile })
        await call('Emulation.setUserAgentOverride', { userAgent: mobile ? PHONE_UA : '' })
      },
      media: (opts) =>
        call('Emulation.setEmulatedMedia', {
          features: [
            { name: 'prefers-color-scheme', value: opts.dark ? 'dark' : 'light' },
            { name: 'prefers-reduced-motion', value: opts.reducedMotion ? 'reduce' : 'no-preference' },
          ],
        }),
      async goto(url, settle = 600) {
        await call('Page.navigate', { url })
        await page.waitFor('document.readyState === "complete"')
        await sleep(settle)
      },
      async reload(settle = 600) {
        await call('Page.reload')
        await sleep(200)
        await page.waitFor('document.readyState === "complete"')
        await sleep(settle)
      },
      async eval(expression) {
        const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
        return r.result.value
      },
      async waitFor(expression, timeout = 10_000) {
        const end = Date.now() + timeout
        while (Date.now() < end) {
          // Ép về đúng/sai: phần tử DOM do React dựng không chép ra ngoài được.
          if (await page.eval(`Promise.resolve(${expression}).then(Boolean)`).catch(() => false)) return
          await sleep(80)
        }
        throw new Error(`Chờ quá lâu: ${expression}`)
      },
      /** Bấm bằng chạm thật (không gọi click() trong trang) vào phần tử có chữ hoặc nhãn này, nằm trong khung within. */
      async tap(label, { exact = false, within = 'body' } = {}) {
        const find = `(() => {
          const want = ${JSON.stringify(label)}, exact = ${exact}
          const name = (e) => (e.getAttribute('aria-label') || e.innerText || '').replace(/\\s+/g, ' ').trim()
          const all = [...document.querySelectorAll('a,button,[role=button],[role=radio],[role=tab],label,input,summary')].filter((e) => e.closest(${JSON.stringify(within)}))
          const el = all.find((e) => name(e) === want) || (exact ? null : all.find((e) => name(e).includes(want)))
          if (!el) return null
          el.scrollIntoView({ block: 'center', behavior: 'instant' })
          const r = el.getBoundingClientRect()
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        })()`
        await page.waitFor(`${find} !== null`, 5000).catch(() => {
          throw new Error(`Không thấy nút "${label}"`)
        })
        const pos = await page.eval(find)
        await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pos] })
        await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await sleep(250)
      },
      /** Đưa một tệp trên máy vào ô chọn tệp. */
      async upload(selector, file) {
        await page.waitFor(`document.querySelector(${JSON.stringify(selector)})`, 5000)
        const { result } = await call('Runtime.evaluate', {
          expression: `document.querySelector(${JSON.stringify(selector)})`,
        })
        await call('DOM.setFileInputFiles', { files: [file], objectId: result.objectId })
        await sleep(500)
      },
      /** Chạm vào phần tử đầu tiên khớp bộ chọn và đang nằm gọn trong màn hình. */
      async tapAt(selector) {
        const pos = await page.eval(`(() => {
          for (const e of document.querySelectorAll(${JSON.stringify(selector)})) {
            const r = e.getBoundingClientRect()
            const [x, y] = [r.x + r.width / 2, r.y + r.height / 2]
            if (e.contains(document.elementFromPoint(x, y))) return { x, y }
          }
          return null
        })()`)
        if (!pos) throw new Error(`Không chạm được vào ${selector}`)
        await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pos] })
        await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await sleep(250)
      },
      /** Gõ vào ô có nhãn này, thay cho chữ đang có. */
      async fill(label, text) {
        const focus = `(() => {
          const want = ${JSON.stringify(label)}
          const el = [...document.querySelectorAll('input')].find((e) => e.getAttribute('aria-label') === want || [...(e.labels ?? [])].some((l) => l.innerText.trim() === want))
          el?.focus()
          el?.select()
          return Boolean(el)
        })()`
        await page.waitFor(focus, 5000).catch(() => {
          throw new Error(`Không thấy ô "${label}"`)
        })
        await call('Input.insertText', { text })
        await sleep(300)
      },
      offline: (on) =>
        call('Network.emulateNetworkConditions', {
          offline: on,
          latency: 0,
          downloadThroughput: -1,
          uploadThroughput: -1,
        }),
      async shot(file) {
        const { data } = await call('Page.captureScreenshot', { format: 'png' })
        writeFileSync(file, Buffer.from(data, 'base64'))
      },
      text: () => page.eval('document.body.innerText'),
    }
    await page.resize(width, height)
    await page.media({ dark, reducedMotion })
    await call('Emulation.setTouchEmulationEnabled', { enabled: true })
    return page
  }

  async function close() {
    await send('Browser.close').catch(() => {})
    await new Promise((r) => (child.exitCode === null ? child.on('exit', r) : r()))
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }

  return { newPage, close }
}
