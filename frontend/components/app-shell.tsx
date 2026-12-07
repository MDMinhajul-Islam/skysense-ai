"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bot, ChartNoAxesCombined, ChevronLeft, Database, Globe2, Info, LayoutDashboard, Menu, Moon, Plane, Search, Sun, UserRound, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { LocationSearch } from "./location-search";
import { Badge } from "./ui";
import { BrandMark } from "./brand-mark";

const navigation=[
  ["/dashboard","Today",LayoutDashboard],["/globe","Explore",Globe2],
  ["/analytics","Forecast",ChartNoAxesCombined],["/planner","Planner",Plane],
  ["/records","Records",Database],["/assistant","Copilot",Bot],["/about","About",Info],
] as const;

function Brand({compact=false}:{compact?:boolean}){return <Link href="/" className="brand" aria-label="SkySense AI home"><span className="brand-mark"><BrandMark/></span>{!compact&&<span>SkySense <b>AI</b></span>}</Link>}
function MarketingHeader(){return <header className="marketing-header"><Brand/><nav aria-label="Landing navigation"><Link href="/dashboard">Live weather</Link><Link href="/globe">Explore Earth</Link><Link href="/planner">Plan a trip</Link></nav><Link href="/dashboard" className="header-cta">Open dashboard</Link></header>}

export function AppShell({children}:{children:React.ReactNode}){
  const path=usePathname();
  const router=useRouter();
  const landing=path==="/";
  const {location,setLocation,unit,setUnit,theme,setTheme,reducedMotion,setReducedMotion,sidebarCollapsed,toggleSidebar}=useAppStore();
  const [online,setOnline]=useState(true);
  const [searchOpen,setSearchOpen]=useState(false);
  const [mobileOpen,setMobileOpen]=useState(false);

  useEffect(()=>{
    const yes=()=>setOnline(true),no=()=>setOnline(false),sync=()=>setOnline(navigator.onLine);
    queueMicrotask(sync);
    addEventListener("online",yes);addEventListener("offline",no);
    if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js");
    return()=>{removeEventListener("online",yes);removeEventListener("offline",no)};
  },[]);
  useEffect(()=>{
    const media=matchMedia("(prefers-color-scheme: dark)");
    const apply=()=>{const resolved=theme==="system"?(media.matches?"dark":"light"):theme;document.documentElement.dataset.theme=resolved;document.documentElement.dataset.motion=reducedMotion?"reduced":"full"};
    apply();media.addEventListener("change",apply);return()=>media.removeEventListener("change",apply);
  },[theme,reducedMotion]);
  useEffect(()=>{
    const keys=(event:KeyboardEvent)=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();setSearchOpen(true)}
      if(event.key==="Escape"){setSearchOpen(false);setMobileOpen(false)}
    };
    addEventListener("keydown",keys);return()=>removeEventListener("keydown",keys);
  },[]);

  if(landing)return <><a className="skip-link" href="#main-content">Skip to content</a><MarketingHeader/><main id="main-content" className="marketing-main">{children}</main></>;
  return <div className={`product-shell ${sidebarCollapsed?"collapsed":""} ${mobileOpen?"mobile-open":""}`}><a className="skip-link" href="#main-content">Skip to content</a>
    {mobileOpen&&<button className="mobile-drawer-backdrop" onClick={()=>setMobileOpen(false)} aria-label="Close navigation"/>}
    <aside className="product-sidebar">
      <div className="sidebar-brand"><Brand compact={sidebarCollapsed}/><button onClick={toggleSidebar} aria-label={sidebarCollapsed?"Expand sidebar":"Collapse sidebar"}><ChevronLeft/></button></div>
      <nav aria-label="Primary navigation">{navigation.map(([href,label,Icon])=><Link key={href} href={href} className={path===href?"active":""} onClick={()=>setMobileOpen(false)}><Icon/><span>{label}</span></Link>)}</nav>
      <div className="sidebar-footer"><Badge tone={online?"good":"warn"}>{online?"Systems live":"Offline shell"}</Badge>{!sidebarCollapsed&&<p>Weather data by Open-Meteo<br/><strong>Md. Minhajul Islam</strong></p>}</div>
    </aside>
    <div className="product-main">
      <header className="product-topbar">
        <div className="mobile-brand"><Brand compact/><button onClick={()=>setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen}><Menu/></button></div>
        <button className="command-trigger" onClick={()=>setSearchOpen(true)} aria-keyshortcuts="Control+K Meta+K"><Search/><span>Search any location</span><kbd>Ctrl + K</kbd></button>
        <button className="location-chip" onClick={()=>setSearchOpen(true)}><span>{location.name}</span><small>{location.country??`${location.latitude.toFixed(2)}°`}</small></button>
        <div className="top-actions"><div className="unit-switch" aria-label="Measurement units"><button aria-pressed={unit==="metric"} className={unit==="metric"?"active":""} onClick={()=>setUnit("metric")}>°C</button><button aria-pressed={unit==="imperial"} className={unit==="imperial"?"active":""} onClick={()=>setUnit("imperial")}>°F</button></div><button className="icon-button" onClick={()=>setTheme(theme==="dark"?"light":"dark")} aria-label={`Use ${theme==="dark"?"light":"dark"} theme`}>{theme==="dark"?<Sun/>:<Moon/>}</button><details className="top-menu profile"><summary aria-label="Preferences"><UserRound/></summary><div className="preference-menu"><Badge>Guest workspace</Badge><p>Appearance and units are saved in this browser.</p><fieldset><legend>Theme</legend>{(["system","light","dark"] as const).map(value=><button key={value} className={theme===value?"active":""} onClick={()=>setTheme(value)} aria-pressed={theme===value}>{value}</button>)}</fieldset><label><input type="checkbox" checked={reducedMotion} onChange={event=>setReducedMotion(event.target.checked)}/> Reduce motion</label></div></details></div>
      </header>
      <motion.main id="main-content" key={path} className="route-main" initial={reducedMotion?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:reducedMotion?0:.22,ease:[.22,1,.36,1]}}>{children}</motion.main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.slice(0,5).map(([href,label,Icon])=><Link key={href} href={href} className={path===href?"active":""}><Icon/><span>{label}</span></Link>)}</nav>
    <AnimatePresence>{searchOpen&&<motion.div className="command-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSearchOpen(false)}><motion.section role="dialog" aria-modal="true" aria-label="Global location search" initial={{opacity:0,y:-20,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-10}} onClick={event=>event.stopPropagation()}><header><div><p className="eyebrow">Global location switcher</p><h2>Where should we look?</h2></div><button onClick={()=>setSearchOpen(false)} aria-label="Close search"><X/></button></header><LocationSearch autoFocus onSelect={next=>{setLocation(next);setSearchOpen(false);router.push("/dashboard")}}/><p className="command-hint">Search by city, region, postal code or use your current coordinates.</p></motion.section></motion.div>}</AnimatePresence>
  </div>;
}
