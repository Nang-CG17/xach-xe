/** Byte sang chữ dùng được trong link: base64 nhưng thay ký tự dễ bị ứng dụng nhắn tin làm hỏng. */
export function toText(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replaceAll('+', '-').replaceAll('/', '.').replaceAll('=', '')
}

export function fromText(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9.-]*$/.test(text)) return null
  try {
    return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('.', '/')), (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

export const randomText = (length: number): string => toText(crypto.getRandomValues(new Uint8Array(length)))

export const utf8 = (s: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(s)

export function fromUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}
