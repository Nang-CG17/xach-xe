import { Heart, Undo2, X } from 'lucide-react'
import {
  AnimatePresence,
  motion,
  type PanInfo,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui/Button'
import { DeckCard, useCardName } from './DeckCard'

interface Props {
  deck: string[]
  seen: number
  onVote: (like: boolean) => void
  onUndo: () => void
}

/** Kéo quá chừng này, hoặc hất đủ nhanh, là tính. */
const FAR = 100
const FAST = 500

/** Chồng thẻ để quẹt. Phiếu ghi ngay lúc buông tay, thẻ bay ra chỉ là hình ảnh nên quẹt nhanh cỡ nào cũng không mất. */
export function SwipeDeck({ deck, seen, onVote, onUndo }: Props) {
  /** Hướng của lần quẹt gần nhất, để thẻ cũ bay đúng phía. */
  const [side, setSide] = useState<1 | -1>(1)
  const key = deck[seen]
  const next = deck[seen + 1]
  const nameOf = useCardName()
  const likeButton = useRef<HTMLButtonElement>(null)
  const send = (like: boolean) => {
    setSide(like ? 1 : -1)
    // Màn hình thấp thì đang cuộn dở: thẻ mới phải thấy từ đầu.
    window.scrollTo(0, 0)
    onVote(like)
  }
  const undo = () => {
    // Về tới thẻ đầu thì nút lùi bị khoá, đừng để bàn phím rơi mất chỗ.
    if (seen === 1) likeButton.current?.focus({ preventScroll: true })
    onUndo()
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === 'ArrowRight') send(true)
      if (e.key === 'ArrowLeft') send(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <div className="flex flex-1 flex-col gap-4">
      <p className="font-semibold tabular-nums" role="status">
        Thẻ {Math.min(seen + 1, deck.length)} trên {deck.length}
        {key ? <span className="sr-only">: {nameOf(key)}</span> : null}
      </p>
      <div className="relative -mx-4 grid flex-1 grid-cols-[minmax(0,1fr)] overflow-x-clip px-4 *:col-start-1 *:row-start-1">
        {next ? (
          <div aria-hidden="true" className="scale-95 opacity-60">
            <DeckCard key={next} card={next} />
          </div>
        ) : null}
        <AnimatePresence initial={false} custom={side}>
          {key ? (
            <SwipeCard key={key} onSend={send}>
              <DeckCard card={key} />
            </SwipeCard>
          ) : null}
        </AnimatePresence>
      </div>
      <div className="sticky bottom-nav z-10 -mx-4 -mb-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 bg-bg px-4 py-3">
        <Button variant="secondary" className="min-h-14 gap-1.5! px-1! text-lead" onClick={() => send(false)}>
          <X size={20} aria-hidden="true" />
          Bỏ qua
        </Button>
        <Button
          variant="secondary"
          className="min-h-14"
          aria-label="Lùi lại một thẻ"
          disabled={seen === 0}
          onClick={undo}
        >
          <Undo2 size={24} aria-hidden="true" />
        </Button>
        <Button ref={likeButton} className="gap-1.5! px-1!" onClick={() => send(true)}>
          <Heart size={20} aria-hidden="true" />
          Thích
        </Button>
      </div>
    </div>
  )
}

function SwipeCard({ onSend, children }: { onSend: (like: boolean) => void; children: React.ReactNode }) {
  const calm = useReducedMotion()
  // Thẻ đang bay ra không được hứng ngón tay của cú quẹt kế tiếp.
  const here = useIsPresent()
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-300, 300], [-12, 12])
  const like = useTransform(x, [20, FAR], [0, 1])
  const skip = useTransform(x, [-FAR, -20], [1, 0])
  const release = (e: Event, { offset, velocity }: PanInfo) => {
    // Trình duyệt giành lại ngón tay để cuộn trang thì cũng báo "thả", nhưng đó không phải một phiếu.
    if (e.type === 'pointercancel' || Math.abs(offset.y) > Math.abs(offset.x)) return
    const flung = Math.abs(velocity.x) > FAST && Math.sign(velocity.x) === Math.sign(offset.x)
    if (Math.abs(offset.x) > FAR || flung) onSend(offset.x > 0)
  }
  return (
    <motion.div
      drag="x"
      dragDirectionLock
      // Không qua ngưỡng thì lò xo kéo về giữa.
      dragSnapToOrigin
      dragTransition={{ bounceStiffness: 500, bounceDamping: 35 }}
      style={{ x, rotate: calm ? 0 : rotate }}
      variants={{
        exit: (side: number) => (calm ? { opacity: 0 } : { x: side * 480, opacity: 0 }),
      }}
      exit="exit"
      transition={{ duration: 0.22, ease: 'easeOut' }}
      onDragEnd={release}
      className={`relative select-none ${here ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
    >
      {children}
      <Stamp style={{ opacity: like }} className="left-4 border-ok text-ok">
        Thích
      </Stamp>
      <Stamp style={{ opacity: skip }} className="right-4 border-ink-soft text-ink-soft">
        Bỏ qua
      </Stamp>
    </motion.div>
  )
}

function Stamp({ className, ...rest }: React.ComponentProps<typeof motion.span>) {
  return (
    <motion.span
      aria-hidden="true"
      className={`absolute top-4 rounded-control border-2 bg-surface px-3 py-1 text-lead font-bold ${className}`}
      {...rest}
    />
  )
}
