"use client"

import { useEffect, useState } from 'react'
import { getWeatherIcon } from './AnimatedWeatherIcon'

type Props = {
    status: 'loading' | 'error' | 'done'
    onRetry: () => void
}

const LoaderIcon = getWeatherIcon('10d')
const FADE_MS = 700

// Full-screen loader for the first load / refresh only. When `status` becomes 'done'
// it fades out and unmounts; on 'error' it offers a retry instead of spinning forever.
export default function LoadingScreen({ status, onRetry }: Props) {
    const [gone, setGone] = useState(false)

    useEffect(() => {
        if (status !== 'done') return
        const timer = setTimeout(() => setGone(true), FADE_MS)
        return () => clearTimeout(timer)
    }, [status])

    if (gone) return null

    return (
        <div
            role="status"
            aria-live="polite"
            className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-[28px] bg-[#0a1226] text-white transition-all ease-out ${
                status === 'done' ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
            }`}
            style={{ transitionDuration: `${FADE_MS}ms`, background: 'radial-gradient(ellipse at 50% 35%, #1d3a66 0%, #0a1226 70%)' }}
        >
            <div className="relative flex h-[170px] w-[170px] items-center justify-center">
                {status === 'loading' && (
                    <>
                        <span className="loader-ring absolute inset-0 rounded-full border border-(--cor-amarelo-sol)" />
                        <span className="loader-ring absolute inset-0 rounded-full border border-(--cor-amarelo-sol)" style={{ animationDelay: '1.2s' }} />
                    </>
                )}
                <LoaderIcon size={96} strokeWidth={1.2} className="text-(--cor-amarelo-sol)" />
            </div>

            {status === 'error' ? (
                <div className="flex flex-col items-center gap-[14px] px-[30px] text-center">
                    <p className="font-bold text-[1.25rem] font-(family-name:--font-space-grotesk)">We couldn’t load your weather</p>
                    <p className="text-[0.9rem] text-(--cor-borda)">Check your connection and try again.</p>
                    <button onClick={onRetry} className="cursor-pointer rounded-full bg-(--cor-amarelo-sol) px-[22px] py-[9px] text-sm font-semibold text-[#171717]">
                        Try again
                    </button>
                </div>
            ) : (
                <div className="text-center">
                    <p className="font-bold text-[1.25rem] font-(family-name:--font-space-grotesk)">Reading the sky…</p>
                    <p className="mt-[6px] text-[0.8rem] tracking-widest text-(--cor-borda)">LOCATING YOU · FETCHING THE FORECAST</p>
                </div>
            )}
        </div>
    )
}
