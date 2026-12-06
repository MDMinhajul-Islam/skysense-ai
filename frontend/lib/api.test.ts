import { afterEach, describe, expect, it, vi } from "vitest";
import { api, guestId } from "./api";

const storage=new Map<string,string>();
const localStorageMock={
  getItem:(key:string)=>storage.get(key)??null,
  setItem:(key:string,value:string)=>storage.set(key,value),
  removeItem:(key:string)=>storage.delete(key),
  clear:()=>storage.clear(),
};

afterEach(()=>{storage.clear();vi.unstubAllGlobals();vi.restoreAllMocks()});

describe("API client identity and downloads",()=>{
  it("creates and reuses a browser guest UUID",()=>{
    vi.stubGlobal("window",{});
    vi.stubGlobal("localStorage",localStorageMock);
    vi.stubGlobal("crypto",{randomUUID:()=>"11111111-1111-4111-8111-111111111111"});
    expect(guestId()).toBe("11111111-1111-4111-8111-111111111111");
    expect(guestId()).toBe("11111111-1111-4111-8111-111111111111");
  });

  it("sends guest identity when downloading protected exports",async()=>{
    vi.stubGlobal("window",{});
    storage.set("skysense_guest_id","22222222-2222-4222-8222-222222222222");
    vi.stubGlobal("localStorage",localStorageMock);
    const fetchMock=vi.fn().mockResolvedValue(new Response("a,b\n1,2",{status:200,headers:{"Content-Disposition":'attachment; filename="audit.csv"'}}));
    vi.stubGlobal("fetch",fetchMock);
    const result=await api.downloadRecord("record-id","csv");
    expect(result.filename).toBe("audit.csv");
    expect(await result.blob.text()).toContain("a,b");
    expect(fetchMock.mock.calls[0][1].headers["X-Guest-ID"]).toBe("22222222-2222-4222-8222-222222222222");
  });

  it("surfaces structured API errors",async()=>{
    vi.stubGlobal("window",{});
    storage.set("skysense_guest_id","33333333-3333-4333-8333-333333333333");
    vi.stubGlobal("localStorage",localStorageMock);
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify({detail:"Provider unavailable"}),{status:502,headers:{"Content-Type":"application/json"}})));
    await expect(api.forecast({name:"Test",latitude:0,longitude:0,timezone:"UTC"})).rejects.toThrow("Provider unavailable");
  });
});
