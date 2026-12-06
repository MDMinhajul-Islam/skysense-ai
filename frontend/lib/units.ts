export type UnitSystem="metric"|"imperial";

export function convertTemperature(value:number,unit:UnitSystem):number{
  return unit==="imperial"?value*9/5+32:value;
}

export function convertWindSpeed(value:number,unit:UnitSystem):number{
  return unit==="imperial"?value*0.621371:value;
}

export function formatTemperature(value:unknown,unit:UnitSystem,digits=0):string{
  if(typeof value!=="number"||!Number.isFinite(value))return "—";
  return `${convertTemperature(value,unit).toFixed(digits)}°`;
}

export function formatWindSpeed(value:unknown,unit:UnitSystem,digits=0):string{
  if(typeof value!=="number"||!Number.isFinite(value))return "Unavailable";
  return `${convertWindSpeed(value,unit).toFixed(digits)} ${unit==="imperial"?"mph":"km/h"}`;
}
