import { useUser } from '../../store/user'
import { ComingSoon } from '../../ui/ComingSoon'
import { PageSkeleton } from '../../ui/PageSkeleton'
import { HomePicker } from '../home/HomePicker'

export default function KeoPage() {
  const ready = useUser((s) => s.ready)
  const home = useUser((s) => s.data.home)
  const update = useUser((s) => s.update)

  if (!ready) return <PageSkeleton />
  if (!home) {
    return (
      <div className="space-y-4">
        <h1 className="text-h1 font-bold text-balance">Bạn xuất phát từ khu nào?</h1>
        <p className="text-ink-soft">Để mình tính đường chạy xe. Chỉ lưu trên máy bạn, đổi lúc nào cũng được.</p>
        <HomePicker current={null} onPick={(next) => update({ home: next })} />
      </div>
    )
  }
  return (
    <ComingSoon
      title="Cuối tuần đi đâu?"
      body="Chọn rảnh bao lâu, đi lúc nào, đi với ai. Mình lật ra 3 kèo để bạn chốt rồi xách xe đi."
    />
  )
}
