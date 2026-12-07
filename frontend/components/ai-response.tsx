import { Activity, Check, CloudSun, Database, Globe2, X } from "lucide-react";
import { Badge } from "./ui";
import type { AIBlock, Evidence } from "../lib/types";

export function BlockCard({block}:{block:AIBlock}){
  if(block.type==="comparison"){
    const rows=(block.data.rows as Array<Record<string,unknown>>)??[];
    return <section className="ai-block"><header><Globe2/><strong>{block.title}</strong></header><div className="comparison-scroll"><table><thead><tr><th>Location</th><th>Timezone</th><th>Local dates</th><th>Min</th><th>Max</th><th>Rain %</th></tr></thead><tbody>{rows.map((row,index)=><tr key={`${String(row.location)}-${index}`}><td>{String(row.location??"Unknown")}</td><td>{String(row.timezone??"—")}</td><td>{Array.isArray(row.dates)?row.dates.join(", "):"Unavailable"}</td><td>{Array.isArray(row.temperature_min)?row.temperature_min.join(", "):"—"}</td><td>{Array.isArray(row.temperature_max)?row.temperature_max.join(", "):"—"}</td><td>{Array.isArray(row.rain_probability)?row.rain_probability.join(", "):"—"}</td></tr>)}</tbody></table></div></section>
  }
  if(block.type==="activity_score"){
    const score=Number(block.data.score??0);const positive=(block.data.favorable_factors as string[])??[];const negative=(block.data.unfavorable_factors as string[])??[];const windows=(block.data.suggested_time_windows as Array<{time:string;score:number}>)??[];
    return <section className="ai-block activity-block"><header><Activity/><strong>{block.title}</strong><Badge tone={score>=70?"good":score>=45?"warn":"info"}>{score}/100</Badge></header><div className="score-meter"><i style={{width:`${score}%`}}/></div><div className="factor-grid"><div>{positive.map(item=><span key={item}><Check/>{item}</span>)}</div><div>{negative.map(item=><span key={item}><X/>{item}</span>)}</div></div>{windows.length>0&&<small>Best available hourly candidates: {windows.map(item=>`${item.time} (${item.score})`).join(" · ")}</small>}</section>
  }
  if(block.type==="packing_checklist"){
    const items=(block.data.items as Array<{item:string;reason:string}>)??[];
    return <section className="ai-block"><header><Check/><strong>{block.title}</strong></header><div className="ai-checklist">{items.map(item=><label key={item.item}><input type="checkbox"/><span><b>{item.item}</b><small>{item.reason}</small></span></label>)}</div></section>
  }
  if(block.type==="travel_itinerary"){
    const guidance=(block.data.guidance as string[])??[];
    return <section className="ai-block"><header><CloudSun/><strong>{block.title}</strong></header><ol>{guidance.map(item=><li key={item}>{item}</li>)}</ol></section>
  }
  if(block.type==="chart") return null;
  const current=(block.data.current as Record<string,unknown>)??{};const daily=(block.data.daily as Record<string,unknown>)??{};
  return <section className="ai-block"><header><CloudSun/><strong>{block.title}</strong></header><div className="weather-facts"><span>Temperature<b>{String(current.temperature_2m??"Unavailable")}</b></span><span>Wind<b>{String(current.wind_speed_10m??"Unavailable")}</b></span><span>Precipitation<b>{String(current.precipitation??"Unavailable")}</b></span><span>Forecast days<b>{Array.isArray(daily.time)?daily.time.length:"Unavailable"}</b></span></div></section>
}

export function EvidenceCards({items}:{items:Evidence[]}){if(!items.length)return null;return <details className="evidence-panel"><summary><Database/> Evidence used ({items.length})</summary><div>{items.slice(0,12).map(item=><article key={item.id}><span>{item.location} · {item.measurement.replaceAll("_"," ")}</span><strong>{String(item.value??"Unavailable")} {item.unit}</strong><small>{item.provider} · {item.data_type} · {item.timestamp??"current"}{item.cached?" · cached":""}</small></article>)}</div></details>}
