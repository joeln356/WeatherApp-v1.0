import type { LucideIcon } from "lucide-react";

type Props = {
    style: string
    iconeStyle: string
    hora: string
    temp: number
    icone: LucideIcon
    
}

export default function HourlyForcast({ style, temp, hora, iconeStyle, icone: Icone }: Props) {
    return (
        <main className="flex-1 basis-[70px] min-w-[65px] flex flex-col items-center space-y-[10px] p-[5px]">
            <div className={style}>{hora}</div>
            <div className={iconeStyle}>
                    <Icone size={20}/>
            </div>
            <div className="text-white font-bold">{Math.round(temp)}°</div>
           
        </main>
    )
}