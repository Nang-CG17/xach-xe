import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '../ui/Button'

interface Props {
  children: ReactNode
}

interface State {
  failed: boolean
}

/** Chặn lỗi khi render để không bao giờ trắng trang. React chưa có cách viết bằng hàm. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Trang gặp lỗi', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto max-w-app space-y-4 px-4 py-12">
        <h1 className="text-h2 font-bold">Trang này vừa bị vấp</h1>
        <p className="text-ink-soft">Dữ liệu trên máy bạn vẫn còn nguyên. Tải lại là thường sẽ ổn.</p>
        <Button onClick={() => window.location.reload()}>Tải lại trang</Button>
      </div>
    )
  }
}
