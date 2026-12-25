import { clear, createStore, del, entries, get, set, setMany } from 'idb-keyval'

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

export async function dropPhoto(id: string): Promise<void> {
  await del(id, store).catch(() => {})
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

/** Thay toàn bộ ảnh trên máy bằng ảnh trong file sao lưu. */
export async function restorePhotos(photos: [string, string][]): Promise<void> {
  const blobs = await Promise.all(
    photos.map(async ([id, url]): Promise<[string, Blob]> => [id, await (await fetch(url)).blob()]),
  )
  await clear(store)
  await setMany(blobs, store)
}

export const clearPhotos = (): Promise<void> => clear(store)
