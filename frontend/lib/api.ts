import type { AIResponse, AIStatus, AIStreamEvent, Conversation, ConversationSummary, Location, Weather, WeatherRecord } from "./types";
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export function guestId(): string {
  if (typeof window === "undefined") return "server-guest";
  let id = localStorage.getItem("skysense_guest_id");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("skysense_guest_id", id); }
  return id;
}
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("skysense_token") : null;
  const response = await fetch(`${API}${path}`, { ...init, headers: { "Content-Type": "application/json", "X-Guest-ID": guestId(), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init?.headers } });
  if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.detail ?? `Request failed (${response.status})`); }
  return response.status === 204 ? (undefined as T) : response.json();
}
function authHeaders(contentType=true):Record<string,string>{
  const token=typeof window!=="undefined"?localStorage.getItem("skysense_token"):null;
  return {...(contentType?{"Content-Type":"application/json"}:{}),"X-Guest-ID":guestId(),...(token?{Authorization:`Bearer ${token}`}:{})};
}
async function download(path:string):Promise<{blob:Blob;filename:string}>{
  const token=typeof window!=="undefined"?localStorage.getItem("skysense_token"):null;
  const response=await fetch(`${API}${path}`,{headers:{"X-Guest-ID":guestId(),...(token?{Authorization:`Bearer ${token}`}:{})}});
  if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.detail??`Download failed (${response.status})`)}
  const disposition=response.headers.get("Content-Disposition")??"";
  const filename=disposition.match(/filename="?([^";]+)"?/i)?.[1]??"skysense-export";
  return {blob:await response.blob(),filename};
}
export const api = {
  search: (q: string) => request<Location[]>(`/locations/search?q=${encodeURIComponent(q)}`),
  forecast: (location: Location, days = 7) => request<Weather>(`/weather/forecast?latitude=${location.latitude}&longitude=${location.longitude}&days=${days}`),
  airQuality: (location: Location) => request<Weather>(`/weather/air-quality?latitude=${location.latitude}&longitude=${location.longitude}`),
  records: (options: {page?:number;pageSize?:number;search?:string;sort?:string}={}) => {
    const params=new URLSearchParams({page:String(options.page??1),page_size:String(options.pageSize??10),sort:options.sort??"-created_at"});
    if(options.search)params.set("search",options.search);
    return request<{items: WeatherRecord[]; total: number;page:number;page_size:number}>(`/records?${params}`);
  },
  createRecord: (body: {location: Location; start_date: string; end_date: string; title?: string;notes?:string}) => request<WeatherRecord>("/records", {method:"POST", body: JSON.stringify(body)}),
  updateRecord: (id: string, body: object) => request<WeatherRecord>(`/records/${id}`, {method:"PUT", body:JSON.stringify(body)}),
  deleteRecord: (id: string) => request<void>(`/records/${id}`, {method:"DELETE"}),
  copilot: (question: string, location: Location) => request<{answer:string; mode:string; limitations:string}>("/assistant", {method:"POST", body:JSON.stringify({question, location})}),
  activity: (location: Location, activity="walking") => request<{score:number;rating:string;favorable_factors:string[];unfavorable_factors:string[];disclaimer:string}>(`/activities/recommendation?latitude=${location.latitude}&longitude=${location.longitude}&activity=${encodeURIComponent(activity)}`),
  downloadRecord: (id:string,format:string)=>download(`/records/${id}/export?format=${encodeURIComponent(format)}`),
  aiStatus:()=>request<AIStatus>("/ai/status"),
  conversations:()=>request<ConversationSummary[]>("/conversations"),
  conversation:(id:string)=>request<Conversation>(`/conversations/${id}`),
  createConversation:(title="New weather conversation")=>request<Conversation>("/conversations",{method:"POST",body:JSON.stringify({title})}),
  deleteConversation:(id:string)=>request<void>(`/conversations/${id}`,{method:"DELETE"}),
  cancelRun:(id:string)=>request<{status:string}>(`/ai/runs/${id}`,{method:"DELETE"}),
  streamAI:async(body:{question:string;conversation_id?:string;locations:Location[];start_date?:string;end_date?:string;activity?:string;preferences?:Record<string,string|number|boolean>;language?:string},signal:AbortSignal,onEvent:(event:AIStreamEvent)=>void):Promise<AIResponse>=>{
    const response=await fetch(`${API}/ai/stream`,{method:"POST",headers:authHeaders(),body:JSON.stringify(body),signal});
    if(!response.ok||!response.body){const error=await response.json().catch(()=>({}));throw new Error(error.detail??`AI stream failed (${response.status})`)}
    const reader=response.body.getReader();const decoder=new TextDecoder();let buffer="";let completed:AIResponse|undefined;
    while(true){const {done,value}=await reader.read();buffer+=decoder.decode(value??new Uint8Array(),{stream:!done});const frames=buffer.split("\n\n");buffer=frames.pop()??"";for(const frame of frames){let event="message";let data="";for(const line of frame.split("\n")){if(line.startsWith("event:"))event=line.slice(6).trim();if(line.startsWith("data:"))data+=line.slice(5).trim()}if(data){const parsed=JSON.parse(data) as Record<string,unknown>;onEvent({event,data:parsed});if(event==="complete")completed=parsed as AIResponse}}if(done)break}
    if(!completed)throw new Error(signal.aborted?"Generation stopped":"The AI stream ended before completion");return completed;
  },
};

