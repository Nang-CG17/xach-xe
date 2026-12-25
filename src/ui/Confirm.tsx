import { useState } from 'react'
import { Button } from './Button'
import { focusOnShow, revealOnShow } from './focus'

interface Props {
  /** Chữ trên nút lúc chưa hỏi. */
  label: string
  question: string
  yes: string
  no?: string
  disabled?: boolean
  onYes: () => void
}

/** Nút cho việc không làm lại được: bấm thì hỏi thêm một câu ngay tại chỗ. */
export function Confirm({ label, question, yes, no = 'Giữ lại', disabled = false, onYes }: Props) {
  const [step, setStep] = useState<'idle' | 'asking' | 'kept'>('idle')
  if (step !== 'asking') {
    return (
      <Button
        // Bấm giữ lại thì bàn phím quay về đúng nút vừa rời đi.
        ref={step === 'kept' ? focusOnShow : undefined}
        variant="secondary"
        className="w-full"
        disabled={disabled}
        onClick={() => setStep('asking')}
      >
        {label}
      </Button>
    )
  }
  return (
    <div className="space-y-3 rounded-card border border-line bg-surface p-4">
      <p ref={revealOnShow} tabIndex={-1} className="outline-none">
        {question}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setStep('kept')}>
          {no}
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            setStep('idle')
            onYes()
          }}
        >
          {yes}
        </Button>
      </div>
    </div>
  )
}
