import type { LucideIcon } from "lucide-react";

type Props = {
    style: string
    day: string
    temp: number
    icone: LucideIcon
    date: string
    main: string
    
}



export default function CardDays(
    {
        style
        ,day
        ,temp
        ,icone: Icone
        ,date
        ,main
    } :Props){

    return(
        <section  className="border border-transparent border-b-(--cor-borda) pb-[5px]  mt-[10px] flex justify-between items-center">
            <div>
                <div className="text-white font-bold">{day}</div>
                <div className={`${style} mb-[10px]`}>{date}</div>
            </div>
            <div className="flex items-center gap-[10px]">
                <div className={`${style} mb-[10px]`}>
                    <Icone/>
                </div>
                {/* <div className={`${style} mb-[10px]`}>{temp}°</div> */}
            </div>
            <div className={`${style}`}>
                {main ==='Clouds'? "Cloudy":
                main === 'Thunderstorm' ? 'Storm':
                main}
            </div>
        </section>
    )
}