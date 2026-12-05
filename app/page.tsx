"use client"

import {useState, useEffect} from 'react';

import Header from "./components/Header";
import Suncicle from "./components/Suncicle";
import Title from "./components/Title";
import CardDays from './components/CardDays';
import HourlyForcast from './components/HourlyForcarst';
import WeatherDetails from './components/WeatherDetails';

import{Navigation,
      Sun,
      CloudSun,
      CloudMoon,
      Moon,
      Cloud,
      Cloudy,
      CloudRainWind,
      CloudLightning,
      CloudSunRain, 
      CloudMoonRain,
      Snowflake,
      Wind,
      Compass,
      Clock,
      Droplets,
      Eye,
      Thermometer
    } from "./components/Icones"

// ---------- Open-Meteo: types, WMO helpers ----------

// Shape of the Open-Meteo response for the variables requested below
// (temperatures in °C, wind in m/s, visibility in metres)
type OpenMeteoResponse = {
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    dew_point_2m: number
    is_day: number
    weather_code: number
    wind_speed_10m: number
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
  }
}

function isOpenMeteoResponse(data: any): data is OpenMeteoResponse {
  const c = data?.current
  const h = data?.hourly
  const d = data?.daily
  return (
    !!c &&
    typeof c.temperature_2m === 'number' &&
    typeof c.apparent_temperature === 'number' &&
    typeof c.relative_humidity_2m === 'number' &&
    typeof c.dew_point_2m === 'number' &&
    typeof c.weather_code === 'number' &&
    typeof c.wind_speed_10m === 'number' &&
    typeof c.visibility === 'number' &&
    Array.isArray(h?.time) &&
    Array.isArray(h?.temperature_2m) &&
    Array.isArray(h?.weather_code) &&
    Array.isArray(h?.is_day) &&
    Array.isArray(d?.time) && d.time.length > 0 &&
    Array.isArray(d?.weather_code) &&
    Array.isArray(d?.temperature_2m_max) &&
    Array.isArray(d?.temperature_2m_min) &&
    Array.isArray(d?.precipitation_probability_max)
  )
}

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

function wmoLabel(code: number) {
  return WMO_LABELS[code] ?? { main: 'Clouds', desc: 'unknown' }
}

// WMO code -> key of the `weathericones` object (same keys as before: '01d', '10n', ...)
// Fog ('50x') is not in `weathericones`, so getWeatherIcon falls back to <Cloud />.
function wmoToIconCode(code: number, isDay: boolean): string {
  const s = isDay ? 'd' : 'n'

  if (code === 0 || code === 1) return `01${s}`           // clear
  if (code === 2) return `02${s}`                         // partly cloudy
  if (code === 3) return `04${s}`                         // overcast
  if (code === 45 || code === 48) return `50${s}`         // fog
  if ([51, 56, 61, 66, 80].includes(code)) return `10${s}` // light rain / drizzle
  if ([53, 55, 57, 63, 65, 67, 81, 82].includes(code)) return `09${s}` // moderate/heavy rain, showers
  if ([71, 73, 75, 77, 85, 86].includes(code)) return `13${s}`         // snow
  if ([95, 96, 99].includes(code)) return `11${s}`        // thunderstorm

  return `04${s}`
}

const toF = (c: number) => (c * 9) / 5 + 32
const msToMph = (ms: number) => ms * 2.236936

