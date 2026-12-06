"use client";

import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { CloudRain, Compass, Droplets, Eye, Gauge, Navigation, ShieldCheck, Sparkles, Sunrise, Sunset, Wind } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { ForecastChart } from "@/components/forecast-chart";
import { ErrorState, LoadingState, SectionHeading, Badge } from "@/components/ui";
import { api } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { WeatherIcon, weatherLabel } from "@/lib/weather";
const WeatherScene=dynamic(()=>import("@/components/weather-scene"),{ssr:false,loading:()=> <div className="scene-fallback day"/>});
const WeatherMap=dynamic(()=>import("@/components/weather-map"),{ssr:false,loading:()=> <div className="map scene-fallback"/>});

const show=(value:unknown,unit="")=>value===null||value===undefined?"Unavailable":`${value}${unit}`;
export default function DashboardPage(){
  const {location,unit}=useAppStore();const reduced=useReducedMotion()??false;
  const weather=useQuery({queryKey:["forecast",location.latitude,location.longitude],queryFn:()=>api.forecast(location,7)});
  const air=useQuery({queryKey:["air",location.latitude,location.longitude],queryFn:()=>api.airQuality(location)});
  const activity=useQuery({queryKey:["activity",location.latitude,location.longitude],queryFn:()=>api.activity(location)});
  if(weather.isLoading)return <div className="app-page"><LoadingState/></div>;
  if(weather.error||!weather.data)return <div className="app-page"><ErrorState message={weather.error?.message??"No weather payload returned"} onRetry={()=>weather.refetch()}/></div>;
  const w=weather.data,c=w.current??{},daily=w.daily??{},hourly=w.hourly??{},code=Number(c.weather_code??1),isDay=Number(c.is_day??1)===1;
  const temp=(value:unknown)=>{if(typeof value!=="number")return "—";return unit==="imperial"?`${Math.round(value*9/5+32)}°`:`${Math.round(value)}°`};
  const currentHour=Math.max(0,(hourly.time??[]).findIndex(item=>String(item)>=new Date().toISOString().slice(0,13)));
  const aqi=air.data?.current?.us_aqi;
  return <div className="app-page dashboard-page">
    <section className="weather-hero-premium"><div className="weather-hero-scene"><WeatherScene code={code} isDay={isDay} reduced={reduced}/><div className="scene-overlay"/></div><div className="weather-hero-content"><div className="hero-location"><Badge tone="good"><span className="live-pulse"/> Live conditions</Badge><span><Navigation/> {location.name}{location.country?`, ${location.country}`:""}</span></div><div className="hero-temperature"><WeatherIcon code={code} size={58}/><strong>{temp(c.temperature_2m)}</strong><div><h1>{weatherLabel(code)}</h1><p>Feels like {temp(c.apparent_temperature)}</p></div></div><div className="hero-summary"><Sparkles/><p>{Number(c.precipitation??0)>0?"Precipitation is active. Keep a sheltered option nearby.":"No current precipitation is reported. Conditions are stable for short-term planning."}</p></div><footer><span>{w.timezone}</span><span>Updated {new Date(w.provenance.fetched_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span><span>{w.provenance.provider}</span></footer></div></section>
    <section className="signal-strip" aria-label="Current weather measurements">{[
      [Droplets,"Humidity",show(c.relative_humidity_2m,"%")],[Wind,"Wind",show(c.wind_speed_10m," km/h")],[Gauge,"Pressure",show(c.surface_pressure," hPa")],[Eye,"Cloud cover",show(c.cloud_cover,"%")],[Compass,"Direction",show(c.wind_direction_10m,"°")],[CloudRain,"Precipitation",show(c.precipitation," mm")],
    ].map(([Icon,label,value])=><article key={String(label)}><Icon/><span>{label as string}</span><strong>{value as string}</strong></article>)}</section>
    <section className="hourly-section panel"><SectionHeading eyebrow="Next 12 hours" title="The day, in motion" description="Local-time model estimates; use the chart to spot changing conditions."/><div className="hourly-rail">{(hourly.time??[]).slice(currentHour,currentHour+12).map((time,i)=>{const index=currentHour+i;return <article key={String(time)} className={i===0?"now":""}><span>{i===0?"Now":new Date(String(time)).toLocaleTimeString([],{hour:"numeric"})}</span><WeatherIcon code={Number(hourly.weather_code?.[index])}/><strong>{temp(hourly.temperature_2m?.[index])}</strong><small>{hourly.precipitation_probability?.[index]??"—"}%</small></article>})}</div></section>
    <div className="dashboard-grid"><section className="panel forecast-panel"><SectionHeading eyebrow="Seven-day outlook" title="Forecast trajectory" action={<LinkToAnalytics/>}/><div className="forecast-compact">{(daily.time??[]).slice(0,7).map((day,i)=><article key={String(day)}><span>{new Date(String(day)+"T00:00:00").toLocaleDateString(undefined,{weekday:"short"})}</span><WeatherIcon code={Number(daily.weather_code?.[i])}/><strong>{temp(daily.temperature_2m_max?.[i])}</strong><small>{temp(daily.temperature_2m_min?.[i])}</small><em>{daily.precipitation_probability_max?.[i]??"—"}%</em></article>)}</div><ForecastChart weather={w}/></section>
      <aside className="intelligence-stack"><section className="panel insight-panel"><p className="eyebrow">AI insight</p><div className="insight-icon"><Sparkles/></div><h2>{activity.data?.score??"—"}/100 for a walk</h2><p>{activity.data?.favorable_factors?.[0]??"Waiting for enough atmospheric data to form a grounded recommendation."}</p>{activity.data?.unfavorable_factors?.[0]&&<Badge tone="warn">Watch: {activity.data.unfavorable_factors[0]}</Badge>}<small>Planning guidance, never a safety guarantee.</small></section><section className="panel aq-panel"><div><p className="eyebrow">Air quality</p><h2>{aqi??"—"} <small>US AQI</small></h2></div><div className="aq-gauge"><span style={{width:`${Math.min(Number(aqi??0)/2,100)}%`}}/></div><p>{typeof aqi==="number"?(aqi<=50?"Good for most people.":aqi<=100?"Moderate; sensitive groups may notice effects.":"Poor conditions; review public-health guidance."):"Air-quality data is unavailable."}</p></section></aside></div>
    <div className="dashboard-lower"><section className="panel map-panel"><SectionHeading eyebrow="Place context" title="Local weather map"/><WeatherMap location={location}/></section><section className="panel solar-panel"><SectionHeading eyebrow="Solar rhythm" title="Daylight & exposure"/><div className="sun-orbit"><span className="sun-point"><Sunrise/></span><i/><span className="sun-point"><Sunset/></span></div><div className="sun-times"><span>Sunrise<strong>{daily.sunrise?.[0]?new Date(String(daily.sunrise[0])).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}</strong></span><span>UV max<strong>{show(daily.uv_index_max?.[0])}</strong></span><span>Sunset<strong>{daily.sunset?.[0]?new Date(String(daily.sunset[0])).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}</strong></span></div><p className="source-note"><ShieldCheck/> {w.provenance.attribution} · {w.provenance.data_type.replaceAll("_"," ")}</p></section></div>
  </div>;
}
function LinkToAnalytics(){return <a className="text-link" href="/analytics">Open analytics →</a>}
