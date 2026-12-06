import type { SunTimes } from './sun'

// ---------- Types ----------

// Shape of the Open-Meteo response for the variables requested in buildForecastUrl
// (temperatures in °C, wind in m/s, visibility in metres, times in the city's local time).
export type OpenMeteoResponse = {
  timezone: string
  utc_offset_seconds: number
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    dew_point_2m: number
    is_day: number
    weather_code: number
    wind_speed_10m: number
    wind_direction_10m: number
    cloud_cover: number
    precipitation: number
    visibility: number
    uv_index: number | null
  }
  hourly: {
    time: string[]
    temperature_2m: number[]
    weather_code: number[]
    is_day: number[]
    precipitation_probability: (number | null)[]
  }
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: (number | null)[]
    sunrise: string[]
    sunset: string[]
  }
}

export type HourlyForecast = {
  dt_txt: string
  dt: number
  main: { temp: number }
  pop: number | null
  weather: { icon: string; main: string }[]
}

export type DailyForcast = {
  dt_txt: string
  dt: number
  main: { temp: number; temp_min: number }
  weather: { icon: string; main: string }[]
}

export type ParsedWeather = {
  tempC: number
  feelsLikeC: number
  dewC: number
  maxTempC: number
  minTempC: number
  iconCode: string
  weatherCode: number
  desc: string
  WSms: number
  windDir: number
  cloudCover: number
  precipitation: number
  humidity: number
  visibility: number
  uv: number
  rainProbability: number
  timezone: string
  sun: SunTimes
  hourly: HourlyForecast[]
  daily: DailyForcast[]
}

// ---------- Request ----------

// One request for current + hourly + daily. past_days=1 gives yesterday's sunset
// (needed for the moon's position before dawn); today is located by date in parseWeather.
export function buildForecastUrl(latitude: number, longitude: number): string {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,is_day,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation,visibility,uv_index',
    hourly: 'temperature_2m,weather_code,is_day,precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
    wind_speed_unit: 'ms',
    timezone: 'auto',
    past_days: '1',
    forecast_days: '6',
  })
  return `https://api.open-meteo.com/v1/forecast?${params}`
}

// ---------- Validation ----------

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isArr = (v: unknown): v is unknown[] => Array.isArray(v)

type Loose = {
  timezone?: unknown
  utc_offset_seconds?: unknown
  current?: Record<string, unknown>
  hourly?: Record<string, unknown>
  daily?: Record<string, unknown>
}

export function isOpenMeteoResponse(data: unknown): data is OpenMeteoResponse {
  if (typeof data !== 'object' || data === null) return false
  const { timezone, utc_offset_seconds, current: c, hourly: h, daily: d } = data as Loose
  if (!c || !h || !d) return false

  return (
    typeof timezone === 'string' &&
    isNum(utc_offset_seconds) &&
    typeof c.time === 'string' &&
    isNum(c.temperature_2m) &&
    isNum(c.apparent_temperature) &&
    isNum(c.relative_humidity_2m) &&
    isNum(c.dew_point_2m) &&
    isNum(c.weather_code) &&
    isNum(c.wind_speed_10m) &&
    isNum(c.visibility) &&
    isArr(h.time) && isArr(h.temperature_2m) && isArr(h.weather_code) && isArr(h.is_day) &&
    isArr(d.time) && d.time.length > 0 &&
    isArr(d.weather_code) && isArr(d.temperature_2m_max) && isArr(d.temperature_2m_min) &&
    isArr(d.precipitation_probability_max) &&
    isArr(d.sunrise) && d.sunrise.every(s => typeof s === 'string') &&
    isArr(d.sunset) && d.sunset.every(s => typeof s === 'string')
  )
}

// ---------- WMO code helpers ----------

