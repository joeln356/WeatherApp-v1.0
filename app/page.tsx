"use client"

import {useState, useEffect, useMemo, useRef} from 'react';
import { ToastContainer, toast } from 'react-toastify';

import Header from "./components/Header";
import Suncicle from "./components/Suncicle";
import Title from "./components/Title";
import CardDays from './components/CardDays';
import HourlyForcast from './components/HourlyForcarst';
import WeatherDetails from './components/WeatherDetails';
import SavedCities from './components/SavedCities';
import LocalRadar from './components/LocalRadar';
import LoadingScreen from './components/LoadingScreen';
import WeatherBackground from './components/WeatherBackground';
import { getWeatherIcon } from './components/AnimatedWeatherIcon';

import { fetchJson } from './lib/http';
import type { GeoLocation, Place } from './lib/geocoding';
import { getCelestial, type SunTimes } from './lib/sun';
import {
  buildForecastUrl,
  degToCompass,
  isOpenMeteoResponse,
  parseWeather,
  type DailyForcast,
  type HourlyForecast,
} from './lib/weather';
import { useNow } from './hooks/useNow';
import { useSavedCities, MAX_SAVED_CITIES } from './hooks/useSavedCities';

import 'react-toastify/dist/ReactToastify.css';

import{Navigation,
      Sun,
      CloudSun,
      CloudRainWind,
      Wind,
      Compass,
      Clock,
      Droplets,
      Eye,
      Thermometer,
      Heart,
      LoaderCircle
    } from "./components/Icones"

const toF = (c: number) => (c * 9) / 5 + 32
const msToMph = (ms: number) => ms * 2.236936

// Used only if the IP lookup fails, so the app never gets stuck on the loading screen.
const FALLBACK_LOCATION: GeoLocation = { name: 'São Paulo', country: 'Brazil', latitude: -23.5505, longitude: -46.6333 }

type IpLocation = { latitude?: unknown; longitude?: unknown; regionName?: unknown; cityName?: unknown; countryName?: unknown }

