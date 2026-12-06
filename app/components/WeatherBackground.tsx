"use client"

import { useMemo } from 'react'
import { getSky } from '../lib/weather'

// One fixed landscape (mountains, lake, pines). Only light, atmosphere and weather change,
// and every change is cross-faded via CSS transitions. Pure CSS/SVG: no image assets.

type Props = {
  weatherCode: number
  isDay: boolean
  progress: number // sun (day) / moon (night) position along its arc, 0..1
  twilight: number // 0..1, strongest at sunrise/sunset
}

// ---------- colour helpers ----------
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

const PALETTE = {
  day:       { m1: '#7f9fc4', m2: '#587d9f', m3: '#3b6155', hill: '#2f5a3c', tree: '#14301f', lake: '#5f8fb5', cloud: '#ffffff', haze: '#dcebf7' },
  night:     { m1: '#1e2d50', m2: '#141f3c', m3: '#0c1629', hill: '#0a1b19', tree: '#040810', lake: '#0b1730', cloud: '#6b7fa3', haze: '#26365c' },
  dullDay:   { m1: '#98a4b2', m2: '#707e8d', m3: '#47565b', hill: '#3b5244', tree: '#1c2b27', lake: '#7b8b9b', cloud: '#b7bfc9', haze: '#c4ccd5' },
  dullNight: { m1: '#232d3e', m2: '#182030', m3: '#0f1621', hill: '#0c1716', tree: '#05080e', lake: '#0d1420', cloud: '#3c485b', haze: '#1b2433' },
}
type Key = keyof typeof PALETTE.day

// ---------- deterministic procedural shapes (computed once) ----------
function lcg(seed: number) {
  let s = seed
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
}

// ridged noise: sharp peaks, deterministic
function ridge(seed: number, base: number, amp: number, waterline: number) {
  const r = lcg(seed)
  const octaves = [0, 1, 2, 3].map(k => ({ f: 0.004 * 2 ** k, p: r() * 6.28, w: 0.55 ** k }))
  const total = octaves.reduce((a, o) => a + o.w, 0)
  const pts: string[] = []
  for (let x = -20; x <= 1460; x += 10) {
    const n = octaves.reduce((a, o) => a + o.w * (1 - Math.abs(Math.sin(x * o.f + o.p))), 0) / total
    pts.push(`${x} ${(base - amp * n).toFixed(1)}`)
  }
  return `M-20 ${waterline} L${pts.join(' L')} L1460 ${waterline} Z`
}

function pine(x: number, y: number, h: number) {
  const w = h * 0.28
  const p = [[0, -h], [w * .45, -h * .68], [w * .25, -h * .68], [w * .7, -h * .36], [w * .4, -h * .36], [w, 0],
             [-w, 0], [-w * .4, -h * .36], [-w * .7, -h * .36], [-w * .25, -h * .68], [-w * .45, -h * .68]]
  return 'M' + p.map(([a, b]) => `${(x + a).toFixed(1)} ${(y + b).toFixed(1)}`).join('L') + 'Z'
}

const WATERLINE = 470
const FAR = ridge(7, 400, 170, WATERLINE)
const MID = ridge(21, 455, 120, WATERLINE)
const LEFT_BANK = 'M-20 700 L-20 556 C 120 536 260 576 420 636 C 520 674 600 690 700 700 Z'
const RIGHT_BANK = 'M1460 700 L1460 572 C 1300 556 1160 598 1020 650 C 940 680 880 692 820 700 Z'

const PINES = (() => {
  const r = lcg(99)
  const out: string[] = []
  for (let i = 0; i < 14; i++) { const x = 10 + i * 30 + r() * 18; out.push(pine(x, 566 + (x / 420) * 66 + r() * 8, 70 + r() * 80)) }
  for (let i = 0; i < 12; i++) { const x = 1440 - (10 + i * 28 + r() * 18); out.push(pine(x, 582 + ((1440 - x) / 420) * 62 + r() * 8, 66 + r() * 76)) }
  return out.join(' ')
})()

const STARS = (() => {
  const r = lcg(5)
  const a: string[] = [], b: string[] = []
  for (let i = 0; i < 90; i++) (i % 2 ? a : b).push(`${(r() * 100).toFixed(1)}vw ${(r() * 62).toFixed(1)}vh 0 ${r() < 0.2 ? 1 : 0}px #fff`)
  return { a: a.join(','), b: b.join(',') }
})()

