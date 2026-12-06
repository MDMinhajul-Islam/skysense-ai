"use client";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { Droplets, Eye, Gauge, Navigation, RefreshCw, Sunrise, Sunset, Umbrella, Wind } from "lucide-react";
import { useState } from "react";
import { ForecastChart } from "@/components/forecast-chart";
import { LocationSearch } from "@/components/location-search";
import { api } from "@/lib/api";
import type { Location } from "@/lib/types";
import { WeatherIcon, weatherLabel } from "@/lib/weather";
const WeatherMap=dynamic(()=>import("@/components/weather-map"),{ssr:false,loading:()=> <div className="map skeleton"/>});
const dhaka:Location={name:"Dhaka",country:"Bangladesh",country_code:"BD",latitude:23.8103,longitude:90.4125,timezone:"Asia/Dhaka"};
const value=(v:unknown,unit="")=>v===null||v===undefined?"Unavailable":`${v}${unit}`;
export default function Dashboard(){const [location,setLocation]=useState(dhaka);const query=useQuery({queryKey:["forecast",location.latitude,location.longitude],queryFn:()=>api.forecast(location,7)});const w=query.data,c=w?.current,u=w?.current_units;
 return <div className="page"><section className="hero"><div><p className="eyebrow">Live weather workspace</p><h1>Make today<br/><em>weather-ready.</em></h1><p>Current conditions, grounded forecasts and practical planning guidance—without the meteorological clutter.</p></div><LocationSearch onSelect={setLocation}/></section>
 {query.isLoading&&<div className="dashboard-skeleton"><div className="skeleton tall"/><div className="skeleton tall"/><div className="skeleton tall"/></div>}
 {query.error&&<div className="error-state"><Umbrella/><h2>Weather data is unavailable</h2><p>{query.error.message}</p><button onClick={()=>query.refetch()}><RefreshCw/>Try again</button></div>}
 {w&&c&&<><section className="weather-lead"><div className="condition"><div className="location-row"><Navigation/><span>{location.name}{location.country?`, ${location.country}`:""}</span></div><div className="temp-row"><WeatherIcon code={Number(c.weather_code)} size={72}/><strong>{value(c.temperature_2m,"°")}</strong></div><h2>{weatherLabel(Number(c.weather_code))}</h2><p>Feels like {value(c.apparent_temperature,"°")} · Local timezone {w.timezone}</p></div><div className="metric-grid">
 {[ {Icon:Droplets,label:"Humidity",val:c.relative_humidity_2m,unit:u?.relative_humidity_2m},{Icon:Wind,label:"Wind",val:c.wind_speed_10m,unit:u?.wind_speed_10m},{Icon:Gauge,label:"Pressure",val:c.surface_pressure,unit:u?.surface_pressure},{Icon:Eye,label:"Cloud cover",val:c.cloud_cover,unit:u?.cloud_cover} ].map(({Icon,label,val,unit})=><article key={label}><Icon/><span>{label}</span><strong>{value(val,unit)}</strong></article>)}
 </div></section><section className="section"><div className="section-head"><div><p className="eyebrow">Outlook</p><h2>Seven-day forecast</h2></div><span className="source">Updated {new Date(w.provenance.fetched_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})} · {w.provenance.provider}</span></div><div className="forecast-cards">{w.daily?.time?.slice(0,7).map((day,i)=><article key={String(day)}><span>{new Date(String(day)+"T00:00:00").toLocaleDateString(undefined,{weekday:"short"})}</span><WeatherIcon code={Number(w.daily?.weather_code?.[i])}/><strong>{w.daily?.temperature_2m_max?.[i]}°</strong><small>{w.daily?.temperature_2m_min?.[i]}°</small><p>{w.daily?.precipitation_probability_max?.[i]}% rain</p></article>)}</div><ForecastChart weather={w}/></section><section className="two-col"><div className="section"><div className="section-head"><div><p className="eyebrow">Place</p><h2>Weather map</h2></div></div><WeatherMap location={location}/></div><div className="section sun-panel"><p className="eyebrow">Daylight</p><h2>Sun rhythm</h2><div><span><Sunrise/>Sunrise<strong>{w.daily?.sunrise?.[0]?new Date(String(w.daily.sunrise[0])).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"Unavailable"}</strong></span><span><Sunset/>Sunset<strong>{w.daily?.sunset?.[0]?new Date(String(w.daily.sunset[0])).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"Unavailable"}</strong></span></div><p className="disclaimer">Forecasts express model estimates, not safety guarantees. Source: Open-Meteo.</p></div></section></>}
 </div>}

