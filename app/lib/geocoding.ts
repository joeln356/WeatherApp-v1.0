import { fetchJson } from './http'

export type GeoLocation = {
  name: string
  country: string
  latitude: number
  longitude: number
}

export type Place = GeoLocation & {
  id: number
  region?: string
}

type GeocodingResponse = {
  results?: {
    id: number
    name: string
    latitude: number
    longitude: number
    country?: string
    country_code?: string
    admin1?: string
  }[]
}

// Open-Meteo geocoding (no API key). Returns [] when nothing matches.
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`
  const data = await fetchJson<GeocodingResponse>(url, signal)
  const results = Array.isArray(data.results) ? data.results : []

  return results
    .filter(r => typeof r.name === 'string' && Number.isFinite(r.latitude) && Number.isFinite(r.longitude))
    .map(r => ({
      id: r.id,
      name: r.name,
      region: r.admin1 && r.admin1 !== r.name ? r.admin1 : undefined,
      country: r.country ?? r.country_code ?? '',
      latitude: r.latitude,
      longitude: r.longitude,
    }))
}