// diagonal rain streaks as a tiling SVG (240x240 so a vertical 240px scroll loops seamlessly)
function rainTile(seed: number, count: number, len: number, opacity: number) {
  const r = lcg(seed)
  let lines = ''
  for (let i = 0; i < count; i++) {
    const x = r() * 240, y = r() * 240
    lines += `<line x1='${x.toFixed(0)}' y1='${y.toFixed(0)}' x2='${(x - len * 0.18).toFixed(0)}' y2='${(y + len).toFixed(0)}'/>`
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><g stroke='rgba(205,222,245,${opacity})' stroke-width='1.2' stroke-linecap='round'>${lines}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
const RAIN_FAR = rainTile(3, 16, 26, 0.45)
const RAIN_NEAR = rainTile(11, 11, 44, 0.65)

const CLOUD_MASK = [
  'radial-gradient(ellipse 24% 34% at 25% 66%, #000 40%, transparent 100%)',
  'radial-gradient(ellipse 28% 46% at 40% 46%, #000 40%, transparent 100%)',
  'radial-gradient(ellipse 26% 42% at 62% 50%, #000 40%, transparent 100%)',
  'radial-gradient(ellipse 22% 34% at 77% 66%, #000 40%, transparent 100%)',
  'radial-gradient(ellipse 46% 28% at 50% 72%, #000 40%, transparent 100%)',
].join(',')

const CLOUDS = [
  { top: 7,  w: 560, h: 150, dur: 150, delay: -20,  thr: 0.0 },
  { top: 21, w: 420, h: 120, dur: 190, delay: -120, thr: 0.12 },
  { top: 4,  w: 680, h: 170, dur: 230, delay: -90,  thr: 0.3 },
  { top: 30, w: 520, h: 140, dur: 170, delay: -60,  thr: 0.45 },
  { top: 14, w: 760, h: 190, dur: 260, delay: -200, thr: 0.6 },
  { top: 38, w: 600, h: 150, dur: 210, delay: -150, thr: 0.75 },
  { top: 0,  w: 820, h: 200, dur: 280, delay: -40,  thr: 0.85 },
]

const layer = 'absolute inset-0 bg-fade'

export default function WeatherBackground({ weatherCode, isDay, progress, twilight }: Props) {
  const sky = getSky(weatherCode)

  // 1 = full daylight, 0 = night; sunrise/sunset sit at 0.5 so the cross-over is continuous
  const dayness = isDay ? 1 - 0.5 * twilight : 0.5 * twilight
  const grey = clamp01(sky.cloudiness * 0.65 + sky.rain * 0.35)
  const clear = 1 - sky.cloudiness

  const col = useMemo(() => {
    const out = {} as Record<Key, string>
    ;(Object.keys(PALETTE.day) as Key[]).forEach(k => {
      const base = mix(PALETTE.night[k], PALETTE.day[k], dayness)
      const dull = mix(PALETTE.dullNight[k], PALETTE.dullDay[k], dayness)
      out[k] = mix(base, dull, grey)
    })
    return out
  }, [dayness, grey])

  // celestial body follows the same arc as the Sun cycle card
  const sunT = isDay ? progress : 1
  const moonT = isDay ? 0 : progress
  const bodyPos = (t: number) => ({ left: `${8 + t * 78}%`, top: `${66 - 54 * Math.sin(Math.PI * t)}%` })

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0a1226]">
      {/* sky: night base, with day / overcast variants cross-faded on top */}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom,#050b1c 0%,#0b1633 50%,#1b2a4e 85%,#2c3a5e 100%)' }} />
      <div className={layer} style={{ opacity: (1 - dayness) * grey, background: 'linear-gradient(to bottom,#0a101b 0%,#141c2a 55%,#212a3a 100%)' }} />
      <div className={layer} style={{ opacity: dayness * (1 - grey), background: 'linear-gradient(to bottom,#2f78c4 0%,#6fb0e6 45%,#c9e3f3 80%,#f1e7d2 100%)' }} />
      <div className={layer} style={{ opacity: dayness * grey, background: 'linear-gradient(to bottom,#69737f 0%,#97a1ad 50%,#c3c9d1 100%)' }} />
      <div className={layer} style={{ opacity: twilight * (1 - grey * 0.7) * 0.9, background: 'radial-gradient(ellipse 90% 60% at 50% 100%, rgb(255 140 70 / 0.7), rgb(255 90 110 / 0.28) 45%, transparent 75%)' }} />

      {/* stars */}
      {[STARS.a, STARS.b].map((shadow, i) => (
        <div key={i} className={layer} style={{ opacity: (1 - dayness) * clear * 0.95 }}>
          <div className="bg-star h-px w-px rounded-full" style={{ boxShadow: shadow, animationDelay: `${i * 2.5}s` }} />
        </div>
      ))}

      {/* sun & moon */}
      <div className="absolute h-[150px] w-[150px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fade"
        style={{ ...bodyPos(sunT), opacity: dayness * (1 - sky.cloudiness * 0.85) * (isDay ? 1 : 0), transition: 'opacity 2.2s ease, left 1s linear, top 1s linear',
          background: 'radial-gradient(circle, #fffbe8 0 14%, rgb(255 226 140 / 0.9) 20%, rgb(255 200 100 / 0.35) 42%, transparent 70%)' }} />
      <div className="absolute h-[70px] w-[70px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fade"
        style={{ ...bodyPos(moonT), opacity: (1 - dayness) * (1 - sky.cloudiness * 0.9) * (isDay ? 0 : 1), transition: 'opacity 2.2s ease, left 1s linear, top 1s linear',
          background: 'radial-gradient(circle at 36% 34%, #fffdf2, #e7e3cf 55%, #b9b5a2)', boxShadow: '0 0 40px 12px rgb(210 220 255 / 0.28)' }} />

      {/* clouds */}
      {CLOUDS.map((c, i) => {
        const visible = clamp01((sky.cloudiness - c.thr) * 4)
        return (
          <div key={i} className="absolute left-0 bg-fade" style={{ top: `${c.top}%`, opacity: visible * (0.5 + 0.4 * sky.cloudiness) }}>
            <div className="bg-cloud blur-[7px]" style={{
              width: c.w, height: c.h, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s`,
              backgroundColor: col.cloud, transition: 'background-color 2.2s ease',
              maskImage: CLOUD_MASK, WebkitMaskImage: CLOUD_MASK,
            }} />
          </div>
        )
      })}
      <div className={layer} style={{ opacity: grey * 0.35, background: `linear-gradient(to bottom, ${col.haze}, transparent 70%)` }} />

      {/* rain */}
      {[{ img: RAIN_FAR, dur: 0.9, o: 0.7 }, { img: RAIN_NEAR, dur: 0.55, o: 1 }].map((r, i) => (
        <div key={i} className="bg-rain absolute inset-0 bg-fade"
          style={{ backgroundImage: r.img, backgroundSize: i ? '240px 240px' : '170px 170px', animationDuration: `${r.dur}s`, opacity: sky.rain * r.o }} />
      ))}
      <div className={layer} style={{ opacity: sky.rain * 0.22, background: '#050a14' }} />
      {sky.storm && <div className="bg-flash absolute inset-0 bg-white" />}

      {/* landscape */}
      <svg className="absolute bottom-0 left-0 h-[62vh] w-full" viewBox="0 0 1440 700" preserveAspectRatio="xMidYMax slice">
        <defs>
          <clipPath id="lake-clip"><rect x="0" y={WATERLINE} width="1440" height="230" /></clipPath>
          <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={FAR} className="bg-fade" style={{ fill: col.m1 }} />
        <rect x="0" y="300" width="1440" height={WATERLINE - 300} fill="url(#haze)" opacity={0.28 * (0.4 + 0.6 * dayness)} style={{ mixBlendMode: 'screen' }} />
        <path d={MID} className="bg-fade" style={{ fill: col.m2 }} />
        <rect x="0" y="380" width="1440" height={WATERLINE - 380} fill="url(#haze)" opacity={0.16 * (0.4 + 0.6 * dayness)} style={{ mixBlendMode: 'screen' }} />

        {/* lake with mirrored mountains */}
        <rect x="0" y={WATERLINE} width="1440" height="230" className="bg-fade" style={{ fill: col.lake }} />
        <g clipPath="url(#lake-clip)" opacity="0.4" transform={`translate(0 ${WATERLINE * 2}) scale(1 -1)`}>
          <path d={FAR} className="bg-fade" style={{ fill: col.m1 }} />
          <path d={MID} className="bg-fade" style={{ fill: col.m2 }} />
        </g>
        <rect x="0" y={WATERLINE} width="1440" height="230" fill="url(#sheen)" opacity={0.5 * (0.3 + 0.7 * dayness)} />
        {[500, 530, 565].map((y, i) => (
          <path key={y} className="bg-ripple" d={`M${300 + i * 140} ${y} h${200 - i * 30}`} stroke="#fff" strokeOpacity="0.18" strokeWidth="1.5" strokeLinecap="round" style={{ animationDelay: `${i * -2.5}s` }} />
        ))}

        {/* banks + pines */}
        <path d={LEFT_BANK} className="bg-fade" style={{ fill: col.hill }} />
        <path d={RIGHT_BANK} className="bg-fade" style={{ fill: col.hill }} />
        <path d={PINES} className="bg-fade" style={{ fill: col.tree }} />
        <rect x="0" y="470" width="1440" height="230" fill="#fff" opacity={sky.fog ? 0.38 : 0} className="bg-fade" />
      </svg>

      {/* fog + legibility scrim */}
      <div className={layer} style={{ opacity: sky.fog ? 0.75 : 0, background: `linear-gradient(to top, ${col.haze} 0%, transparent 80%)` }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgb(0 0 0 / 0.20), rgb(0 0 0 / 0.08) 40%, rgb(0 0 0 / 0.38))' }} />
    </div>
  )
}
