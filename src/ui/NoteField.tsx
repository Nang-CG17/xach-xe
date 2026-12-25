interface Props {
  value: string
  onChange: (value: string) => void
}

/** Ghi chú vài dòng, dùng khi đóng dấu và khi sửa dấu. */
export function NoteField({ value, onChange }: Props) {
  return (
    <label className="block">
      <span className="mb-2 block font-semibold">Ghi chú</span>
      <textarea
        value={value}
        rows={2}
        maxLength={500}
        onChange={(e) => onChange(e.target.value)}
        placeholder="gọi món gì, ngồi chỗ nào, đi với ai"
        className="block w-full rounded-control border-2 border-line-strong bg-surface px-3 py-2 placeholder:text-ink-soft"
      />
    </label>
  )
}
