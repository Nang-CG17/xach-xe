/** Ghi nhớ trong lúc tab còn mở, để tải lại trang không mất chỗ đang làm dở. Máy không cho lưu thì thôi. */
export function readSession(key: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(`xx1:${key}`) ?? 'null')
  } catch {
    return null
  }
}

/** null là xoá. */
export function writeSession(key: string, value: unknown): void {
  try {
    if (value === null) sessionStorage.removeItem(`xx1:${key}`)
    else sessionStorage.setItem(`xx1:${key}`, JSON.stringify(value))
  } catch {
    // Ẩn danh hoặc hết chỗ: vẫn dùng được, chỉ là tải lại thì mất.
  }
}

/** Lấy lại đối tượng đã lưu, chỉ nhận những trường có cùng kiểu với bản mẫu. */
export function likeSample<T extends object>(sample: T, saved: unknown): T | null {
  if (typeof saved !== 'object' || saved === null) return null
  const old = new Map(Object.entries(saved))
  const fits = Object.entries(sample).every(([k, v]) => {
    const x: unknown = old.get(k)
    return v === null ? x !== undefined : typeof x === typeof v && Array.isArray(x) === Array.isArray(v) && x !== null
  })
  return fits ? { ...sample, ...saved } : null
}
