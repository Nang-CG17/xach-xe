import { useEffect } from 'react'
import { useRooms } from './rooms'

/** Đọc các phòng đã lưu lúc mở trang chơi chung đầu tiên. */
export function useRoomsReady(): boolean {
  const load = useRooms((s) => s.load)
  useEffect(() => {
    void load()
  }, [load])
  return useRooms((s) => s.ready)
}