export default function Home() {

  const week = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat"
  ];

  const now = useNow(60_000)

  const [isCelcius, setCelcius] = useState(true)
  // `target` is the place being loaded; city/country/lat/lon only change together with the
  // weather data, so the screen never shows a new city with the old city's weather.
  const [target, setTarget] = useState<GeoLocation | null>(null)
  const [initialStatus, setInitialStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const hasLoadedRef = useRef(false)

  const [city, setCity] = useState<string>('')
  const [country, setCountry] = useState('')
  const [lat, setLat] = useState<number>(-23.5505)
  const [lon, setLon] = useState<number>(-46.6333)
  const [iconCode, setIconCode] = useState('01d')
  const [weatherCode, setWeatherCode] = useState<number>(0)
  // Unit-dependent values are stored as received (°C, m/s) and converted at render,
  // so toggling °C/°F never needs a new request nor leaves mixed units on screen.
  const [tempC, setTempC] = useState<number>(0)
  const [maxTempC, setMaxTempC] = useState<number>(0)
  const [minTempC, setMinTempC] = useState<number>(0)
  const [feelsLikeC, setFeelsLikeC] = useState<number>(0)
  const [dewC, setDewC] = useState<number>(0)
  const [WSms, setWSms] = useState<number>(0)
  const [windDir, setWindDir] = useState<number>(0)
  const [cloudCover, setCloudCover] = useState<number>(0)
  const [precipitation, setPrecipitation] = useState<number>(0)
  const [desc, setDesc] = useState('None')
  const [humidity, setHumidity] = useState(0)
  const [uv, setUV] = useState<number>(0)
  const [visibility, setVisibility] = useState<number>(0)
  const [timezone, setTimezone] = useState('UTC')
  const [sun, setSun] = useState<SunTimes | null>(null)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [hourlyForcast, setHourlyForcast] = useState<HourlyForecast[]>([])
  const [dailyForcast, setDailyForcast] = useState<DailyForcast[]>([])
  const [rainProbability, setRainProbability] = useState(0)

  const { cities: savedCities, isSaved, add: addCity, remove: removeCity } = useSavedCities()

  const WeatherIcon = getWeatherIcon(iconCode)

  // CurrentLocation data (initial location only)
  useEffect(()=>{
    const controller = new AbortController()

    fetchJson<IpLocation>('https://free.freeipapi.com/api/v1/json', controller.signal, 8000)
    .then( data => {
      if (typeof data.latitude !== 'number' || typeof data.longitude !== 'number') throw new Error('Unexpected location response')

      setTarget({
        name: String(data.regionName || data.cityName || 'Unknown location'),
        country: String(data.countryName ?? ''),
        latitude: data.latitude,
        longitude: data.longitude,
      })
    })
    .catch( error => {
      if (controller.signal.aborted) return
      console.error('Failed to detect location, using fallback:', error)
      setTarget(FALLBACK_LOCATION)
    })

    return () => controller.abort()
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

  // Open-Meteo: one request for current + hourly + daily (+ sunrise/sunset).
  // Runs when the selected place changes - never on typing, never on unit toggles.
  useEffect(() => {
    if (!target) return;

    const controller = new AbortController()
    setIsRefreshing(true)

    fetchJson<unknown>(buildForecastUrl(target.latitude, target.longitude), controller.signal)
      .then(data => {
        if (!isOpenMeteoResponse(data)) throw new Error('Unexpected Open-Meteo response')
        const w = parseWeather(data)
        if (controller.signal.aborted) return // a newer selection superseded this response

        // commit everything together
        setCity(target.name)
        setCountry(target.country)
        setLat(target.latitude)
        setLon(target.longitude)

        setTempC(w.tempC)
        setFeelsLikeC(w.feelsLikeC)
        setDewC(w.dewC)
        setMaxTempC(w.maxTempC)
        setMinTempC(w.minTempC)
        setIconCode(w.iconCode)
        setWeatherCode(w.weatherCode)
        setDesc(w.desc)
        setWSms(w.WSms)
        setWindDir(w.windDir)
        setCloudCover(w.cloudCover)
        setPrecipitation(w.precipitation)
        setHumidity(w.humidity)
        setVisibility(w.visibility)
        setUV(w.uv)
        setRainProbability(w.rainProbability)
        setTimezone(w.timezone)
        setSun(w.sun)
        setHourlyForcast(w.hourly)
        setDailyForcast(w.daily)
        setUpdatedAt(new Date())

        hasLoadedRef.current = true
        setInitialStatus('ready')
        setIsRefreshing(false)
      })
      .catch(error => {
        if (controller.signal.aborted) return // unmounted or replaced by a newer request
        console.error('Failed to load weather data:', error)
        setIsRefreshing(false)

        if (hasLoadedRef.current) {
          toast.error(`Couldn't load the weather for ${target.name}. Showing the previous city.`, {position: "bottom-right"})
        } else {
          setInitialStatus('error')
        }
      })

    return () => controller.abort()
  }, [target, attempt]);

  function handleRetry() {
    setInitialStatus('loading')
    setAttempt(a => a + 1)
  }

  // Explicit selection only (suggestion click / saved city)
  function handleSelectLocation(location: GeoLocation) {
    if (Math.abs(location.latitude - lat) < 1e-4 && Math.abs(location.longitude - lon) < 1e-4 && city) return
    setTarget({ name: location.name, country: location.country, latitude: location.latitude, longitude: location.longitude })
  }

  function handleSelectPlace(place: Place) {
    handleSelectLocation(place)
  }

  const currentLocation: GeoLocation = { name: city, country, latitude: lat, longitude: lon }
  const currentIsSaved = isSaved(currentLocation)

  function handleToggleSave() {
    if (currentIsSaved) {
      removeCity(currentLocation)
      toast.info(`${city} removed from saved cities`, {position: "bottom-right"})
      return
    }
    const result = addCity(currentLocation)
    if (result === 'limit') toast.warning(`You can save up to ${MAX_SAVED_CITIES} cities. Remove one to save ${city}.`, {position: "bottom-right"})
    else if (result === 'added') toast.success(`${city} saved`, {position: "bottom-right"})
  }

  // Sun/moon state for the selected city (real sunrise/sunset timestamps)
  const celestial = useMemo(
    () => sun ? getCelestial(now, sun) : { isDay: true, progress: 0.5, twilight: 0 },
    [now, sun]
  )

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

  const windCompass = degToCompass(windDir)
  
  const weatherDetails = [
    {
        descricao: windCompass,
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

  const ready = initialStatus === 'ready'
  // Localized loading state for city changes: dim + pulse the data, never the whole screen
  const loadingClass = `transition-opacity duration-300 ${ready && isRefreshing ? 'opacity-50 animate-pulse' : ''}`

  return (
      <>
        <WeatherBackground
          weatherCode={weatherCode}
          isDay={celestial.isDay}
          progress={celestial.progress}
          twilight={celestial.twilight}
        />
        <LoadingScreen status={initialStatus === 'ready' ? 'done' : initialStatus} onRetry={handleRetry} />
        <ToastContainer/>

        <div className={ready ? '' : 'invisible'}>
        <Header onCelcius = {()=> setCelcius(true)}
                onFahrenheit = {()=> setCelcius(false)}
                isCelcius = {isCelcius}
                onSelectPlace = {handleSelectPlace}
        />
        <main className={`px-[30px] md:px-[40px] lg:px-[65px] ${ready ? 'app-enter' : ''}`}>
          <div className=" mt-[80px]">
            <section className="min-h-[calc(100vh-83px)]  space-y-[25px] flex flex-col justify-center hero-shadow">
              <header>
                <h1 className="flex items-center gap-[5px]">
                  <Navigation size={14} className="text-(--cor-amarelo-sol)"/>
                  <address className="text-[0.8125rem] lg:text-[1rem] text-(--cor-borda)">
                    {city}, {country}
                  </address>
                  <button
                    onClick={handleToggleSave}
                    aria-pressed={currentIsSaved}
                    aria-label={currentIsSaved ? `Remove ${city} from saved cities` : `Save ${city}`}
                    title={currentIsSaved ? 'Saved — click to remove' : savedCities.length >= MAX_SAVED_CITIES ? `Limit of ${MAX_SAVED_CITIES} saved cities reached` : 'Save this city'}
                    className="ml-[6px] cursor-pointer rounded-full p-[5px] hover:bg-white/10"
                  >
                    <Heart size={16} className={currentIsSaved ? 'fill-(--cor-amarelo-sol) text-(--cor-amarelo-sol)' : 'text-(--cor-borda)'} />
                  </button>
                  {ready && isRefreshing && <LoaderCircle size={14} className="animate-spin text-(--cor-borda)" aria-label="Updating weather" />}
                </h1>
              </header>
              <main className={`flex flex-col lg:flex-row lg:items-end lg:gap-[50px] space-y-[20px] lg:space-y-0 ${loadingClass}`}>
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
                    {WS} {speedUnit} {windCompass}
                    </span>
                    <span>
                      {humidity}% humidity
                    </span>
                    <span>Updated {
                        updatedAt?.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                      }</span>
                  </section>
                </div>
              </footer>
            </section>
          </div>

          <SavedCities
            cities={savedCities}
            active={currentLocation}
            onSelect={handleSelectLocation}
            onRemove={removeCity}
            convertTemp={convertTemp}
            style={style}
          />

          <section className="mt-[30px]">
            <header>
              <span className="text-(--cor-amarelo-sol) text-[0.75rem] lg:text-[0.8rem] font-bold tracking-widest" >YOUR FORECAST</span>
              <h1 className="text-white font-bold text-[1.5rem] lg:text-[2.5rem] font-(family-name:--font-space-grotesk)">The next few hours</h1>
            </header>
            
            <section className="grid lg:grid-cols-[1.5fr_1fr] md:grid-cols-[1fr_1fr] gap-[25px] mt-[30px]">
              <section className="glass rounded-3xl p-[25px] min-w-0">
                <Title subTitle= "Next 24 Hours" title = "Hourly forecast" icone={Clock} />
                <main className={`mt-[45px] flex w-full min-w-0 overflow-x-auto border divide-x border-(--cor-borda) divide-(--cor-borda) scrollbar-thin ${loadingClass}`}>
                      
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

              {sun && <Suncicle sun={sun} now={now} />}
            </section>
          </section>

          <section className="grid lg:grid-cols-[1fr_2fr] gap-[25px] mt-[30px]">
            <aside className="glass rounded-3xl p-[25px]">
              <Title subTitle= "Plan ahead" title = "5-day forecast" icone={Compass}/>
              <aside className={`mt-[45px] ${loadingClass}`}>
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

            <aside className="glass rounded-3xl p-[25px]">
              <Title subTitle= "Atmosphere" title = "Weather details" icone={CloudSun}/>
              <aside className={`grid lg:grid-cols-2 gap-x-[25px] ${loadingClass}`}>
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
        </div>
      </>
  );
}