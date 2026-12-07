"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { CalendarDays, Check, Luggage, MapPin, Plane, Plus, Shirt, Sparkles, Umbrella, Wind, X } from "lucide-react";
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
  const [destinations,setDestinations]=useState<Location[]>([defaultLocation]);
  const [date,setDate]=useState(iso(tomorrow));
  const weather=useQuery({queryKey:["planner",destination.latitude,destination.longitude],queryFn:()=>api.forecast(destination,16)});
  const activity=useQuery({queryKey:["planner-activity",destination.latitude,destination.longitude],queryFn:()=>api.activity(destination,"travel")});
  const comparisons=useQueries({queries:destinations.map(item=>({queryKey:["planner-compare",item.latitude,item.longitude],queryFn:()=>api.forecast(item,16)}))});
  const chooseDestination=(item:Location)=>{setDestination(item);setDestinations(current=>current.some(existing=>existing.latitude===item.latitude&&existing.longitude===item.longitude)?current:[...current,item].slice(0,5))};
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
    <section className="planner-controls panel"><div><label>Destination</label><LocationSearch onSelect={chooseDestination}/><span><MapPin/> {destination.name}, {destination.country??"exact coordinate"}</span><div className="planner-location-chips">{destinations.map((item,index)=><div key={`${item.latitude}-${item.longitude}`} className={item===destination?"active":""}><button onClick={()=>setDestination(item)}>{index===0?<Plus/>:<MapPin/>}{item.name}</button>{destinations.length>1&&<button aria-label={`Remove ${item.name}`} onClick={()=>{setDestinations(current=>current.filter(existing=>existing!==item));if(item===destination)setDestination(destinations.find(existing=>existing!==item)??home)}}><X/></button>}</div>)}</div></div><label>Travel date<input type="date" value={date} min={iso(new Date())} onChange={event=>setDate(event.target.value)}/></label></section>
    <div className="planner-grid">
      <section className="panel destination-forecast"><SectionHeading eyebrow="Destination outlook" title={destination.name} description={supported?new Date(date+"T00:00:00").toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}):"Outside the available daily forecast"}/>{supported?<><div className="destination-main"><WeatherIcon code={Number(daily.weather_code?.[dayIndex])} size={58}/><div><strong>{formatTemperature(max,unit)}</strong><span>{weatherLabel(Number(daily.weather_code?.[dayIndex]))}</span></div><p>{formatTemperature(min,unit)} low</p></div><div className="destination-signals"><span>Rain probability<strong>{rain}%</strong></span><span>Max wind<strong>{formatWindSpeed(wind,unit)}</strong></span><span>Suitability<strong>{activity.data?.score??"—"}/100</strong></span></div></>:<div className="unsupported-date"><CalendarDays/><h3>No fabricated long-range forecast</h3><p>Choose a date within the provider’s available horizon. SkySense will not invent daily conditions beyond it.</p></div>}</section>
      <section className="panel packing-panel"><SectionHeading eyebrow="Packing cues" title="Pack with intent"/>{supported?<div className="packing-list">{packing.map(({Icon,label})=><div key={label}><span><Icon/></span><strong>{label}</strong><small>Based on available destination weather</small></div>)}</div>:<p className="muted">Packing suggestions appear when the selected date has supported forecast data.</p>}<div className="planner-note"><Sparkles/><p>{activity.data?.favorable_factors?.join(" · ")||"Suitability factors are loading."}</p></div></section>
    </div>
    {destinations.length>1&&<section className="panel planner-comparison"><SectionHeading eyebrow="Multi-destination intelligence" title="Compare equivalent local dates" description="No universal winner—compare the measurements that matter to your plan."/><div className="comparison-scroll"><table><thead><tr><th>Destination</th><th>Timezone</th><th>Min</th><th>Max</th><th>Rain probability</th><th>Max wind</th></tr></thead><tbody>{destinations.map((item,index)=>{const data=comparisons[index].data;const dailyData=data?.daily??{};const itemIndex=(dailyData.time??[]).findIndex(value=>value===date);return <tr key={`${item.name}-${index}`}><td>{item.name}</td><td>{data?.timezone??item.timezone}</td><td>{itemIndex>=0?formatTemperature(Number(dailyData.temperature_2m_min?.[itemIndex]),unit):"Unavailable"}</td><td>{itemIndex>=0?formatTemperature(Number(dailyData.temperature_2m_max?.[itemIndex]),unit):"Unavailable"}</td><td>{itemIndex>=0?`${dailyData.precipitation_probability_max?.[itemIndex]??"—"}%`:"Unavailable"}</td><td>{itemIndex>=0?formatWindSpeed(Number(dailyData.wind_speed_10m_max?.[itemIndex]),unit):"Unavailable"}</td></tr>})}</tbody></table></div></section>}
    <section className="panel planner-map"><SectionHeading eyebrow="Destination context" title="Map the plan"/><WeatherMap location={destination}/></section>
  </div>;
}
