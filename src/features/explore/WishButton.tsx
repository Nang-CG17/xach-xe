import { Heart } from 'lucide-react'
import { toggleWish } from '../../store/personal'
import { userStore, useUser } from '../../store/user'

/** Nút tim trên thẻ: lưu hoặc bỏ lưu muốn đi. */
export function WishButton({ id, name }: { id: string; name: string }) {
  const on = useUser((s) => s.data.wishlist.includes(id))
  const toggle = () => {
    const { data, update } = userStore.getState()
    update(toggleWish(data, id))
  }
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Muốn đi ${name}`}
      onClick={toggle}
      className="press flex size-12 shrink-0 items-center justify-center"
    >
      <Heart size={24} aria-hidden="true" className={on ? 'fill-brand text-brand-deep' : 'text-ink-soft'} />
    </button>
  )
}