// WMO code -> label (main = short label, desc = description)
const WMO_LABELS: Record<number, { main: string; desc: string }> = {
  0:  { main: 'Clear',        desc: 'clear sky' },
  1:  { main: 'Clear',        desc: 'mainly clear' },
  2:  { main: 'Clouds',       desc: 'partly cloudy' },
  3:  { main: 'Clouds',       desc: 'overcast' },
  45: { main: 'Fog',          desc: 'fog' },
  48: { main: 'Fog',          desc: 'rime fog' },
  51: { main: 'Drizzle',      desc: 'light drizzle' },
  53: { main: 'Drizzle',      desc: 'moderate drizzle' },
  55: { main: 'Drizzle',      desc: 'dense drizzle' },
  56: { main: 'Drizzle',      desc: 'light freezing drizzle' },
  57: { main: 'Drizzle',      desc: 'dense freezing drizzle' },
  61: { main: 'Rain',         desc: 'light rain' },
  63: { main: 'Rain',         desc: 'moderate rain' },
  65: { main: 'Rain',         desc: 'heavy rain' },
  66: { main: 'Rain',         desc: 'light freezing rain' },
  67: { main: 'Rain',         desc: 'heavy freezing rain' },
  71: { main: 'Snow',         desc: 'light snow' },
  73: { main: 'Snow',         desc: 'moderate snow' },
  75: { main: 'Snow',         desc: 'heavy snow' },
  77: { main: 'Snow',         desc: 'snow grains' },
  80: { main: 'Showers',      desc: 'light rain showers' },
  81: { main: 'Showers',      desc: 'moderate rain showers' },
  82: { main: 'Showers',      desc: 'violent rain showers' },
  85: { main: 'Snow',         desc: 'light snow showers' },
  86: { main: 'Snow',         desc: 'heavy snow showers' },
  95: { main: 'Thunderstorm', desc: 'thunderstorm' },
  96: { main: 'Thunderstorm', desc: 'thunderstorm with slight hail' },
  99: { main: 'Thunderstorm', desc: 'thunderstorm with heavy hail' },
}

export function wmoLabel(code: number) {
  return WMO_LABELS[code] ?? { main: 'Clouds', desc: 'unknown' }
}

// WMO code -> key understood by getWeatherIcon ('01d', '10n', ...).
// Fog ('50x') has no dedicated icon and falls back to the plain cloud.
export function wmoToIconCode(code: number, isDay: boolean): string {
  const s = isDay ? 'd' : 'n'

  if (code === 0 || code === 1) return `01${s}`
  if (code === 2) return `02${s}`
  if (code === 3) return `04${s}`
  if (code === 45 || code === 48) return `50${s}`
  if ([51, 56, 61, 66, 80].includes(code)) return `10${s}`
  if ([53, 55, 57, 63, 65, 67, 81, 82].includes(code)) return `09${s}`
  if ([71, 73, 75, 77, 85, 86].includes(code)) return `13${s}`
  if ([95, 96, 99].includes(code)) return `11${s}`

  return `04${s}`
}

// Sky description used by the animated background.
export type Sky = { cloudiness: number; rain: number; storm: boolean; fog: boolean }

export function getSky(code: number): Sky {
  if (code === 0 || code === 1) return { cloudiness: 0.1, rain: 0, storm: false, fog: false }
  if (code === 2) return { cloudiness: 0.5, rain: 0, storm: false, fog: false }
  if (code === 3) return { cloudiness: 1, rain: 0, storm: false, fog: false }
  if (code === 45 || code === 48) return { cloudiness: 1, rain: 0, storm: false, fog: true }
  if ([51, 56].includes(code)) return { cloudiness: 0.9, rain: 0.3, storm: false, fog: false }
  if ([53, 55, 57].includes(code)) return { cloudiness: 1, rain: 0.5, storm: false, fog: false }
  if ([61, 66, 80].includes(code)) return { cloudiness: 1, rain: 0.55, storm: false, fog: false }
  if ([63, 81].includes(code)) return { cloudiness: 1, rain: 0.8, storm: false, fog: false }
  if ([65, 67, 82].includes(code)) return { cloudiness: 1, rain: 1, storm: false, fog: false }
  if ([95, 96, 99].includes(code)) return { cloudiness: 1, rain: 1, storm: true, fog: false }
  // snow & anything unknown: overcast sky, no rain streaks
  return { cloudiness: 1, rain: 0, storm: false, fog: false }
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
export const degToCompass = (deg: number) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]

