import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

/** Lùi một trang. Mở thẳng từ link nên không có gì để lùi thì về trang cho trước. */
export function useBack(fallback: string): () => void {
  const navigate = useNavigate()
  return () => {
    const state: unknown = window.history.state
    const idx = typeof state === 'object' && state !== null && 'idx' in state ? Number(state.idx) : 0
    if (idx > 0) navigate(-1)
    else navigate(fallback, { replace: true })
  }
}

export function BackButton({ fallback }: { fallback: string }) {
  const back = useBack(fallback)
  return (
    <button
      type="button"
      onClick={back}
      className="press -mt-3 -ml-2 inline-flex min-h-12 items-center pr-3 font-semibold"
    >
      <ChevronLeft size={24} aria-hidden="true" />
      Quay lại
    </button>
  )
}
