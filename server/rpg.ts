import {
  type Lab, type Profile, type Observation, type Framework, type Analysis, type Award, type Practice,
  analysisProblem, awardChanges, blankLab, colors, contexts, frameworks, keys, now, SELF, sources, today,
} from "../src/domain";

interface Stmt {
  bind(...values:unknown[]):Stmt;
  all<T>():Promise<{results:T[]}>;
  first<T>():Promise<T|null>;
}
interface Database {
  prepare(sql:string):Stmt;
  batch<T=Record<string,unknown>>(items:Stmt[]):Promise<{results:T[]}[]>;
}
interface Env { DB?:Database }
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});
const fail=(error:string,status=400)=>json({error},status);
const records = {
  profiles:{table:"rpg_profiles",refs:{}},
  observations:{table:"rpg_observations",refs:{profile_id:"profileId",journal_id:"id"}},
  evidence:{table:"rpg_evidence",refs:{observation_id:"observationId"}},
  investigations:{table:"rpg_investigations",refs:{profile_id:"profileId",framework_id:"framework"}},
  hypotheses:{table:"rpg_hypotheses",refs:{profile_id:"profileId",investigation_id:"investigationId",framework_id:"framework"}},
  revisions:{table:"rpg_hypothesis_revisions",refs:{hypothesis_id:"hypothesisId"}},
  analyses:{table:"rpg_analyses",refs:{profile_id:"profileId",investigation_id:"investigationId",framework_id:"framework",hypothesis_id:"hypothesisId",compare_id:"compareId"}},
  awards:{table:"rpg_xp_transactions",refs:{}},
  practice:{table:"rpg_practice",refs:{}},
} as const;
const ordered = ["profiles","observations","evidence","investigations","hypotheses","revisions","analyses","awards","practice"] as const;

function str(v:unknown,max:number):v is string {return typeof v==="string" && v.length<=max;}
function id(v:unknown):v is string {return typeof v==="string" && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(v);}
function date(v:unknown):v is string {return str(v,40) && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v));}
function ids(v:unknown):v is string[] {return Array.isArray(v) && v.length<=80 && v.every(id) && new Set(v).size===v.length;}
function validFields(v:unknown,limit:number,max:number) {
  return typeof v==="object" && v!==null && !Array.isArray(v) && Object.entries(v).length<=limit &&
    Object.entries(v).every(([key,value])=>!!key && key.length<=80 && str(value,max));
}
function validate(lab:Lab) {
  if(!lab || keys.some(key=>!Array.isArray(lab[key]) || lab[key].length>4500 || new Set(lab[key].map(x=>x?.id)).size!==lab[key].length || lab[key].some(x=>!x || !id(x.id)))) return false;
  if(!lab.profiles.some(p=>p.id===SELF)) return false;
  const profiles=new Set(lab.profiles.map(p=>p.id));
  if(lab.profiles.some(p=>!str(p.name,70)||!p.name.trim()||!str(p.relationship,80)||!colors.includes(p.color)||!str(p.portrait,32)||!date(p.created)||!date(p.updated)||!validFields(p.info,80,200)|| (p.frame!==undefined&&!str(p.frame,30)))) return false;
  const obs=new Map(lab.observations.map(o=>[o.id,o]));
  if(lab.observations.some(o=>!str(o.text,12000)||!o.text.trim()||(o.profileId!==""&&!profiles.has(o.profileId))||!str(o.context,90)||!str(o.source,90)||!date(o.when)||!date(o.created)||!date(o.updated)||typeof o.archived!=="boolean"||(o.legacy!==undefined&&!validFields(o.legacy,9,3500)))) return false;
  if(lab.evidence.some(e=>!obs.has(e.observationId)||!str(e.quote,1600)||!e.quote.trim()||!obs.get(e.observationId)!.text.includes(e.quote)||!date(e.created))) return false;
  const investigations=new Map(lab.investigations.map(i=>[i.id,i]));
  if(lab.investigations.some(i=>!profiles.has(i.profileId)||!frameworks.includes(i.framework)||!str(i.question,400)||!i.question.trim()||!str(i.unresolved,1200)||!Number.isInteger(i.status)||i.status<0||i.status>5||typeof i.paused!=="boolean"||!date(i.created)||!date(i.updated))) return false;
  const hs=new Set(lab.hypotheses.map(h=>h.id));
  const current=new Set<string>();
  for(const h of lab.hypotheses) {
    const scope=h.profileId+"|"+h.framework;
    const inv=investigations.get(h.investigationId);
    if(!profiles.has(h.profileId)||!frameworks.includes(h.framework)||!str(h.label,100)||!h.label.trim()||!date(h.created)||!date(h.updated)||
        (h.investigationId!==""&&(!inv||inv.profileId!==h.profileId||inv.framework!==h.framework))||!validFields(h.fields,40,180)||typeof h.current!=="boolean"||(h.current&&current.has(scope))) return false;
    if(h.current)current.add(scope);
  }
  if(lab.revisions.some(r=>!hs.has(r.hypothesisId)||!str(r.label,100)||!r.label.trim()||!validFields(r.fields,40,180)||!date(r.created)||typeof r.current!=="boolean")) return false;
  if(lab.analyses.some(a=>!ids(a.observationIds)||!ids(a.evidenceIds)||!date(a.created)||!date(a.updated)||!str(a.concept,140)||!str(a.reasoning,5000)||!str(a.alternative,2000)||!str(a.contrast,2000)||!str(a.missionId,60)||analysisProblem(lab,a))) return false;
  return true;
}

