"use client"

import { useEffect, useState } from 'react'
import Title from './Title'
import { Heart, X } from './Icones'
import { getWeatherIcon } from './AnimatedWeatherIcon'
import { fetchJson } from '../lib/http'
import { wmoToIconCode } from '../lib/weather'
import { MAX_SAVED_CITIES, sameCity } from '../hooks/useSavedCities'
import type { GeoLocation } from '../lib/geocoding'

type Props = {
    cities: GeoLocation[]
    active: GeoLocation
    onSelect: (city: GeoLocation) => void
    onRemove: (city: GeoLocation) => void
    convertTemp: (celsius: number) => number
    style: string
}

type Quick = { tempC: number; icon: string }
type CurrentResponse = { current?: { temperature_2m?: unknown; weather_code?: unknown; is_day?: unknown } }

const REFRESH_MS = 10 * 60_000
const keyOf = (c: GeoLocation) => `${c.latitude.toFixed(3)},${c.longitude.toFixed(3)}`

export default function SavedCities({ cities, active, onSelect, onRemove, convertTemp, style }: Props) {
    const [quick, setQuick] = useState<Record<string, Quick>>({})
    const [failed, setFailed] = useState(false)

    // Lightweight "current temperature" lookup for every saved city in ONE request
    // (Open-Meteo accepts comma separated coordinates). Selecting a city still runs the full fetch.
    const signature = cities.map(keyOf).join('|')
    useEffect(() => {
        if (!cities.length) { setQuick({}); return }

        let controller = new AbortController()

        async function load() {
            controller.abort()
            controller = new AbortController()
            const { signal } = controller
            try {
                const url = `https://api.open-meteo.com/v1/forecast?latitude=${cities.map(c => c.latitude).join(',')}&longitude=${cities.map(c => c.longitude).join(',')}&current=temperature_2m,weather_code,is_day&timezone=auto`
                const data = await fetchJson<CurrentResponse | CurrentResponse[]>(url, signal)
                const list = Array.isArray(data) ? data : [data]
                const next: Record<string, Quick> = {}
                cities.forEach((c, i) => {
                    const cur = list[i]?.current
                    if (typeof cur?.temperature_2m === 'number' && typeof cur.weather_code === 'number') {
                        next[keyOf(c)] = { tempC: cur.temperature_2m, icon: wmoToIconCode(cur.weather_code, cur.is_day === 1) }
                    }
                })
                if (signal.aborted) return
                setQuick(next)
                setFailed(false)
            } catch (error) {
                if (signal.aborted) return
                console.error('Failed to load saved cities temperatures:', error)
                setFailed(true)
            }
        }

        load()
        const id = setInterval(load, REFRESH_MS)
        return () => { clearInterval(id); controller.abort() }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signature])

    return (
        <section className="glass rounded-3xl p-[25px] mt-[30px]">
            <Title subTitle="Favorites" title="Saved cities" icone={Heart} />
            <div className="flex items-center justify-between -mt-[5px] mb-[18px]">
                <p className={`${style} !normal-case !tracking-normal`}>
                    {cities.length === 0
                        ? 'Tap the heart next to a city name to keep it here.'
                        : cities.length >= MAX_SAVED_CITIES
                            ? 'Limit reached — remove one to save another city.'
                            : 'Tap a city to see its weather.'}
                </p>
                <span className={style}>{cities.length}/{MAX_SAVED_CITIES}</span>
            </div>

            {cities.length > 0 && (
                <ul className="grid gap-[15px] sm:grid-cols-3">
                    {cities.map(city => {
                        const q = quick[keyOf(city)]
                        const Icon = getWeatherIcon(q?.icon ?? '04d')
                        const isActive = sameCity(city, active)
                        return (
                            <li key={keyOf(city)} className={`relative rounded-2xl border bg-white/5 transition-colors ${isActive ? 'border-(--cor-amarelo-sol)' : 'border-white/15 hover:border-white/40'}`}>
                                <button onClick={() => onSelect(city)} aria-pressed={isActive} className="flex w-full cursor-pointer items-center justify-between gap-[10px] p-[15px] pr-[40px] text-left">
                                    <span className="min-w-0">
                                        <span className="block truncate font-bold text-white">{city.name}</span>
                                        <span className={`block truncate ${style}`}>{city.country}</span>
                                    </span>
                                    <span className="flex shrink-0 items-center gap-[8px] text-(--cor-amarelo-sol)">
                                        {q ? <Icon size={26} strokeWidth={1.5} /> : null}
                                        {q ? (
                                            <span className="text-[1.4rem] font-bold text-white font-(family-name:--font-space-grotesk)">{Math.round(convertTemp(q.tempC))}°</span>
                                        ) : failed ? (
                                            <span className="text-white/60">—</span>
                                        ) : (
                                            <span className="h-[22px] w-[44px] animate-pulse rounded bg-white/15" />
                                        )}
                                    </span>
                                </button>
                                <button onClick={() => onRemove(city)} aria-label={`Remove ${city.name} from saved cities`} className="absolute right-[8px] top-[8px] cursor-pointer rounded-full p-[4px] text-white/60 hover:bg-white/10 hover:text-white">
                                    <X size={14} />
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
