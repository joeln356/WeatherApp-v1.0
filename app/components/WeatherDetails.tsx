    import type { LucideIcon } from "lucide-react";

    type Props = {
        descricao: string;
        name: string
        state: string
        style: string
        icone: LucideIcon
        
    }


    export default function WeatherDetails( {descricao, name, state, icone: Icone, style}:Props){
        return(

            <main className='border border-transparent border-b-(--cor-borda) pb-[20px]  mt-[20px] flex justify-between items-center'>
                <div className="flex items-center gap-[15px]">
                    <div className="text-(--cor-amarelo-sol)">
                        <Icone size={17}/>
                    </div>
                    <div>
                        <p className={`${style}`}>{name}</p>
                        <p className="text-white font-bold">{state}</p>
                    </div>
                </div>
                <div className={`${style}`}> {descricao} </div>
            </main>
        )
    }