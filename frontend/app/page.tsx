"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Bot, ChartNoAxesCombined, Globe2, Plane, ShieldCheck, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { api } from "@/lib/api";
import { defaultLocation } from "@/lib/store";
import { WeatherIcon, weatherLabel } from "@/lib/weather";
import { Badge } from "@/components/ui";
const WeatherScene=dynamic(()=>import("@/components/weather-scene"),{ssr:false,loading:()=> <div className="scene-fallback day"/>});

export default function LandingPage(){
  const reduced=useReducedMotion()??false;const query=useQuery({queryKey:["landing-weather"],queryFn:()=>api.forecast(defaultLocation,7)});const current=query.data?.current;const code=Number(current?.weather_code??1);const isDay=Number(current?.is_day??1)===1;
  return <div className="landing-page">
    <section className="landing-hero"><div className="hero-scene"><WeatherScene code={code} isDay={isDay} reduced={reduced}/><div className="hero-scene-shade"/></div><motion.div className="landing-copy" initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.7,ease:[.22,1,.36,1]}}><Badge tone="info"><Sparkles/> Intelligence grounded in live weather</Badge><h1>See the atmosphere.<br/><em>Understand what’s next.</em></h1><p>SkySense turns real forecasts into a calm, immersive decision workspace for everyday plans, global travel, and weather-aware action.</p><div className="hero-actions"><Link href="/dashboard" className="primary-link">Explore live weather <ArrowUpRight/></Link><Link href="/globe" className="secondary-link"><Globe2/> Open the 3D Earth</Link></div><div className="trust-row"><span><ShieldCheck/> Source-aware</span><span>•</span><span>No invented measurements</span><span>•</span><span>Works without a paid AI key</span></div></motion.div>
      <motion.aside className="live-preview" initial={{opacity:0,x:28}} animate={{opacity:1,x:0}} transition={{delay:.18,duration:.65}}><header><div><span className="live-pulse"/>Live · {defaultLocation.name}</div><small>{query.data?.provenance.provider??"Connecting…"}</small></header>{current?<><div className="preview-condition"><WeatherIcon code={code} size={42}/><div><strong>{current.temperature_2m}°</strong><span>{weatherLabel(code)}</span></div></div><div className="preview-metrics"><span>Feels like <b>{current.apparent_temperature}°</b></span><span>Humidity <b>{current.relative_humidity_2m}%</b></span><span>Wind <b>{current.wind_speed_10m} km/h</b></span></div></>:<div className="preview-loading">Acquiring atmospheric data…</div>}<Link href="/dashboard">Open full intelligence view <ArrowUpRight/></Link></motion.aside>
    </section>
    <section className="landing-proof"><p>ONE GLOBAL WEATHER WORKSPACE</p><div><strong>16-day</strong><span>forecast horizon where supported</span></div><div><strong>6 formats</strong><span>for auditable data export</span></div><div><strong>0 fabrications</strong><span>when provider fields are missing</span></div></section>
    <section className="feature-narrative"><header><p className="eyebrow">Beyond a forecast</p><h2>Weather intelligence built around decisions.</h2><p>Every module shares one source-aware model—from the atmosphere you see to the recommendations you act on.</p></header><div className="feature-grid">{[
      [Globe2,"Explore globally","Rotate a procedural Earth, move between real locations, and keep every marker grounded in exact coordinates."],
      [Bot,"Ask with context","The Copilot answers practical questions from fresh weather tools and states clearly when deterministic fallback is active."],
      [Plane,"Plan realistically","Compare destinations and activity windows without pretending model estimates are safety guarantees."],
      [ChartNoAxesCombined,"Read the signal","Move from current conditions to hourly patterns, forecast trends, air quality and saved historical ranges."],
    ].map(([Icon,title,copy],index)=><motion.article key={String(title)} initial={{opacity:0,y:18}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.3}} transition={{delay:index*.06}}><span><Icon/></span><h3>{title as string}</h3><p>{copy as string}</p><Link href={index===0?"/globe":index===1?"/assistant":index===2?"/planner":"/analytics"}>Explore module <ArrowUpRight/></Link></motion.article>)}</div></section>
    <section className="landing-cta"><div><p className="eyebrow">Weather-ready starts here</p><h2>Turn uncertainty into a better next move.</h2></div><Link href="/dashboard" className="primary-link">Launch SkySense <ArrowUpRight/></Link></section>
    <footer className="landing-footer"><div><strong>SkySense AI</strong><p>Weather Intelligence for Smarter Decisions</p></div><div><Link href="/about">About</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div><p>Designed and developed by Md. Minhajul Islam · Independent PM Accelerator assessment project.</p></footer>
  </div>;
}
