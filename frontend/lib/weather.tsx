import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, Sun } from "lucide-react";
export const weatherLabel = (code: number) => code === 0 ? "Clear sky" : code <= 3 ? "Partly cloudy" : code <= 48 ? "Fog" : code <= 67 ? "Rain" : code <= 77 ? "Snow" : code <= 82 ? "Rain showers" : code <= 86 ? "Snow showers" : "Thunderstorm";
export const WeatherIcon = ({code, size=32}:{code:number; size?:number}) => {
  const Icon = code === 0 ? Sun : code <= 3 ? Cloud : code <= 48 ? CloudFog : code <= 67 || (code >= 80 && code <= 82) ? CloudRain : code <= 86 ? CloudSnow : CloudLightning;
  return <Icon size={size} aria-hidden="true" />;
};
