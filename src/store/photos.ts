import { createStore, delMany, entries, get, keys, set, setMany } from 'idb-keyval'

// Kho riêng cho ảnh: phần chữ được ghi lại sau mỗi lần bấm, không nên kéo theo cả đống ảnh.
const store = createStore('xachxe-photos', 'photos')

const MAX_SIDE = 1280
const QUALITY = 0.8

/** Cỡ mới, giữ tỉ lệ, cạnh dài không quá max. Ảnh nhỏ sẵn thì để nguyên. */
export function fitSize(w: number, h: number, max = MAX_SIDE): [number, number] {
  const k = Math.min(1, max / Math.max(w, h))
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]
}

/** Thu nhỏ ảnh vừa chọn, null khi máy không đọc được file này. Vẽ lại nên toạ độ chụp ghi trong ảnh cũng bị bỏ. */
export async function shrink(file: Blob): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const [w, h] = fitSize(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const pen = canvas.getContext('2d')
    pen?.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    return pen ? await new Promise((done) => canvas.toBlob(done, 'image/jpeg', QUALITY)) : null
  } catch {
    return null
  }
}

/** Trả về false khi máy không cho lưu (hết chỗ, ẩn danh). */
export async function savePhoto(id: string, photo: Blob): Promise<boolean> {
  try {
    await set(id, photo, store)
    return true
  } catch {
    return false
  }
}

export async function loadPhoto(id: string): Promise<Blob | null> {
  try {
    return (await get<Blob>(id, store)) ?? null
  } catch {
    return null
  }
}

const toDataUrl = (blob: Blob): Promise<string> =>
  new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result))
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(blob)
  })

/** Mọi ảnh ở dạng chữ, để đưa vào file sao lưu. */
export async function dumpPhotos(): Promise<[string, string][]> {
  const all = await entries<string, Blob>(store)
  return Promise.all(all.map(async ([id, blob]): Promise<[string, string]> => [id, await toDataUrl(blob)]))
}

/** Đọc ảnh từ file sao lưu. Ảnh hỏng thì bỏ qua ảnh đó. */
export async function parsePhotos(photos: [string, string][]): Promise<Map<string, Blob>> {
  const out = new Map<string, Blob>()
  for (const [id, url] of photos) {
    try {
      const blob = await (await fetch(url)).blob()
      const bitmap = await createImageBitmap(blob)
      bitmap.close()
      out.set(id, blob)
    } catch {
      // Ảnh này không đọc được, các ảnh khác vẫn nhập.
    }
  }
  return out
}

/** Thêm nhiều ảnh, được hết hoặc không gì cả. Trả về mã những ảnh trước đó chưa có, null khi máy không cho lưu. */
export async function addPhotos(photos: Map<string, Blob>): Promise<string[] | null> {
  try {
    const had = new Set(await keys<string>(store))
    await setMany([...photos], store)
    return [...photos.keys()].filter((id) => !had.has(id))
  } catch {
    return null
  }
}

/** Bỏ những ảnh không còn dấu nào dùng. Hỏng thì chỉ tốn chỗ, không mất gì. */
export async function keepOnly(ids: ReadonlySet<string>): Promise<void> {
  const all = await keys<string>(store).catch(() => [])
  await dropPhotos(all.filter((id) => !ids.has(id)))
}

export async function dropPhotos(ids: string[]): Promise<void> {
  await delMany(ids, store).catch(() => {})
}
