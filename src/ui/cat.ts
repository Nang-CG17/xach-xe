import { Coffee, Footprints, Landmark, type LucideIcon, PartyPopper, Trees, UtensilsCrossed } from 'lucide-react'
import type { Cat } from '../types'

/** Sáu loại phân biệt bằng icon và nhãn, không có màu riêng. */
export const CATS: Record<Cat, { label: string; icon: LucideIcon }> = {
  cafe: { label: 'Cà phê', icon: Coffee },
  food: { label: 'Ăn uống', icon: UtensilsCrossed },
  nature: { label: 'Thiên nhiên', icon: Trees },
  activity: { label: 'Vận động', icon: Footprints },
  culture: { label: 'Văn hóa', icon: Landmark },
  fun: { label: 'Vui chơi', icon: PartyPopper },
}
