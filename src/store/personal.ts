import type { Place } from '../types'
import type { UserData } from './data'

type Patch = Partial<Omit<UserData, 'version'>>

/** Lưu hoặc bỏ lưu muốn đi. Mới lưu đứng trước. */
export const toggleWish = ({ wishlist }: UserData, id: string): Patch => ({
  wishlist: wishlist.includes(id) ? wishlist.filter((x) => x !== id) : [id, ...wishlist],
})

/** Ẩn hẳn một chỗ. Lượt bốc đang mở mà có chỗ đó thì bỏ luôn, để không còn thấy nó ở đâu nữa. */
export function hide({ wishlist, hidden, round }: UserData, id: string): Patch {
  const inRound = round?.keos.some((k) => k.stops.some((s) => s.placeId === id))
  return {
    hidden: [id, ...hidden.filter((x) => x !== id)],
    wishlist: wishlist.filter((x) => x !== id),
    round: inRound ? null : round,
  }
}

export const unhide = ({ hidden }: UserData, id: string): Patch => ({ hidden: hidden.filter((x) => x !== id) })

/** Thêm chỗ mới hoặc ghi đè chỗ cũ cùng mã. */
export const saveCustom = ({ custom }: UserData, place: Place): Patch => ({
  custom: [place, ...custom.filter((p) => p.id !== place.id)],
})

/** Xoá chỗ tự thêm khỏi mọi danh sách. Kèo đã chốt vẫn giữ. */
export function removeCustom(data: UserData, id: string): Patch {
  const { round, wishlist, hidden } = hide(data, id)
  return { round, wishlist, hidden: hidden?.filter((x) => x !== id), custom: data.custom.filter((p) => p.id !== id) }
}
