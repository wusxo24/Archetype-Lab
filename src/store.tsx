import { createContext, useContext } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { awardChanges, blankLab, type Lab } from "./domain";

export interface Snapshot {lab:Lab; revision:number}
export type Mode = "sites"|"supabase"|"local"|"demo";
const config = {url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_ANON_KEY};
export const supabase:SupabaseClient|null = config.url && config.key ? (await import("@supabase/supabase-js")).createClient(config.url,config.key) : null;
export const actualMode:Mode = supabase ? "supabase" : import.meta.env.DEV || import.meta.env.VITE_LOCAL_ONLY === "true" ? "local" : "sites";
const localKey = "archetype-lab-v2";
const demoKey = localKey + "-demo";
export function localLoad(demo=false):Snapshot|null {
  try {
    const value = localStorage.getItem(demo?demoKey:localKey);
    return value ? JSON.parse(value) : null;
  } catch { return null; }
}
async function sitesApi(method:string,data?:unknown):Promise<Snapshot> {
  const response = await fetch("/api/rpg",{method,headers:{"Content-Type":"application/json"},body:data ? JSON.stringify(data) : undefined,cache:"no-store"});
  const result = await response.json().catch(()=>null);
  if (!response.ok || !result?.lab) throw new Error(result?.error || "Chưa kết nối được với kho Archetype Lab. Hãy thử lại.");
  return result;
}
async function getSupabaseUser() {
  const {data,error} = await supabase!.auth.getUser();
  if (error || !data.user) throw new Error("Đăng nhập để mở hồ sơ riêng của bạn.");
  return data.user.id;
}
export async function loadSnapshot(mode:Mode):Promise<Snapshot> {
  if (mode==="sites") return sitesApi("GET");
  if (mode==="supabase") {
    const owner = await getSupabaseUser();
    const {data,error} = await supabase!.from("archetype_workspaces").select("lab,revision").eq("owner",owner).maybeSingle();
    if(error) throw new Error("Chưa mở được kho dữ liệu Supabase.");
    return data ? data as Snapshot : {lab:blankLab(),revision:0};
  }
  return localLoad(mode==="demo") ?? {lab:blankLab(),revision:0};
}
export async function writeSnapshot(mode:Mode,previous:Snapshot,next:Lab):Promise<Snapshot> {
  if (mode==="sites") return sitesApi("PUT",{revision:previous.revision,lab:next});
  const updated = {lab:await awardChanges(previous.lab,next),revision:previous.revision+1};
  if (mode==="supabase") {
    const owner = await getSupabaseUser();
    const table = supabase!.from("archetype_workspaces");
    const result = previous.revision ? await table.update(updated).eq("owner",owner).eq("revision",previous.revision).select("revision").maybeSingle()
      : await table.insert({...updated,owner}).select("revision").single();
    if (result.error || !result.data) throw new Error("Không lưu được. Hãy tải lại nếu bạn vừa thay đổi dữ liệu ở thiết bị khác.");
  } else {
    const key = mode==="demo" ? demoKey : localKey;
    if (localLoad(mode==="demo")?.revision !== undefined && localLoad(mode==="demo")?.revision!==previous.revision) throw new Error("Dữ liệu vừa được cập nhật ở tab khác. Hãy tải lại trang.");
    localStorage.setItem(key,JSON.stringify(updated));
  }
  return updated;
}
export async function resetSnapshot(mode:Mode,revision:number):Promise<Snapshot> {
  if(mode==="sites") return sitesApi("DELETE",{revision});
  if(mode==="supabase") {
    const owner = await getSupabaseUser();
    const result = await supabase!.from("archetype_workspaces").delete().eq("owner",owner).eq("revision",revision).select("revision");
    if(result.error || (revision && !result.data?.length)) throw new Error("Không xóa được. Hãy tải lại và thử lại.");
  } else localStorage.removeItem(mode==="demo"?demoKey:localKey);
  return {lab:blankLab(),revision:0};
}
export const goto = (route:string) => { location.hash = route };
export function routeTo(name:string, params:Record<string,string> = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([,value])=>value));
  return name + (query.size ? "?" + query : "");
}
export const LabContext=createContext<{
  lab:Lab;busy:boolean;demo:boolean;mode:Mode;
  save:(next:Lab,message?:string)=>Promise<boolean>;
  capture:(profileId?:string,after?:string)=>void; toggleDemo:()=>void;
  erase:()=>Promise<void>;
}>({lab:blankLab(),busy:false,demo:false,mode:"local",save:async()=>false,capture:()=>{},toggleDemo:()=>{},erase:async()=>{}});
export const useLab=()=>useContext(LabContext);
