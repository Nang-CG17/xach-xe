import { useState } from 'react'
import { useUser } from '../store/user'
import { Button } from '../ui/Button'

/** Báo khi máy không cho lưu. Đọc rồi thì thôi, không nhắc lại trong lần mở này. */
export function SaveWarning() {
  const failed = useUser((s) => s.saveFailed)
  const [seen, setSeen] = useState(false)
  return (
    <div role="status">
      {failed && !seen ? (
        <div className="mx-auto max-w-app space-y-3 border-b border-line bg-surface p-4">
          <p>Máy không cho lưu nên lần sau mở lại sẽ mất. Thử tắt chế độ ẩn danh hoặc dọn bớt bộ nhớ.</p>
          <Button variant="secondary" onClick={() => setSeen(true)}>
            Mình hiểu rồi
          </Button>
        </div>
      ) : null}
    </div>
  )
}
