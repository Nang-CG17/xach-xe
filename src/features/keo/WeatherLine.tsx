import { Cloud, CloudLightning, CloudRain, type LucideIcon, Sun } from 'lucide-react'
import { describe, HIGH_UV, RAIN_GEAR, type Sky, skyOf } from '../../lib/weather'
import type { WeatherBrief } from '../../types'

const ICON: Record<Sky, LucideIcon> = { clear: Sun, cloud: Cloud, rain: CloudRain, storm: CloudLightning }

interface Props {
  weather: WeatherBrief | null
  loading: boolean
  /** Thêm lời nhắc áo mưa, che nắng. */
  advice?: boolean
}

export function WeatherLine({ weather, loading, advice = false }: Props) {
  const Icon = weather ? ICON[skyOf(weather)] : Cloud
  const wet = weather !== null && weather.rainP >= RAIN_GEAR
  const hot = weather !== null && !wet && weather.uvMax >= HIGH_UV
  const text = weather ? describe(weather) : loading ? 'Đang ngó trời' : 'Chưa có dự báo'
  return (
    <span className={`flex items-start gap-2 ${wet ? 'font-semibold text-rain' : ''}`}>
      <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span>
        {advice && weather ? `Lúc đi chơi: ${text}` : text}
        {advice && wet ? '. Nhớ mang áo mưa' : ''}
        {advice && hot ? '. Nhớ che nắng' : ''}
      </span>
    </span>
  )
}
