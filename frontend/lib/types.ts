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

export type Evidence = {
  id:string;location:string;latitude:number;longitude:number;provider:string;timestamp?:string;
  retrieved_at:string;measurement:string;value:number|string|null;unit:string;data_type:string;cached:boolean;
};
export type AIBlock = {type:"weather_summary"|"comparison"|"activity_score"|"travel_itinerary"|"packing_checklist"|"chart"|"clarification"|"error";title:string;data:Record<string,unknown>};
export type AIResponse = {
  request_id:string;conversation_id:string;message_id:string;mode:"llm_grounded"|"deterministic_fallback"|"provider_unavailable"|"unsupported";
  answer:string;language:string;resolved_dates:Record<string,string>;blocks:AIBlock[];evidence:Evidence[];
  tools:Array<{name:string;status:string;duration_ms:number;error?:string}>;provider?:string;model?:string;
  usage:{input_tokens?:number;output_tokens?:number;total_tokens?:number;estimated_cost_usd?:number};limitations:string;grounding_valid:boolean;
};
export type ConversationSummary={id:string;title:string;summary?:string;updated_at:string};
export type Conversation={id:string;title:string;summary?:string;recent_context:Record<string,unknown>;created_at:string;updated_at:string;messages:Array<{id:string;role:"user"|"assistant";content:string;mode?:string;structured_content?:{blocks?:AIBlock[];resolved_dates?:Record<string,string>};created_at:string}>};
export type AIStatus={enabled:boolean;provider:string;model?:string;streaming:boolean;provider_token_streaming:boolean;tool_calling:boolean;structured_outputs:boolean;fallback_configured:boolean;deterministic_fallback:boolean;disclosure:string};
export type AIStreamEvent={event:string;data:Record<string,unknown>};

