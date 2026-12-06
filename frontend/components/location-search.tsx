"use client";
import { LocateFixed, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Location } from "@/lib/types";
export function LocationSearch({onSelect,autoFocus=false}:{onSelect:(location:Location)=>void;autoFocus?:boolean}) {
  const [query,setQuery]=useState(""); const [results,setResults]=useState<Location[]>([]); const [loading,setLoading]=useState(false); const [error,setError]=useState("");
  useEffect(()=>{ if(query.trim().length<2)return; const timer=setTimeout(async()=>{setLoading(true);setError("");try{setResults(await api.search(query))}catch(e){setError(e instanceof Error?e.message:"Search failed")}finally{setLoading(false)}},350);return()=>clearTimeout(timer)},[query]);
  const gps=()=>{if(!navigator.geolocation){setError("Geolocation is not supported by this browser.");return}setLoading(true);navigator.geolocation.getCurrentPosition(pos=>{onSelect({name:"Current location",latitude:pos.coords.latitude,longitude:pos.coords.longitude,timezone:"auto"});setLoading(false)},err=>{setError(err.code===1?"Location permission was denied. Search manually instead.":"Could not determine your location.");setLoading(false)},{timeout:10000,maximumAge:300000})};
  return <div className="search-wrap"><div className="search-box"><Search/><input autoFocus={autoFocus} value={query} onChange={e=>{setQuery(e.target.value);if(e.target.value.trim().length<2)setResults([])}} placeholder="Search city, region or postal code" aria-label="Search location"/><button type="button" onClick={gps} className="gps" aria-label="Use current location"><LocateFixed/></button></div>
    {loading&&<span className="search-status">Searching…</span>}{error&&<p className="inline-error">{error}</p>}
    {results.length>0&&<div className="results" role="listbox">{results.map((r,i)=><button key={`${r.latitude}-${r.longitude}-${i}`} onClick={()=>{onSelect(r);setQuery("");setResults([])}}><MapPin/><span><strong>{r.name}</strong><small>{[r.admin1,r.country].filter(Boolean).join(", ")}</small></span></button>)}</div>}
  </div>;
}

