import { NavLink, useLocation } from 'react-router-dom'
import { TABS } from './routes'

export function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-safe lg:inset-y-0 lg:right-auto lg:w-56 lg:border-t-0 lg:border-r lg:pt-6"
    >
      <ul className="mx-auto flex h-nav max-w-app lg:h-auto lg:flex-col lg:gap-1 lg:px-3">
        {TABS.map(({ path, label, icon: Icon, under = [] }) => {
          const inside = under.some((x) => pathname.startsWith(x))
          return (
            <li key={path} className="flex-auto">
              <NavLink
                to={path}
                end={path === '/'}
                className={({ isActive }) =>
                  `press flex h-full flex-col items-center justify-center gap-1 text-nav lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-2 ${
                    isActive || inside ? 'font-bold text-brand-deep' : 'font-medium text-ink-soft'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`rounded-full px-3 ${isActive || inside ? 'bg-brand text-on-brand' : ''}`}>
                      <Icon size={22} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="whitespace-nowrap">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
