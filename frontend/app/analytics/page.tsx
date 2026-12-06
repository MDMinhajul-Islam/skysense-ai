"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, CloudRain, Droplets, Gauge, Wind } from "lucide-react";
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ErrorState, LoadingState, SectionHeading } from "@/components/ui";
import { api } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { convertTemperature, convertWindSpeed } from "@/lib/units";

type Metric="temperature"|"rain"|"humidity"|"wind";

export default function AnalyticsPage(){
  const {location,unit}=useAppStore();
  const [metric,setMetric]=useState<Metric>("temperature");
  const query=useQuery({queryKey:["analytics",location.latitude,location.longitude],queryFn:()=>api.forecast(location,7)});
  if(query.isLoading)return <div className="app-page"><LoadingState label="Building atmospheric model"/></div>;
  if(query.error||!query.data)return <div className="app-page"><ErrorState message={query.error?.message??"Analytics unavailable"}/></div>;

  const h=query.data.hourly??{};
  const rows=(h.time??[]).slice(0,72).map((time,i)=>({
    time:new Date(String(time)).toLocaleString([],{weekday:"short",hour:"numeric"}),
    temperature:typeof h.temperature_2m?.[i]==="number"?convertTemperature(h.temperature_2m[i] as number,unit):null,
    rain:h.precipitation_probability?.[i],
    humidity:h.relative_humidity_2m?.[i],
    wind:typeof h.wind_speed_10m?.[i]==="number"?convertWindSpeed(h.wind_speed_10m[i] as number,unit):null,
  }));
  const meta={
    temperature:{label:"Temperature",unit:unit==="imperial"?"°F":"°C",color:"#ffb86b"},
    rain:{label:"Rain probability",unit:"%",color:"#66c7ff"},
    humidity:{label:"Humidity",unit:"%",color:"#42dfc0"},
    wind:{label:"Wind speed",unit:unit==="imperial"?" mph":" km/h",color:"#a792ff"},
  }[metric];
  const values=rows.map(row=>Number(row[metric])).filter(Number.isFinite);
  const min=values.length?Math.min(...values):0,max=values.length?Math.max(...values):0;
  const avg=values.reduce((a,b)=>a+b,0)/Math.max(values.length,1);

  return <div className="app-page analytics-page">
    <header className="page-intro compact"><div><p className="eyebrow">Advanced analytics</p><h1>Read the signal,<br/><em>not the noise.</em></h1><p>Three days of hourly detail with source-aware summaries and explicit handling for missing measurements.</p></div><div className="analytics-place"><Gauge/><span>{location.name}</span><small>{query.data.provenance.data_type.replaceAll("_"," ")}</small></div></header>
    <section className="analytics-tabs" aria-label="Weather metric">{(["temperature","rain","humidity","wind"] as Metric[]).map(key=>{const Item={temperature:BarChart3,rain:CloudRain,humidity:Droplets,wind:Wind}[key];return <button key={key} className={metric===key?"active":""} onClick={()=>setMetric(key)}><Item/>{key==="rain"?"Rain":key[0].toUpperCase()+key.slice(1)}</button>})}</section>
    <section className="panel analytics-chart"><SectionHeading eyebrow="72-hour window" title={meta.label} description={`Hourly ${meta.label.toLowerCase()} for ${location.name}. Hover or focus the chart for exact values.`}/><div className="analytics-summary"><span>Minimum<strong>{min.toFixed(1)}{meta.unit}</strong></span><span>Average<strong>{avg.toFixed(1)}{meta.unit}</strong></span><span>Maximum<strong>{max.toFixed(1)}{meta.unit}</strong></span></div><div className="large-chart" role="img" aria-label={`${meta.label} ranges from ${min.toFixed(1)} to ${max.toFixed(1)} ${meta.unit}, averaging ${avg.toFixed(1)}`}><ResponsiveContainer width="100%" height={390}><AreaChart data={rows}><defs><linearGradient id="analytics-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={meta.color} stopOpacity={.35}/><stop offset="100%" stopColor={meta.color} stopOpacity={0}/></linearGradient></defs><CartesianGrid vertical={false} strokeDasharray="3 6"/><XAxis dataKey="time" minTickGap={45}/><YAxis unit={meta.unit.trim()}/><Tooltip contentStyle={{borderRadius:10,background:"#0c1821",border:"1px solid #274050"}}/><Area type="monotone" dataKey={metric} stroke={meta.color} fill="url(#analytics-fill)" strokeWidth={2.5} connectNulls={false}/></AreaChart></ResponsiveContainer></div><p className="source-note">Missing points remain gaps. Forecast measurements are model estimates from {query.data.provenance.provider}, fetched {new Date(query.data.provenance.fetched_at).toLocaleString()}.</p></section>
  </div>;
}
