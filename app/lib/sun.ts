// Sun/moon position from real sunrise/sunset timestamps (UTC epoch ms).
// Working in UTC means the viewer's timezone never matters: the city's own
// local time is already encoded in the timestamps Open-Meteo returned.

export type SunTimes = {
  prevSunset: number
  sunrise: number
  sunset: number
  nextSunrise: number
  sunriseLabel: string // local "HH:MM" at the city
  sunsetLabel: string
}

export type Celestial = {
  isDay: boolean
  progress: number // 0..1 along the sun's (day) or moon's (night) arc
  twilight: number // 1 at sunrise/sunset, fading to 0 within 45 min
}

const DAY_MS = 86_400_000
const TWILIGHT_MS = 45 * 60_000
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export function getCelestial(now: number, sun: SunTimes): Celestial {
  // If the page stays open past the fetched data, roll the timestamps by whole days.
  let shift = 0
  if (now >= sun.nextSunrise) shift = Math.floor((now - sun.sunrise) / DAY_MS) * DAY_MS
  else if (now < sun.prevSunset) shift = -Math.ceil((sun.prevSunset - now) / DAY_MS) * DAY_MS

  const sunrise = sun.sunrise + shift
  const sunset = sun.sunset + shift
  const prevSunset = sun.prevSunset + shift
  const nextSunrise = sun.nextSunrise + shift

  if (now >= sunrise && now < sunset) {
    return {
      isDay: true,
      progress: clamp01((now - sunrise) / (sunset - sunrise)),
      twilight: clamp01(1 - Math.min(now - sunrise, sunset - now) / TWILIGHT_MS),
    }
  }

  const start = now >= sunset ? sunset : prevSunset
  const end = now >= sunset ? nextSunrise : sunrise
  return {
    isDay: false,
    progress: clamp01((now - start) / (end - start)),
    twilight: clamp01(1 - Math.min(now - start, end - now) / TWILIGHT_MS),
  }
}
