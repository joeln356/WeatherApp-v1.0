import { useEffect, useState } from 'react'
import type { GeoLocation } from '../lib/geocoding'

const STORAGE_KEY = 'weatherapp:savedCities'
export const MAX_SAVED_CITIES = 3

export const sameCity = (a: GeoLocation, b: GeoLocation) =>
  (a.name.toLowerCase() === b.name.toLowerCase() && a.country === b.country) ||
  (Math.abs(a.latitude - b.latitude) < 0.1 && Math.abs(a.longitude - b.longitude) < 0.1)

function isGeoLocation(v: unknown): v is GeoLocation {
  if (typeof v !== 'object' || v === null) return false
  const c = v as Record<string, unknown>
  return (
    typeof c.name === 'string' &&
    typeof c.country === 'string' &&
    typeof c.latitude === 'number' &&
    typeof c.longitude === 'number'
  )
}

// Only identity data is stored (name, country, coordinates) - never weather responses.
export function useSavedCities() {
  const [cities, setCities] = useState<GeoLocation[]>([])

  // Read after mount so server and client markup match on first render.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) setCities(parsed.filter(isGeoLocation).slice(0, MAX_SAVED_CITIES))
    } catch {
      // corrupted or unavailable storage: start empty
    }
  }, [])

  function persist(next: GeoLocation[]) {
    setCities(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // storage full/blocked: keep in memory only
    }
  }

  const isSaved = (city: GeoLocation) => cities.some(c => sameCity(c, city))

  function add(city: GeoLocation): 'added' | 'duplicate' | 'limit' {
    if (isSaved(city)) return 'duplicate'
    if (cities.length >= MAX_SAVED_CITIES) return 'limit'
    persist([...cities, { name: city.name, country: city.country, latitude: city.latitude, longitude: city.longitude }])
    return 'added'
  }

  function remove(city: GeoLocation) {
    persist(cities.filter(c => !sameCity(c, city)))
  }

  return { cities, isSaved, add, remove }
}
