"use client";

import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { Crosshair, Globe2, MapPinned, MousePointer2, Rotate3D } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { LocationSearch } from "@/components/location-search";
import { Badge, SectionHeading } from "@/components/ui";
import { api } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { WeatherIcon, weatherLabel } from "@/lib/weather";
const EarthScene=dynamic(()=>import("@/components/earth-scene"),{ssr:false,loading:()=> <div className="earth-fallback"><Globe2/></div>});
const WeatherMap=dynamic(()=>import("@/components/weather-map"),{ssr:false,loading:()=> <div className="map scene-fallback"/>});

export default function GlobePage(){const {location,setLocation}=useAppStore();const reduced=useReducedMotion()??false;const weather=useQuery({queryKey:["globe-weather",location.latitude,location.longitude],queryFn:()=>api.forecast(location,3)});const current=weather.data?.current;return <div className="app-page globe-page"><header className="page-intro"><div><p className="eyebrow">Global weather exploration</p><h1>The world,<br/><em>one atmosphere.</em></h1><p>Rotate the globe, zoom toward a real coordinate, or move instantly through location search. No simulated global overlays are presented as measurements.</p></div><div className="globe-search"><LocationSearch onSelect={setLocation}/><span><Crosshair/> {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°</span></div></header><section className="globe-stage"><EarthScene location={location} reduced={reduced}/><div className="globe-instructions"><Badge tone="info"><Rotate3D/> Drag to rotate</Badge><Badge><MousePointer2/> Scroll to zoom</Badge></div><aside className="globe-weather-card"><header><span><MapPinned/> Selected location</span><Badge tone="good">Live</Badge></header><h2>{location.name}</h2><p>{location.admin1??location.country??"Exact coordinate"}</p>{current&&<div><WeatherIcon code={Number(current.weather_code)} size={40}/><strong>{current.temperature_2m}°</strong><span>{weatherLabel(Number(current.weather_code))}</span></div>}<small>{weather.data?.provenance.attribution??"Connecting to provider…"}</small></aside></section><section className="panel globe-fallback-panel"><SectionHeading eyebrow="Accessible 2D alternative" title="Map view" description="The same selected coordinate remains fully accessible without WebGL."/><WeatherMap location={location}/></section></div>}

