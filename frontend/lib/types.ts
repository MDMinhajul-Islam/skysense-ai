export type Location = { name: string; latitude: number; longitude: number; country?: string; country_code?: string; admin1?: string; timezone: string };
export type Provenance = { provider: string; data_type: string; fetched_at: string; cached: boolean; attribution: string };
export type Weather = {
  latitude: number; longitude: number; timezone: string; timezone_abbreviation?: string;
  current?: Record<string, number | string | null>;
  current_units?: Record<string, string>;
  hourly?: Record<string, Array<number | string | null>>;
  hourly_units?: Record<string, string>;
  daily?: Record<string, Array<number | string | null>>;
  daily_units?: Record<string, string>;
  provenance: Provenance;
};
export type WeatherRecord = {
  id: string; title: string; location_name: string; country_code?: string; latitude: number; longitude: number;
  timezone: string; start_date: string; end_date: string; status: string; provider: string; data_type: string;
  fetched_at: string; weather_data: Weather; notes?: string; created_at: string; updated_at: string;
};