// ---------- Parsing ----------

// Open-Meteo local times ("2026-12-06T05:42") -> true UTC epoch ms.
const localToUtcMs = (iso: string, offsetSeconds: number) => Date.parse(`${iso}Z`) - offsetSeconds * 1000

export function parseWeather(data: OpenMeteoResponse): ParsedWeather {
  const { current: c, hourly: h, daily: d, utc_offset_seconds: offset } = data

  // Locate "today" and "now" by the city's own date/hour (arrays start yesterday).
  const today = d.time.indexOf(c.time.slice(0, 10))
  if (today === -1 || today + 1 >= d.sunrise.length) throw new Error('Open-Meteo response is missing today\'s data')
  const hourStart = h.time.indexOf(`${c.time.slice(0, 13)}:00`)
  if (hourStart === -1) throw new Error('Open-Meteo response is missing the current hour')

  const sunrise = localToUtcMs(d.sunrise[today], offset)
  const sunset = localToUtcMs(d.sunset[today], offset)
  const sun: SunTimes = {
    prevSunset: today > 0 ? localToUtcMs(d.sunset[today - 1], offset) : sunset - 86_400_000,
    sunrise,
    sunset,
    nextSunrise: localToUtcMs(d.sunrise[today + 1], offset),
    sunriseLabel: d.sunrise[today].split('T')[1],
    sunsetLabel: d.sunset[today].split('T')[1],
  }

  const hourly: HourlyForecast[] = h.time.slice(hourStart, hourStart + 24).map((t, k) => {
    const i = hourStart + k
    return {
      dt_txt: t.replace('T', ' '),
      dt: Math.floor(Date.parse(`${t}Z`) / 1000),
      main: { temp: h.temperature_2m[i] },
      pop: h.precipitation_probability?.[i] ?? null,
      weather: [{
        icon: wmoToIconCode(h.weather_code[i], h.is_day[i] === 1),
        main: wmoLabel(h.weather_code[i]).main,
      }],
    }
  })

  // 5 days after today
  const daily: DailyForcast[] = d.time.slice(today + 1, today + 6).map((date, k) => {
    const i = today + 1 + k
    return {
      dt_txt: `${date} 00:00:00`,
      dt: Math.floor(Date.parse(`${date}T00:00:00Z`) / 1000),
      main: { temp: d.temperature_2m_max[i], temp_min: d.temperature_2m_min[i] },
      weather: [{
        icon: wmoToIconCode(d.weather_code[i], true),
        main: wmoLabel(d.weather_code[i]).main,
      }],
    }
  })

  return {
    tempC: c.temperature_2m,
    feelsLikeC: c.apparent_temperature,
    dewC: c.dew_point_2m,
    maxTempC: d.temperature_2m_max[today],
    minTempC: d.temperature_2m_min[today],
    iconCode: wmoToIconCode(c.weather_code, c.is_day === 1),
    weatherCode: c.weather_code,
    desc: wmoLabel(c.weather_code).desc,
    WSms: c.wind_speed_10m,
    windDir: isNum(c.wind_direction_10m) ? c.wind_direction_10m : 0,
    cloudCover: isNum(c.cloud_cover) ? c.cloud_cover : 0,
    precipitation: isNum(c.precipitation) ? c.precipitation : 0,
    humidity: c.relative_humidity_2m,
    visibility: c.visibility,
    uv: c.uv_index != null ? Math.round(c.uv_index * 10) / 10 : 0,
    rainProbability: d.precipitation_probability_max[today] ?? 0,
    timezone: data.timezone,
    sun,
    hourly,
    daily,
  }
}
