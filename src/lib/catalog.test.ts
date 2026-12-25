import { expect, test } from 'vitest'
import { loadCatalog } from './catalog'

const file = (over = {}) => new Response(JSON.stringify({ version: 2, updatedAt: '2026-12-26', items: [], ...over }))

test('đọc ba file, lấy ngày cập nhật mới nhất', async () => {
  const urls: string[] = []
  const c = await loadCatalog('./', async (url) => {
    urls.push(String(url))
    return file(String(url).includes('events') ? { updatedAt: '2026-12-31' } : {})
  })
  expect(urls).toEqual(['./data/places.json', './data/destinations.json', './data/events.json'])
  expect(c?.updatedAt).toBe('2026-12-31')
})

test('mất mạng, thiếu file hay sai phiên bản thì null', async () => {
  expect(await loadCatalog('./', () => Promise.reject(new TypeError('Failed to fetch')))).toBeNull()
  expect(await loadCatalog('./', async () => new Response('', { status: 404 }))).toBeNull()
  expect(await loadCatalog('./', async () => file({ version: 1 }))).toBeNull()
})
