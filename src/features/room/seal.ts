import { fromText, fromUtf8, utf8 } from './bytes'

const IV = 12

async function importKey(key: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', fromText(key) ?? new Uint8Array(), 'AES-GCM', false, ['encrypt', 'decrypt'])
}

/** Khoá một đoạn chữ bằng khoá trong link phòng. Máy chủ trung gian chỉ thấy byte vô nghĩa. */
export async function seal(text: string, key: string, roomId: string): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(IV))
  const params = { name: 'AES-GCM', iv, additionalData: utf8(roomId) }
  const body = new Uint8Array(await crypto.subtle.encrypt(params, await importKey(key), utf8(text)))
  const out = new Uint8Array(IV + body.length)
  out.set(iv)
  out.set(body, IV)
  return out
}

/** Mở ra, null khi sai khoá, sai phòng hoặc bị sửa. */
export async function unseal(bytes: Uint8Array<ArrayBuffer>, key: string, roomId: string): Promise<string | null> {
  try {
    const params = { name: 'AES-GCM', iv: bytes.slice(0, IV), additionalData: utf8(roomId) }
    return fromUtf8(new Uint8Array(await crypto.subtle.decrypt(params, await importKey(key), bytes.slice(IV))))
  } catch {
    return null
  }
}
