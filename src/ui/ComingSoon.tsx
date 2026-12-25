interface Props {
  title: string
  body: string
}

/** Trang tạm cho phần chưa làm. Xoá khi cả năm phần đã có nội dung thật. */
export function ComingSoon({ title, body }: Props) {
  return (
    <div className="space-y-4">
      <h1 className="text-h1 font-bold text-balance">{title}</h1>
      <div className="rounded-card border border-line bg-surface p-4">
        <p className="font-semibold">Phần này đang làm</p>
        <p className="mt-1 text-ink-soft">{body}</p>
      </div>
    </div>
  )
}
