import Title from './Title';
import {Sunrise, Sun, Moon } from './Icones';
import { getCelestial, type SunTimes } from '../lib/sun';

type Props = {
    sun: SunTimes
    now: number // epoch ms
}

// Same quadratic arc as before, expressed in a 300x100 box so it scales with the container.
const ARC = { y0: 80, y1: -20 }
const arcY = (t: number) => (1 - t) ** 2 * ARC.y0 + 2 * (1 - t) * t * ARC.y1 + t ** 2 * ARC.y0

function formatHour(time: string){
    const [hours, minutes] = time.split(":").map(Number)
    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM":"AM"}`;
}

export default function Suncicle({ sun, now }: Props){

    // Position comes from the real sunrise/sunset timestamps (UTC), so it follows the
    // selected city's day, not the viewer's device clock.
    const { isDay, progress } = getCelestial(now, sun)

    // The sun stays at the end of its arc after sunset, the moon waits at the start before moonrise:
    // they swap at the horizon (moonrise on the sunrise side, like in the real sky).
    const sunT = isDay ? progress : 1
    const moonT = isDay ? 0 : progress

    const bodyStyle = (t: number, visible: boolean) => ({
        left: `calc(15px + (100% - 30px) * ${t})`,
        top: `${arcY(t)}%`,
        transform: 'translate(-50%, -50%)',
        opacity: visible ? 1 : 0,
        // position glides while visible, but jumps while hidden so nothing sweeps across the sky
        transition: visible ? 'left 1s linear, top 1s linear, opacity 1.5s ease' : 'opacity 1.5s ease',
    })

    return(
        <main className="glass rounded-3xl p-[25px] ">
            <Title subTitle='Daylight' title='Sun cycle' icone={Sunrise}/>
            <main className="flex justify-between items-center ">
                <div className='flex flex-col'>
                    <span className='text-[0.75rem] lg:text-[0.8rem] tracking-widest text-(--cor-borda) mb-[10px]'>Sunrise</span>
                    <span className='text-white font-bold'><p>{formatHour(sun.sunriseLabel)}</p></span>
                </div>
                <div className=' relative h-28  w-[45%] md:w-[60%] overflow-hidden'>

                    <svg className="absolute inset-y-0 left-[15px] right-[15px] h-full w-[calc(100%-30px)]" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
                        <line x1="0" y1={ARC.y0} x2="300" y2={ARC.y0} stroke="var(--cor-borda)" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
                        <path
                            d={`M 0 ${ARC.y0} Q 150 ${ARC.y1} 300 ${ARC.y0}`}
                            fill="none"
                            stroke="var(--cor-amarelo-sol)"
                            strokeOpacity={isDay ? 1 : 0.35}
                            strokeWidth="2"
                            vectorEffect="non-scaling-stroke"
                            style={{ transition: 'stroke-opacity 1.5s ease' }}
                        />
                    </svg>

                    <Sun className="absolute text-(--cor-amarelo-sol)" size={30} style={bodyStyle(sunT, isDay)} aria-label="Sun position" />
                    <Moon className="absolute text-white fill-white/80" size={26} style={bodyStyle(moonT, !isDay)} aria-label="Moon position" />
                </div>
                <div className='text-right'>
                    <span className='text-[0.75rem] lg:text-[0.8rem] tracking-widest text-(--cor-borda) mb-[10px]'>Sunset</span>
                    <span className='text-white font-bold'><p>{formatHour(sun.sunsetLabel)}</p></span>
                </div>
            </main>
        </main>
    )
}
