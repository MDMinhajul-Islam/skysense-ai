"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CloudSun, Database, Info, LayoutDashboard, MessageCircle, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
const links = [["/", "Dashboard", LayoutDashboard], ["/records", "Records", Database], ["/assistant", "Copilot", MessageCircle], ["/about", "About", Info]] as const;
export function AppShell({children}:{children:React.ReactNode}) {
  const path = usePathname(); const [dark,setDark] = useState(true); const [online,setOnline] = useState(true);
  useEffect(()=>{ const yes=()=>setOnline(true), no=()=>setOnline(false); addEventListener("online",yes);addEventListener("offline",no); if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js"); return()=>{removeEventListener("online",yes);removeEventListener("offline",no)};},[]);
  useEffect(()=>{ document.documentElement.dataset.theme=dark?"dark":"light"; },[dark]);
  return <div className="app-shell">
    <aside className="sidebar"><Link href="/" className="brand"><span className="brand-mark"><CloudSun/></span><span>SkySense <b>AI</b></span></Link><p className="eyebrow">Weather intelligence</p>
      <nav aria-label="Main navigation">{links.map(([href,label,Icon])=><Link key={href} href={href} className={path===href?"active":""}><Icon size={19}/><span>{label}</span></Link>)}</nav>
      <div className="sidebar-foot"><span className={`online ${online?"":"offline"}`}>{online?"Live services":"Offline shell"}</span><p>Built by<br/><strong>Md. Minhajul Islam</strong></p></div>
    </aside>
    <div className="main"><header className="topbar"><div><span className={`online ${online?"":"offline"}`}>{online?"Connected":"Offline"}</span></div><button className="icon-button" onClick={()=>setDark(v=>!v)} aria-label="Toggle color theme">{dark?<Sun/>:<Moon/>}</button></header><main>{children}</main></div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{links.map(([href,label,Icon])=><Link key={href} href={href} className={path===href?"active":""}><Icon/><span>{label}</span></Link>)}</nav>
  </div>;
}

