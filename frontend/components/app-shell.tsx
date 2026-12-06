"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Bot, ChartNoAxesCombined, ChevronLeft, CloudSun, Database, Globe2, Info, LayoutDashboard, Menu, Moon, Plane, Search, Settings2, Sun, UserRound, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { LocationSearch } from "./location-search";
import { Badge } from "./ui";

const navigation=[
  ["/dashboard","Weather",LayoutDashboard],["/globe","Earth",Globe2],
  ["/analytics","Analytics",ChartNoAxesCombined],["/planner","Planner",Plane],
  ["/records","Records",Database],["/assistant","Copilot",Bot],["/about","About",Info],
] as const;

function Brand({compact=false}:{compact?:boolean}){return <Link href="/" className="brand" aria-label="SkySense AI home"><span className="brand-mark"><CloudSun/></span>{!compact&&<span>SkySense <b>AI</b></span>}</Link>}
function MarketingHeader(){return <header className="marketing-header"><Brand/><nav aria-label="Landing navigation"><Link href="/dashboard">Live weather</Link><Link href="/globe">Explore Earth</Link><Link href="/planner">Plan a trip</Link></nav><Link href="/dashboard" className="header-cta">Open dashboard</Link></header>}

export function AppShell({children}:{children:React.ReactNode}){
  const path=usePathname();
  const router=useRouter();
  const landing=path==="/";
  const {location,setLocation,unit,setUnit,sidebarCollapsed,toggleSidebar}=useAppStore();
  const [dark,setDark]=useState(true);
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
  useEffect(()=>{document.documentElement.dataset.theme=dark?"dark":"light"},[dark]);
  useEffect(()=>{
    const keys=(event:KeyboardEvent)=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();setSearchOpen(true)}
      if(event.key==="Escape"){setSearchOpen(false);setMobileOpen(false)}
    };
    addEventListener("keydown",keys);return()=>removeEventListener("keydown",keys);
  },[]);

  if(landing)return <><MarketingHeader/><main className="marketing-main">{children}</main></>;
  return <div className={`product-shell ${sidebarCollapsed?"collapsed":""} ${mobileOpen?"mobile-open":""}`}>
    {mobileOpen&&<button className="mobile-drawer-backdrop" onClick={()=>setMobileOpen(false)} aria-label="Close navigation"/>}
    <aside className="product-sidebar">
      <div className="sidebar-brand"><Brand compact={sidebarCollapsed}/><button onClick={toggleSidebar} aria-label={sidebarCollapsed?"Expand sidebar":"Collapse sidebar"}><ChevronLeft/></button></div>
      <nav aria-label="Primary navigation">{navigation.map(([href,label,Icon])=><Link key={href} href={href} className={path===href?"active":""} onClick={()=>setMobileOpen(false)}><Icon/><span>{label}</span></Link>)}</nav>
      <div className="sidebar-footer"><Badge tone={online?"good":"warn"}>{online?"Systems live":"Offline shell"}</Badge>{!sidebarCollapsed&&<p>Weather data by Open-Meteo<br/><strong>Md. Minhajul Islam</strong></p>}</div>
    </aside>
    <div className="product-main">
      <header className="product-topbar">
        <div className="mobile-brand"><Brand compact/><button onClick={()=>setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen}><Menu/></button></div>
        <button className="command-trigger" onClick={()=>setSearchOpen(true)}><Search/><span>Search any location</span><kbd>Ctrl K</kbd></button>
        <button className="location-chip" onClick={()=>setSearchOpen(true)}><span>{location.name}</span><small>{location.country??`${location.latitude.toFixed(2)}°`}</small></button>
        <div className="top-actions"><div className="unit-switch" aria-label="Temperature unit"><button aria-pressed={unit==="metric"} className={unit==="metric"?"active":""} onClick={()=>setUnit("metric")}>°C</button><button aria-pressed={unit==="imperial"} className={unit==="imperial"?"active":""} onClick={()=>setUnit("imperial")}>°F</button></div><button className="icon-button" onClick={()=>setDark(value=>!value)} aria-label="Toggle color theme">{dark?<Sun/>:<Moon/>}</button><details className="top-menu"><summary aria-label="Notifications"><Bell/></summary><div><strong>Weather notifications</strong><p>No unread threshold alerts.</p></div></details><details className="top-menu profile"><summary aria-label="Profile menu"><UserRound/></summary><div><Badge>Guest mode</Badge><p>Guest records stay isolated in this browser.</p><Link href="/about"><Settings2/> Product settings</Link></div></details></div>
      </header>
      <motion.main key={path} className="route-main" initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:.28,ease:[.22,1,.36,1]}}>{children}</motion.main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.slice(0,5).map(([href,label,Icon])=><Link key={href} href={href} className={path===href?"active":""}><Icon/><span>{label}</span></Link>)}</nav>
    <AnimatePresence>{searchOpen&&<motion.div className="command-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSearchOpen(false)}><motion.section role="dialog" aria-modal="true" aria-label="Global location search" initial={{opacity:0,y:-20,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-10}} onClick={event=>event.stopPropagation()}><header><div><p className="eyebrow">Global location switcher</p><h2>Where should we look?</h2></div><button onClick={()=>setSearchOpen(false)} aria-label="Close search"><X/></button></header><LocationSearch autoFocus onSelect={next=>{setLocation(next);setSearchOpen(false);router.push("/dashboard")}}/><p className="command-hint">Search by city, region, postal code or use your current coordinates.</p></motion.section></motion.div>}</AnimatePresence>
  </div>;
}