interface OldEntry {id:string;profileId:string;title:string;day:string;raw:string;updatedAt:string;completedAt?:string;xp?:number;reasoning:string;hypothesis:string;system:string;type:string;alternate:string;test:string;evidence:{id:string;quote:string}[]}
interface OldRecord {kind:string;payload:string}
function migrate(rows:OldRecord[]):Lab {
  const lab=blankLab();
  const t=now();
  for (const row of rows.filter(x=>x.kind==="profile")) {
    const old=JSON.parse(row.payload);
    const color:Profile["color"]=old.color==="peach"?"coral":old.color==="mint"?"sky":old.color==="lime"?"lime":"lavender";
    lab.profiles=lab.profiles.filter(p=>p.id!==old.id);
    lab.profiles.push({id:old.id,name:old.name,relationship:old.id===SELF?"":old.role??"",color,portrait:"",
      info:Object.fromEntries([["Sở thích",old.hobbies],["Ghi chú",old.note],["Vai trò",old.id===SELF?old.role:""]].filter(([,v])=>v)),created:t,updated:t});
  }
  for(const row of rows.filter(x=>x.kind==="entry")) {
    const old:OldEntry=JSON.parse(row.payload);
    if(!old.raw) continue;
    const displayAt=/^\d{4}-\d{2}-\d{2}$/.test(old.day)?old.day+"T05:00:00.000Z":old.updatedAt;
    lab.observations.push({id:old.id,profileId:lab.profiles.some(p=>p.id===old.profileId)?old.profileId:"",text:old.raw,context:"",source:"",when:displayAt,
      created:old.completedAt??old.updatedAt,updated:old.updatedAt,archived:false,
      legacy:{title:old.title,reasoning:old.reasoning??"",hypothesis:old.hypothesis??"",alternate:old.alternate??"",test:old.test??"",system:old.system??"",type:old.type??""}});
    for(const e of old.evidence) if(old.raw.includes(e.quote))lab.evidence.push({id:e.id,observationId:old.id,quote:e.quote,created:old.updatedAt});
    if(old.completedAt) {
      lab.practice.push({id:old.id,analysisId:old.id,missionId:"",day:today(old.completedAt),created:old.completedAt});
      if(old.xp) lab.awards.push({id:old.id,analysisId:old.id,fingerprint:"legacy",key:"legacy",xp:old.xp,created:old.completedAt});
    }
  }
  return lab;
}
async function read(db:Database, owner:string) {
  const revision=db.prepare("SELECT revision FROM rpg_users WHERE owner=?").bind(owner);
  const all=keys.map(k=>db.prepare(`SELECT payload FROM ${records[k].table} WHERE owner=? ORDER BY rowid`).bind(owner));
  const legacy=db.prepare("SELECT kind,payload FROM journal_records WHERE owner=? ORDER BY rowid").bind(owner);
  const result=await db.batch<{revision:number;payload:string;kind:string}>([revision,...all,legacy]);
  if(!result[0].results.length) return {revision:0,lab:migrate(result.at(-1)!.results)};
  const lab=Object.fromEntries(keys.map((k,i)=>[k,result[i+1].results.map(r=>JSON.parse(r.payload))])) as unknown as Lab;
  return {revision:result[0].results[0].revision,lab};
}
function removeRows(db:Database,owner:string) {
  return ["rpg_cosmetic_unlocks","rpg_progression","rpg_mission_completions","rpg_analysis_evidence","rpg_analysis_observations",
    ...[...ordered].reverse().map(k=>records[k].table),"rpg_journal_entries"].map(table=>db.prepare(`DELETE FROM ${table} WHERE owner=?`).bind(owner));
}
function rows(db:Database,owner:string,key:typeof ordered[number],items:unknown[]) {
  const {table,refs}=records[key];
  const pairs=Object.entries(refs);
  const cols=["owner","id",...pairs.map(([field])=>field),"payload"];
  const args=["?","json_extract(value,'$.id')",...pairs.map(([,field])=>`NULLIF(json_extract(value,'$.${field}'),'')`),"value"];
  return db.prepare(`INSERT INTO ${table} (${cols.join(",")}) SELECT ${args.join(",")} FROM json_each(?)`).bind(owner,JSON.stringify(items));
}
async function persist(db:Database,owner:string,version:number,lab:Lab,old:Lab,erase=false) {
  const start=db.prepare(`INSERT INTO rpg_users (owner,revision) VALUES (?,CASE WHEN ?=0 THEN 1 ELSE -1 END)
    ON CONFLICT(owner) DO UPDATE SET revision=CASE WHEN rpg_users.revision=? THEN rpg_users.revision+1 ELSE -1 END`);
  // Existing versions are updated directly so the first INSERT's CHECK is only applied to an initial write.
  const cas=version===0?start.bind(owner,version,version):
    db.prepare("INSERT INTO rpg_users (owner,revision) VALUES (?,0) ON CONFLICT(owner) DO UPDATE SET revision=CASE WHEN rpg_users.revision=? THEN rpg_users.revision+1 ELSE -1 END").bind(owner,version);
  const guard=version===0?[]:[db.prepare("UPDATE rpg_users SET revision=CASE WHEN revision=0 THEN -1 ELSE revision END WHERE owner=?").bind(owner)];
  const journal=db.prepare("INSERT INTO rpg_journal_entries (owner,id,raw) SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.text') FROM json_each(?)").bind(owner,JSON.stringify(lab.observations));
  const obsLinks=lab.analyses.flatMap(a=>a.observationIds.map(id=>[a.id,id]));
  const evidenceLinks=lab.analyses.flatMap(a=>a.evidenceIds.map(id=>[a.id,id]));
  const junction=(table:string,column:string,links:string[][])=>db.prepare(`INSERT INTO ${table} (owner,analysis_id,${column}) SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)`).bind(owner,JSON.stringify(links));
  const xp=lab.awards.reduce((total,a)=>total+a.xp,0);
  const thresholds=[0,300,1000,2500,5000,10000];
  const rank=thresholds.findLastIndex(n=>xp>=n);
  const progress=db.prepare("INSERT INTO rpg_progression (owner,xp,rank) VALUES (?,?,?)").bind(owner,xp,rank);
  const unlocks=db.prepare("INSERT INTO rpg_cosmetic_unlocks (owner,rank) SELECT ?,value FROM json_each(?)").bind(owner,JSON.stringify(thresholds.slice(0,rank+1).map((_,i)=>i)));
  const completed=db.prepare(`INSERT INTO rpg_mission_completions (owner,mission_id,practice_id)
    SELECT ?,json_extract(value,'$.missionId'),json_extract(value,'$.id') FROM json_each(?)`).bind(owner,JSON.stringify(lab.practice.filter(p=>p.missionId)));
  const removedEntries=old.observations.filter(o=>o.legacy && !lab.observations.some(n=>n.id===o.id)).map(o=>o.id);
  const removedProfiles=old.profiles.filter(p=>!lab.profiles.some(n=>n.id===p.id)).map(p=>p.id);
  const clearLegacy=erase?[db.prepare("DELETE FROM journal_records WHERE owner=?").bind(owner)]:
    removedEntries.length||removedProfiles.length?[db.prepare(`DELETE FROM journal_records WHERE owner=? AND
      ((kind='entry' AND id IN (SELECT value FROM json_each(?))) OR (kind='profile' AND id IN (SELECT value FROM json_each(?))))`).bind(owner,JSON.stringify(removedEntries),JSON.stringify(removedProfiles))]:[];
  await db.batch([cas,...guard,...removeRows(db,owner),...clearLegacy,journal,...ordered.map(k=>rows(db,owner,k,lab[k])),
    junction("rpg_analysis_observations","observation_id",obsLinks),junction("rpg_analysis_evidence","evidence_id",evidenceLinks),progress,unlocks,completed]);
}
export async function rpgApi(request:Request,env:Env) {
  const owner=request.headers.get("oai-authenticated-user-id");
  if(!owner)return fail("Đăng nhập bằng tài khoản ChatGPT để mở hồ sơ.",401);
  if(!env.DB)return fail("Kho dữ liệu Labo chưa sẵn sàng.",503);
  const db=env.DB;
  try {
    if(request.method==="GET")return json(await read(db,owner));
    if(!["PUT","DELETE"].includes(request.method))return fail("Thao tác không hợp lệ.",405);
    if(request.headers.get("sec-fetch-site")==="cross-site"||(request.headers.has("origin")&&request.headers.get("origin")!==new URL(request.url).origin))return fail("Thao tác phải đến từ Archetype Lab.",403);
    if(!request.headers.get("content-type")?.includes("application/json"))return fail("Dữ liệu chưa hợp lệ.",415);
    const data=await request.text();
    if(data.length>1_600_000)return fail("Yêu cầu quá lớn để lưu.",413);
    let input:{revision:number;lab?:Lab};
    try {input=JSON.parse(data);}catch{return fail("Dữ liệu không đọc được.");}
    const old=await read(db,owner);
    if(input?.revision!==old.revision)return fail("Dữ liệu vừa đổi ở nơi khác. Hãy tải lại trang trước khi lưu.",409);
    let next:Lab;
    if(request.method==="DELETE") next=blankLab();
    else {
      if(!input.lab||!validate(input.lab))return fail("Hãy kiểm tra hồ sơ, dẫn chứng và lập luận trước khi lưu.");
      next=await awardChanges(old.lab,input.lab);
    }
    try {await persist(db,owner,old.revision,next,old.lab,request.method==="DELETE");}
    catch(error) {
      if((await read(db,owner)).revision!==old.revision)return fail("Dữ liệu vừa đổi ở nơi khác. Hãy tải lại trang trước khi lưu.",409);
      throw error;
    }
    return json({lab:next,revision:old.revision+1});
  }catch(error) {
    console.error("Archetype Lab storage error",error instanceof Error?error.message:"Unknown");
    return fail("Kho dữ liệu đang gặp lỗi. Hãy thử lại.",503);
  }
}
