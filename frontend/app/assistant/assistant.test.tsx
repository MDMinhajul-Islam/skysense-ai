import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BlockCard, EvidenceCards } from "../../components/ai-response";

describe("structured Copilot rendering",()=>{
  it("renders comparison rows as a native table",()=>{
    const html=renderToStaticMarkup(<BlockCard block={{type:"comparison",title:"Comparison",data:{rows:[{location:"Dhaka",timezone:"Asia/Dhaka",dates:["2026-12-08"],temperature_min:[18],temperature_max:[27],rain_probability:[20]}]}}}/>);
    expect(html).toContain("<table>");expect(html).toContain("Dhaka");expect(html).toContain("Asia/Dhaka");
  });

  it("renders deterministic activity factors and score",()=>{
    const html=renderToStaticMarkup(<BlockCard block={{type:"activity_score",title:"Cycling suitability",data:{score:74,favorable_factors:["Manageable wind"],unfavorable_factors:["Elevated rain probability"],suggested_time_windows:[{time:"2026-12-08T09:00",score:82}]}}}/>);
    expect(html).toContain("74/100");expect(html).toContain("Manageable wind");expect(html).toContain("2026-12-08T09:00");
  });

  it("renders evidence provenance and cache state",()=>{
    const html=renderToStaticMarkup(<EvidenceCards items={[{id:"e1",location:"Dhaka",latitude:23.81,longitude:90.41,provider:"Open-Meteo",timestamp:"2026-12-08T09:00",retrieved_at:"2026-12-08T08:00Z",measurement:"temperature_2m",value:24,unit:"°C",data_type:"forecast",cached:true}]}/>);
    expect(html).toContain("Open-Meteo");expect(html).toContain("24");expect(html).toContain("cached");
  });
});