export default function Home() {

  const weathericones = {
    '01d': Sun,
    '01n': Moon,

    '02d': CloudSun,
    '02n': CloudMoon,

    '03d': CloudSun,
    '03n': CloudMoon,

    '04d': Cloudy,
    '04n': Cloudy,

    '09d': CloudRainWind,
    '09n': CloudRainWind,

    '10d': CloudSunRain,
    '10n': CloudMoonRain,
    
    '11d': CloudLightning,
    '11n': CloudLightning,

    '13d': Snowflake,
    '13n': Snowflake,
  }
  const week = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat"
  ];

  const agora = new Date();

  const [isCelcius, setCelcius] = useState(true)
  const [city, setCity] = useState('None')
  const [country, setCountry] = useState('None')
  const [lat, setLat] = useState<number>(-23.5505)
  const [lon, setLon] = useState<number>(-46.6333)
  const [iconCode, setIconCode] = useState('01d')
  // Unit-dependent values are stored as received (°C, m/s) and converted at render,
  // so toggling °C/°F never needs a new request nor leaves mixed units on screen.
  const [tempC, setTempC] = useState<number>(0)
  const [maxTempC, setMaxTempC] = useState<number>(0)
  const [minTempC, setMinTempC] = useState<number>(0)
  const [feelsLikeC, setFeelsLikeC] = useState<number>(0)
  const [dewC, setDewC] = useState<number>(0)
  const [WSms, setWSms] = useState<number>(0)
  const [desc, setDesc] = useState('None')
  const [humidity, setHumidity] = useState(0)
  const [uv, setUV] = useState<number>(0)
  const [visibility, setVisibility] = useState<number>(0)
  const [locationLoaded, setLocationLoaded] = useState(false);
  const [hourlyForcast, setHourlyForcast] = useState<HourlyForecast[]>([])
  const [dailyForcast, setDailyForcast] = useState<DailyForcast[]>([])
  const [rainProbability, setRainProbability] = useState(0)

  type HourlyForecast = {
    dt_txt: string
    dt : number
    main : { temp : number }
    pop: number | null
    weather : { 
      icon: string
      ,main: string
    }[]
  }
  type DailyForcast = {
    dt_txt: string
    dt : number
    main : { temp : number, temp_min : number }
    weather : { 
      icon: string
      ,main: string
    }[]
  }

  function getWeatherIcon(code: string) {
    return code in weathericones
        ? weathericones[code as keyof typeof weathericones]
        : Cloud
  }
  const WeatherIcon = getWeatherIcon(iconCode)

  // CurrentLocation data
  useEffect(()=>{
    fetch('https://free.freeipapi.com/api/v1/json')
    .then( responnse => responnse.json())
    .then( data => {

      setLon(data.longitude)
      setLat(data.latitude)
      setCity(data.regionName)
      setCountry(data.countryName)
      
      setLocationLoaded(true);
    })
  },[])

  const speedUnit = isCelcius? "m/s" : "mph"

  // Unit conversion (display only)
  const convertTemp = (c: number) => isCelcius ? c : toF(c)
  const temp = convertTemp(tempC)
  const maxTemp = Math.round(convertTemp(maxTempC))
  const minTemp = Math.round(convertTemp(minTempC))
  const feelsLike = Math.round(convertTemp(feelsLikeC))
  const dew = Math.round(convertTemp(dewC))
  const WS = Math.round((isCelcius ? WSms : msToMph(WSms)) * 10) / 10

  // Open-Meteo: one request for current + hourly + daily
  useEffect(() => {
    if (!locationLoaded) return;

    const controller = new AbortController()

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,is_day,weather_code,wind_speed_10m,visibility,uv_index',
      hourly: 'temperature_2m,weather_code,is_day,precipitation_probability',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      wind_speed_unit: 'ms',
      timezone: 'auto',
      forecast_days: '6',   // today + 5 days
      forecast_hours: '24', // next 24 hours, starting at the current hour
    })

    async function loadWeather() {
      try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal })
        if (!response.ok) throw new Error(`Open-Meteo HTTP ${response.status}`)

        const data: unknown = await response.json()
        if (!isOpenMeteoResponse(data)) throw new Error('Unexpected Open-Meteo response')

        const { current: c, hourly: h, daily: d } = data
        const label = wmoLabel(c.weather_code)

        // current conditions
        setTempC(c.temperature_2m)
        setFeelsLikeC(c.apparent_temperature)
        setDewC(c.dew_point_2m)
        setMaxTempC(d.temperature_2m_max[0])
        setMinTempC(d.temperature_2m_min[0])
        setIconCode(wmoToIconCode(c.weather_code, c.is_day === 1))
        setDesc(label.desc)
        setWSms(c.wind_speed_10m)
        setHumidity(c.relative_humidity_2m)
        setVisibility(c.visibility)
        setUV(c.uv_index != null ? Math.round(c.uv_index * 10) / 10 : 0)
        setRainProbability(d.precipitation_probability_max[0] ?? 0)

        // hourly: next 24 hours (same shape the components already consume)
        setHourlyForcast(
          h.time.slice(0, 24).map((t, i) => ({
            dt_txt: t.replace('T', ' '),
            dt: Math.floor(new Date(t).getTime() / 1000),
            main: { temp: h.temperature_2m[i] },
            pop: h.precipitation_probability?.[i] ?? null,
            weather: [{
              icon: wmoToIconCode(h.weather_code[i], h.is_day[i] === 1),
              main: wmoLabel(h.weather_code[i]).main,
            }],
          }))
        )

        // daily: tomorrow + 4 more days (index 0 is today)
        setDailyForcast(
          d.time.slice(1, 6).map((date, i) => ({
            dt_txt: `${date} 00:00:00`,
            dt: Math.floor(new Date(`${date}T00:00:00`).getTime() / 1000),
            main: { temp: d.temperature_2m_max[i + 1], temp_min: d.temperature_2m_min[i + 1] },
            weather: [{
              icon: wmoToIconCode(d.weather_code[i + 1], true),
              main: wmoLabel(d.weather_code[i + 1]).main,
            }],
          }))
        )
      } catch (error) {
        if (controller.signal.aborted) return // unmounted or coordinates changed
        console.error('Failed to load weather data:', error)
      }
    }

    loadWeather()

    return () => controller.abort()
  }, [locationLoaded, lat, lon]);

  function formatHour(time: string) {
    const [, hour] = time.split(" ")
    const [hours,_] = hour.split(":").map(Number)

    return `${hours % 12 || 12} ${hours >= 12 ? "PM" : "AM"}`
  }


 function formatDate(date: string) {
  const dateObj = new Date(date.replace(" ", "T"));

  return dateObj.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

  function getUVLevel(uv:number) : string{
    if(uv < 3) return "Low"
    if(uv < 6) return "Moderate"
    if(uv < 8) return "High"
    if(uv < 11) return "Very High"

    return "Extreme"
  }
  function getHumtyLevel(humidity:number) : string{
    if(humidity < 30) return "Very Dry"
    if(humidity < 40) return "Dry"
    if(humidity < 61) return "Comfortable"
    if(humidity < 71) return "Slightly Humid"
    if(humidity < 81) return "Humid"

    return "Very Humid"
  }
  function getDewPointLevel(dew: number): string {
    if (isCelcius? dew < 10 : dew < 50) return "Dry"
    if (isCelcius? dew < 13 : dew < 56) return "Comfortable"
    if (isCelcius? dew < 16 : dew < 62) return "Slightly Humid"
    if (isCelcius? dew < 19 : dew < 67) return "Humid"
    if (isCelcius? dew < 22 : dew < 72) return "Very Humid"
    if (isCelcius? dew < 24 : dew < 75) return "Oppressive"

    return "Extremely Oppressive"
  }

  function getVisibilityLevel(visibility: number): string {
    const km = visibility / 1000;

    if (km < 1) return "Very Poor";
    if (km < 4) return "Poor";
    if (km < 10) return "Moderate";
    if (km <= 20) return "Good";

    return "Excellent";
  }
  function getRainChanceLevel(probability:number): string{
    
    if (probability === 0) return "No rain expected";
    if (probability <= 20) return "Very unlikely";
    if (probability <= 40) return "Unlikely";
    if (probability <= 60) return "Possible rain";
    if (probability <= 80) return "Likely to rain";
    if (probability < 100) return "Very likely";
    
    return "Rain expected";
  }
  
  const weatherDetails = [
    {
        descricao: 'SW',
        icone: Wind,
        name: 'Wind',
        state: `${WS} ${speedUnit}`
    },
    {
        descricao: getHumtyLevel(humidity),
        icone: Droplets,
        name: 'Humidity',
        state: `${humidity}%`
    },
    {
        descricao: getVisibilityLevel(visibility),
        icone: Eye,
        name: 'Visibility',
        state: `${
          isCelcius?
          visibility / 1000 + 'km':
          Math.round((visibility / 1000) * 0.621371) + 'mi'}`
    },
    // isCelcius? "m/s" : "mph"
    {
        descricao: getUVLevel(uv),
        icone: Sun,
        name: 'UV index',
        state: `${uv}`
    },
    {
        descricao: getDewPointLevel(dew),
        icone: Thermometer,
        name: 'Dew point',
        state: `${dew}°`
    },
    {
      descricao: getRainChanceLevel(rainProbability),
      icone: CloudRainWind,
      name: 'Rain Chance',
      state: `${rainProbability}%`
    }
];

const style = 'text-[0.75rem] lg:text-[0.8rem] tracking-widest text-(--cor-borda) capitalize' //Small gray later

  return (
      <>
        <Header onCelcius = {()=> setCelcius(true)}
                onFahrenheit = {()=> setCelcius(false)}
                isCelcius = {isCelcius}
        />
        <main className="  px-[30px] md:px-[40px] lg:px-[65px] ">
          <div className=" mt-[80px]">
            <section className="min-h-[calc(100vh-83px)]  space-y-[25px] flex flex-col justify-center">
              <header>
                <h1 className="flex items-center gap-[5px]">
                  <Navigation size={14} className="text-(--cor-amarelo-sol)"/>
                  <address className="text-[0.8125rem] lg:text-[1rem] text-(--cor-borda)">
                    {city}, {country}
                  </address>
                </h1>
              </header>
              <main className="flex flex-col lg:flex-row lg:items-end lg:gap-[50px] space-y-[20px] lg:space-y-0">
                <section className="flex items-center gap-[15px]  ">
                  <WeatherIcon
                    size={100}
                    strokeWidth={1}
                    className="text-(--cor-amarelo-sol)"
                  />
                  <p className="m-0 text-white font-(family-name:--font-space-grotesk) tracking-[-0.11em] leading-[0.8]  text-8xl lg:text-[11rem] font-bold">
                    {Math.round(temp)}°
                  </p>
                </section>
                <section className="text-white space-y-[10px] lg:space-y-[0px]">
                  <div className="font-bold text-[1.5rem] lg:text-[2rem] font-(family-name:--font-space-grotesk) capitalize">{desc}</div>
                  <div className="flex items-center gap-[15px]  text-[0.8125rem] lg:text-[1rem] text-(--cor-borda)">
                    <span>Feels like {feelsLike}°</span>
                    <span className="block bg-white w-[2px] h-[2px] rounded-full" />
                    <span>High {maxTemp}°</span>
                    <span className="block bg-white w-[2px] h-[2px] rounded-full" />
                    <span>Low {minTemp}°</span>
                  </div>
                </section>
            
              </main>
              <footer>
                <div className="w-full bg-(--cor-borda) h-[0.5px] rounded-full mt-[20px]"></div>
                <div className="flex justify-between mt-[35px]">
                  <section className="text-[0.8125rem] lg:text-[1rem] text-(--cor-borda) flex flex-wrap space-x-[30px]">
                    <span >
                    {WS} {speedUnit} SW
                    </span>
                    <span>
                      {humidity}% humidity
                    </span>
                    <span>Updated {
                        agora.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                      }</span>
                  </section>
                </div>
              </footer>
            </section>
          </div>

          <section>
            <header>
              <span className="text-(--cor-amarelo-sol) text-[0.75rem] lg:text-[0.8rem] font-bold tracking-widest" >YOUR FORECAST</span>
              <h1 className="text-white font-bold text-[1.5rem] lg:text-[2.5rem] font-(family-name:--font-space-grotesk)">The next few hours</h1>
            </header>
            
            <section className="grid lg:grid-cols-[1.5fr_1fr] md:grid-cols-[1fr_1fr] gap-[25px] mt-[30px]">
              <section className="border rounded-3xl p-[25px] min-w-0">
                <Title subTitle= "Next 24 Hours" title = "Hourly forecast" icone={Clock} />
                <main className='mt-[45px] flex w-full min-w-0 overflow-x-auto border divide-x border-(--cor-borda) divide-(--cor-borda) scrollbar-thin'>
                      
                    {hourlyForcast.map((item, index) => {
                      const WeatherIcon = getWeatherIcon(item.weather[0].icon)
                      return(
                        <HourlyForcast
                          key={item.dt}
                          style={style}
                          temp={Math.round(convertTemp(item.main.temp))}
                          hora={
                            index==0? "Now":formatHour(item.dt_txt)
                          }
                          icone={WeatherIcon}
                          iconeStyle = {
                            index==0? "text-(--cor-amarelo-sol)": "text-(--cor-borda)" 
                          }
                          main = {item.weather[0].main }
                          />
                      )
                    })}
                </main>
               
              </section>

              <Suncicle latitude={lat} longitude={lon} hora={agora} />
            </section>
          </section>

          <section className="grid lg:grid-cols-[1fr_2fr] gap-[25px] mt-[30px]">
            <aside className="border rounded-3xl p-[25px]">
              <Title subTitle= "Plan ahead" title = "5-day forecast" icone={Compass}/>
              <aside className='mt-[45px]'>
                {
                  dailyForcast
                    .map((item, index) =>{
                      let day = week[new Date(item.dt_txt.replace(" ", "T")).getDay()];
                      const WeatherIcon = getWeatherIcon(item.weather[0].icon)

                      return(
                        <CardDays 
                          key={item.dt} 
                          style={style}
                          temp={Math.round(convertTemp(item.main.temp))}
                          day = {index==0? "Tomorrow": day}
                          icone={WeatherIcon}
                          date={formatDate(item.dt_txt)}
                          main={item.weather[0].main}
                        />
                      )
                  })
                }

              </aside>
            </aside>

            <aside className="border rounded-3xl p-[25px]">
              <Title subTitle= "Atmosphere" title = "Weather details" icone={CloudSun}/>
              <aside className='grid lg:grid-cols-2 gap-x-[25px]'>
                {weatherDetails.map((detail) => (
                    <WeatherDetails
                        key={detail.name}
                        descricao={detail.descricao}
                        icone={detail.icone}
                        name={detail.name}
                        state={detail.state}
                        style={style}
                    />
                ))}
              </aside>
            </aside>
          </section>
        </main>
      </>
  );
}