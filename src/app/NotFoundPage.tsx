import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'

export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className="space-y-4 py-6">
      <h1 className="text-h1 font-bold text-balance">Lạc đường rồi</h1>
      <p className="text-ink-soft">Trang bạn tìm không có ở đây. Quay về bốc một kèo cho chắc nha.</p>
      <Button onClick={() => navigate('/')}>Về trang bốc kèo</Button>
    </div>
  )
}
