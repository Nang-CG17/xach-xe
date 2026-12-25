import { NavLink } from 'react-router-dom'
import { TABS } from './routes'

export function BottomNav() {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-safe"
    >
      <ul className="mx-auto flex h-nav max-w-app">
        {TABS.map(({ path, label, icon: Icon }) => (
          <li key={path} className="flex-auto">
            <NavLink
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `press flex h-full flex-col items-center justify-center gap-1 text-caption ${
                  isActive ? 'font-bold text-brand-deep' : 'font-medium text-ink-soft'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`rounded-full px-3 ${isActive ? 'bg-brand text-on-brand' : ''}`}>
                    <Icon size={22} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="whitespace-nowrap">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
