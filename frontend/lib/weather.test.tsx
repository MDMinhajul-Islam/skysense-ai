import { describe, expect, it } from "vitest";
import { weatherLabel } from "./weather";

describe("weatherLabel",()=>{
  it.each([
    [0,"Clear sky"],
    [2,"Partly cloudy"],
    [45,"Fog"],
    [61,"Rain"],
    [71,"Snow"],
    [80,"Rain showers"],
    [85,"Snow showers"],
    [95,"Thunderstorm"],
  ])("maps WMO code %i to %s",(code,label)=>{
    expect(weatherLabel(code)).toBe(label);
  });

  it("uses the severe-weather fallback for unknown high codes",()=>{
    expect(weatherLabel(999)).toBe("Thunderstorm");
  });
});
