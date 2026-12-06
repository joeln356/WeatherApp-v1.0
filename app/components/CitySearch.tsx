"use client"

import { useEffect, useRef, useState } from "react"
import { LoaderCircle, MapPin } from "./Icones"
import { searchPlaces, type Place } from "../lib/geocoding"

type Props = {
    onSelect: (place: Place) => void
    onFocusInput?: () => void
    showPlaceholder: boolean
    mobileOpen: boolean
}

type Status = 'idle' | 'loading' | 'ready' | 'empty' | 'error'

const DEBOUNCE_MS = 300
const MIN_CHARS = 2

// Autocomplete: typing only fetches suggestions. Nothing else happens until the
// user explicitly picks one (click, or arrow keys + Enter).
export default function CitySearch({ onSelect, onFocusInput, showPlaceholder, mobileOpen }: Props) {
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<Place[]>([])
    const [status, setStatus] = useState<Status>('idle')
    const [open, setOpen] = useState(false)
    const [active, setActive] = useState(-1)
    const [hint, setHint] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)

    const trimmed = query.trim()
    const showList = open && trimmed.length >= MIN_CHARS

    // Debounced lookup; the cleanup cancels the timer and aborts the in-flight request,
    // so a slow response for an old query can never replace newer suggestions.
    useEffect(() => {
        if (trimmed.length < MIN_CHARS) {
            setResults([])
            setStatus('idle')
            return
        }

        const controller = new AbortController()
        setStatus('loading')

        const timer = setTimeout(async () => {
            try {
                const places = await searchPlaces(trimmed, controller.signal)
                if (controller.signal.aborted) return
                setResults(places)
                setActive(-1)
                setStatus(places.length ? 'ready' : 'empty')
            } catch {
                if (controller.signal.aborted) return
                setStatus('error')
            }
        }, DEBOUNCE_MS)

        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [trimmed])

    useEffect(() => {
        function handlePointerDown(event: PointerEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
        }
        document.addEventListener('pointerdown', handlePointerDown)
        return () => document.removeEventListener('pointerdown', handlePointerDown)
    }, [])

    function choose(place: Place) {
        setQuery('')
        setResults([])
        setStatus('idle')
        setOpen(false)
        setHint(false)
        onSelect(place)
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Escape') {
            setOpen(false)
        } else if (e.key === 'ArrowDown' && results.length) {
            e.preventDefault()
            setOpen(true)
            setActive(i => (i + 1) % results.length)
        } else if (e.key === 'ArrowUp' && results.length) {
            e.preventDefault()
            setActive(i => (i <= 0 ? results.length - 1 : i - 1))
        }
    }

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        if (active >= 0 && results[active]) choose(results[active])
        else if (trimmed.length >= MIN_CHARS) setHint(true) // Enter alone never picks a city
    }

    return (
        <div ref={rootRef} className="flex-1 min-w-0">
            <form onSubmit={handleSubmit} role="combobox" aria-expanded={showList} aria-haspopup="listbox" aria-owns="city-suggestions">
                <input
                    type="text"
                    id="Search"
                    name="City"
                    autoComplete="off"
                    value={query}
                    onChange={e => { setQuery(e.target.value); setOpen(true); setHint(false) }}
                    onFocus={() => setOpen(true)}
                    onClick={onFocusInput}
                    onKeyDown={handleKeyDown}
                    aria-autocomplete="list"
                    aria-activedescendant={active >= 0 ? `city-option-${active}` : undefined}
                    placeholder={showPlaceholder ? "Search a city" : ""}
                    className={mobileOpen
                        ? "block flex-1 min-w-0 w-full text-white outline-none h-[20px] text-sm"
                        : "hidden md:block flex-1 min-w-0 w-full outline-none text-white h-[20px] text-sm"}
                />
            </form>

            {showList && (
                <div
                    id="city-suggestions"
                    role="listbox"
                    className="absolute left-0 right-0 md:left-auto md:right-0 md:w-[360px] top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl border border-neutral-200 bg-white text-neutral-900 shadow-2xl"
                >
                    {status === 'loading' && (
                        <div className="flex items-center gap-[10px] px-[16px] py-[14px] text-sm text-neutral-500">
                            <LoaderCircle size={16} className="animate-spin" /> Searching cities…
                        </div>
                    )}
                    {status === 'empty' && (
                        <div className="px-[16px] py-[14px] text-sm text-neutral-500">No cities found for “{trimmed}”.</div>
                    )}
                    {status === 'error' && (
                        <div className="px-[16px] py-[14px] text-sm text-red-600">Couldn’t load suggestions. Check your connection and keep typing to retry.</div>
                    )}
                    {status === 'ready' && results.map((place, i) => (
                        <button
                            type="button"
                            key={place.id}
                            id={`city-option-${i}`}
                            role="option"
                            aria-selected={i === active}
                            onMouseDown={e => e.preventDefault()}
                            onMouseEnter={() => setActive(i)}
                            onClick={() => choose(place)}
                            className={`flex w-full items-center gap-[12px] px-[16px] py-[11px] text-left cursor-pointer ${i === active ? 'bg-neutral-100' : 'bg-white'}`}
                        >
                            <MapPin size={16} className="shrink-0 text-neutral-400" />
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold">{place.name}</span>
                                <span className="block truncate text-xs text-neutral-500">
                                    {[place.region, place.country].filter(Boolean).join(', ')}
                                </span>
                            </span>
                        </button>
                    ))}
                    {hint && status === 'ready' && (
                        <div className="border-t border-neutral-100 px-[16px] py-[8px] text-xs text-neutral-500">Pick a city from the list to see its weather.</div>
                    )}
                </div>
            )}
        </div>
    )
}
