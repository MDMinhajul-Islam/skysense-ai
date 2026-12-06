import { describe, expect, it } from "vitest";
import { convertTemperature, convertWindSpeed, formatTemperature, formatWindSpeed } from "./units";

describe("unit conversions",()=>{
  it("converts Celsius to Fahrenheit",()=>{
    expect(convertTemperature(0,"imperial")).toBe(32);
    expect(convertTemperature(100,"imperial")).toBe(212);
    expect(convertTemperature(20,"metric")).toBe(20);
  });

  it("converts kilometres per hour to miles per hour",()=>{
    expect(convertWindSpeed(10,"imperial")).toBeCloseTo(6.21371,5);
    expect(convertWindSpeed(10,"metric")).toBe(10);
  });

  it("formats missing and finite measurements honestly",()=>{
    expect(formatTemperature(null,"metric")).toBe("—");
    expect(formatTemperature(20,"imperial")).toBe("68°");
    expect(formatWindSpeed(undefined,"metric")).toBe("Unavailable");
    expect(formatWindSpeed(10,"imperial",1)).toBe("6.2 mph");
  });
});
