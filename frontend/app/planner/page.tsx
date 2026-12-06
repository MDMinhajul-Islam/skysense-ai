"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Check, Luggage, MapPin, Plane, Shirt, Sparkles, Umbrella, Wind } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { LocationSearch } from "@/components/location-search";
import { Badge, SectionHeading } from "@/components/ui";
import { api } from "@/lib/api";
import { defaultLocation, useAppStore } from "@/lib/store";
import type { Location } from "@/lib/types";
import { WeatherIcon, weatherLabel } from "@/lib/weather";
import { formatTemperature, formatWindSpeed } from "@/lib/units";

const WeatherMap=dynamic(()=>import("@/components/weather-map"),{ssr:false,loading:()=> <div className="map scene-fallback"/>});
const iso=(date:Date)=>date.toISOString().slice(0,10);
const tomorrow=new Date();
tomorrow.setDate(tomorrow.getDate()+1);

export default function PlannerPage(){
  const {location:home,unit}=useAppStore();
  const [destination,setDestination]=useState<Location>(defaultLocation);
  const [date,setDate]=useState(iso(tomorrow));
  const weather=useQuery({queryKey:["planner",destination.latitude,destination.longitude],queryFn:()=>api.forecast(destination,16)});
  const activity=useQuery({queryKey:["planner-activity",destination.latitude,destination.longitude],queryFn:()=>api.activity(destination,"travel")});
  const daily=weather.data?.daily??{};
  const dayIndex=(daily.time??[]).findIndex(item=>item===date);
  const supported=dayIndex>=0;
  const max=supported?Number(daily.temperature_2m_max?.[dayIndex]):null;
  const min=supported?Number(daily.temperature_2m_min?.[dayIndex]):null;
  const rain=supported?Number(daily.precipitation_probability_max?.[dayIndex]):null;
  const wind=supported?Number(daily.wind_speed_10m_max?.[dayIndex]):null;
  const packing=[
    {Icon:Shirt,label:max!==null&&max>28?"Breathable layers":"A versatile outer layer"},
    {Icon:rain!==null&&rain>35?Umbrella:Luggage,label:rain!==null&&rain>35?"Compact umbrella":"Flexible day bag"},
    {Icon:wind!==null&&wind>28?Wind:Check,label:wind!==null&&wind>28?"Wind-resistant shell":"Comfortable walking shoes"},
  ];

  return <div className="app-page planner-page">
    <header className="page-intro compact"><div><p className="eyebrow">Travel & activity planner</p><h1>Plan for the place,<br/><em>not just the date.</em></h1><p>Build a realistic destination plan from supported forecast days, transparent suitability factors, and grounded packing cues.</p></div><Badge tone="info"><Plane/> Home: {home.name}</Badge></header>
    <section className="planner-controls panel"><div><label>Destination</label><LocationSearch onSelect={setDestination}/><span><MapPin/> {destination.name}, {destination.country??"exact coordinate"}</span></div><label>Travel date<input type="date" value={date} min={iso(new Date())} onChange={event=>setDate(event.target.value)}/></label></section>
    <div className="planner-grid">
      <section className="panel destination-forecast"><SectionHeading eyebrow="Destination outlook" title={destination.name} description={supported?new Date(date+"T00:00:00").toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}):"Outside the available daily forecast"}/>{supported?<><div className="destination-main"><WeatherIcon code={Number(daily.weather_code?.[dayIndex])} size={58}/><div><strong>{formatTemperature(max,unit)}</strong><span>{weatherLabel(Number(daily.weather_code?.[dayIndex]))}</span></div><p>{formatTemperature(min,unit)} low</p></div><div className="destination-signals"><span>Rain probability<strong>{rain}%</strong></span><span>Max wind<strong>{formatWindSpeed(wind,unit)}</strong></span><span>Suitability<strong>{activity.data?.score??"—"}/100</strong></span></div></>:<div className="unsupported-date"><CalendarDays/><h3>No fabricated long-range forecast</h3><p>Choose a date within the provider’s available horizon. SkySense will not invent daily conditions beyond it.</p></div>}</section>
      <section className="panel packing-panel"><SectionHeading eyebrow="Packing cues" title="Pack with intent"/>{supported?<div className="packing-list">{packing.map(({Icon,label})=><div key={label}><span><Icon/></span><strong>{label}</strong><small>Based on available destination weather</small></div>)}</div>:<p className="muted">Packing suggestions appear when the selected date has supported forecast data.</p>}<div className="planner-note"><Sparkles/><p>{activity.data?.favorable_factors?.join(" · ")||"Suitability factors are loading."}</p></div></section>
    </div>
    <section className="panel planner-map"><SectionHeading eyebrow="Destination context" title="Map the plan"/><WeatherMap location={destination}/></section>
  </div>;
}
