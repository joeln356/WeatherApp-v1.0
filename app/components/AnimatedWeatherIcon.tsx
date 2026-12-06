"use client"

import type { CSSProperties } from 'react'
import type { LucideIcon, LucideProps } from 'lucide-react'
import { Sun, Moon, Cloud, Cloudy, CloudLightning, Snowflake } from './Icones'

// Animated weather icons built from the existing Lucide icons + CSS keyframes
// (see "Animated weather icons" in globals.css, which also honours prefers-reduced-motion).

type Layers = {
  body?: 'sun' | 'moon'
  cloud?: 'cloud' | 'cloudy' | 'bolt'
  drops?: number
  flake?: boolean
}

const FAMILY: Record<string, Layers> = {
  '01': { body: 'sun' },
  '02': { body: 'sun', cloud: 'cloud' },
  '03': { body: 'sun', cloud: 'cloud' },
  '04': { cloud: 'cloudy' },
  '09': { cloud: 'cloud', drops: 5 },
  '10': { body: 'sun', cloud: 'cloud', drops: 3 },
  '11': { cloud: 'bolt' },
  '13': { flake: true },
  '50': { cloud: 'cloud' },
}

const CLOUD_ICON = { cloud: Cloud, cloudy: Cloudy, bolt: CloudLightning }

function AnimatedIcon({ layers, size = 24, strokeWidth = 2, className }: LucideProps & { layers: Layers }) {
  const s = Number(size) || 24
  const { body, cloud, drops = 0, flake } = layers
  const Body = body === 'moon' ? Moon : Sun
  const Cloudy_ = cloud ? CLOUD_ICON[cloud] : null
  const hasDrops = drops > 0

  const wrapper: CSSProperties & { '--s': string } = { width: s, height: s, '--s': `${s}px` }
  const place = (left: number, top: number, scale: number): CSSProperties => ({ left: s * left, top: s * top, width: s * scale, height: s * scale })

  return (
    <span className={`wi ${className ?? ''}`} style={wrapper} aria-hidden="true">
      {flake && <Snowflake className="wi-spin" size={s} strokeWidth={strokeWidth} style={place(0, 0, 1)} />}

      {body && !cloud && (
        <Body className={body === 'moon' ? 'wi-float' : 'wi-spin'} size={s} strokeWidth={strokeWidth} style={place(0, 0, 1)} />
      )}

      {body && Cloudy_ && (
        <Body
          className={body === 'moon' ? 'wi-float' : 'wi-spin'}
          size={s * 0.58}
          strokeWidth={strokeWidth}
          style={place(0.44, hasDrops ? -0.04 : 0, 0.58)}
        />
      )}

      {Cloudy_ && (
        <Cloudy_
          className={cloud === 'bolt' ? 'wi-flash' : 'wi-sway'}
          size={s * (body ? 0.82 : hasDrops ? 0.9 : 1)}
          strokeWidth={strokeWidth}
          style={place(body ? 0 : hasDrops ? 0.05 : 0, body ? (hasDrops ? 0.04 : 0.18) : hasDrops ? 0 : 0, body ? 0.82 : hasDrops ? 0.9 : 1)}
        />
      )}

      {hasDrops &&
        Array.from({ length: drops }, (_, i) => (
          <span
            key={i}
            className="wi-drop"
            style={{
              left: s * (0.24 + (0.5 * i) / Math.max(drops - 1, 1)),
              top: s * 0.62,
              width: Math.max(1.5, s * 0.045),
              height: s * 0.13,
              animationDelay: `${(i % 3) * 0.42 + i * 0.07}s`,
            }}
          />
        ))}
    </span>
  )
}

// One stable component per icon key, so React never remounts icons between renders.
const cache = new Map<string, LucideIcon>()

// Same contract as before: icon code ('01d', '10n', ...) -> a Lucide-compatible icon component.
export function getWeatherIcon(code: string): LucideIcon {
  const family = code.slice(0, 2) in FAMILY ? code.slice(0, 2) : '50'
  const night = code[2] === 'n'
  const key = `${family}${night ? 'n' : 'd'}`

  let icon = cache.get(key)
  if (!icon) {
    const base = FAMILY[family]
    const layers: Layers = night && base.body ? { ...base, body: 'moon' } : base
    const Component = (props: LucideProps) => <AnimatedIcon layers={layers} {...props} />
    Component.displayName = `AnimatedWeatherIcon(${key})`
    icon = Component as unknown as LucideIcon // consumers only render it with Lucide's props
    cache.set(key, icon)
  }
  return icon
}
