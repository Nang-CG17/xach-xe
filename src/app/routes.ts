import { BookOpenCheck, Compass, Dices, type LucideIcon, Settings, UsersRound } from 'lucide-react'
import { type ComponentType, type LazyExoticComponent, lazy } from 'react'

export interface TabRoute {
  path: string
  label: string
  icon: LucideIcon
  /** Đầu đường dẫn của các trang con thuộc mục này, để thanh điều hướng vẫn sáng đúng mục. */
  under?: string[]
  page: LazyExoticComponent<ComponentType>
}

/** Năm trang chính, theo đúng thứ tự trên thanh điều hướng dưới. */
export const TABS: TabRoute[] = [
  {
    path: '/',
    label: 'Bốc kèo',
    icon: Dices,
    under: ['/lich-trinh/', '/k/'],
    page: lazy(() => import('../features/keo/KeoPage')),
  },
  {
    path: '/kham-pha',
    label: 'Khám phá',
    icon: Compass,
    under: ['/cho/', '/them-cho', '/sua-cho/', '/quanh/'],
    page: lazy(() => import('../features/explore/ExplorePage')),
  },
  {
    path: '/choi-chung',
    label: 'Chơi chung',
    icon: UsersRound,
    under: ['/p/', '/phong/', '/phieu/'],
    page: lazy(() => import('../features/room/RoomPage')),
  },
  {
    path: '/ho-chieu',
    label: 'Hộ chiếu',
    icon: BookOpenCheck,
    under: ['/dong-dau/', '/dau/'],
    page: lazy(() => import('../features/passport/PassportPage')),
  },
  { path: '/cai-dat', label: 'Cài đặt', icon: Settings, page: lazy(() => import('../features/settings/SettingsPage')) },
]

/** Trang con, không nằm trên thanh điều hướng. */
export const PAGES: { path: string; page: LazyExoticComponent<ComponentType> }[] = [
  { path: '/cho/:id', page: lazy(() => import('../features/explore/PlacePage')) },
  { path: '/them-cho', page: lazy(() => import('../features/explore/CustomPage')) },
  { path: '/sua-cho/:id', page: lazy(() => import('../features/explore/CustomPage')) },
  { path: '/quanh/:id', page: lazy(() => import('../features/explore/AroundPage')) },
  { path: '/dong-dau/cho/:id', page: lazy(() => import('../features/passport/StampPage')) },
  { path: '/dong-dau/keo/:id/:start', page: lazy(() => import('../features/passport/StampPage')) },
  { path: '/dau/:id', page: lazy(() => import('../features/passport/VisitPage')) },
  { path: '/lich-trinh/:id/:start', page: lazy(() => import('../features/itinerary/ItineraryPage')) },
  { path: '/choi-chung/mo', page: lazy(() => import('../features/room/NewRoomPage')) },
  { path: '/choi-chung/chuyen-may', page: lazy(() => import('../features/room/NewRoomPage')) },
  { path: '/p/:code', page: lazy(() => import('../features/room/JoinPage')) },
  { path: '/phong/:id', page: lazy(() => import('../features/room/PlayPage')) },
  { path: '/phieu/:code', page: lazy(() => import('../features/room/VotePage')) },
  { path: '/k/:code', page: lazy(() => import('../features/itinerary/SharedKeoPage')) },
]
