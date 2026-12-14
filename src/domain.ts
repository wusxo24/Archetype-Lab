import { mbtiFields, readMbtiFunction, readMbtiType, type CognitiveFunction, type MbtiType } from "./mbti";

export const frameworks = ["MBTI", "Enneagram", "Instinctual Variants", "Tritype", "Socionics", "Attitudinal Psyche"] as const;
export type Framework = typeof frameworks[number];
export const colors = ["lavender", "lime", "coral", "sky"] as const;
export type Color = typeof colors[number];
export const relations = ["Gia đình", "Bạn bè", "Đồng nghiệp", "Người quen", "Nhân vật hư cấu", "Khác"] as const;
export const contexts = ["Công việc", "Gia đình", "Bạn bè", "Tranh luận", "Xã giao", "Ra quyết định", "Áp lực", "Xung đột", "Thói quen", "Khác"];
export const sources = ["Quan sát trực tiếp", "Trích lời trực tiếp", "Người đó tự chia sẻ", "Hồi tưởng cá nhân"];
export const statuses = ["Chưa khám phá", "Đang hình thành giả thuyết", "Đang kiểm chứng", "Tạm nghiêng về", "Cần xem xét lại", "Đã hoàn thành quy trình"] as const;
export const stanceLabels = {support:"Ủng hộ", contradict:"Mâu thuẫn", unclear:"Chưa đủ rõ"};
export type Stance = keyof typeof stanceLabels;
export const infoFields = ["Biệt danh","Tuổi","Ngày sinh","Chiều cao","Cân nặng","Nghề nghiệp","Học vấn","Sở thích","Điều yêu thích","Điều không thích","Mục tiêu","Giá trị","Thói quen"];

export interface Profile {
  id: string; name: string; relationship: string; color: Color; portrait: string; frame?: string;
  info: Record<string,string>; created: string; updated: string;
}
export interface Observation {
  id: string; profileId: string; text: string; context: string; source: string;
  when: string; created: string; updated: string; archived: boolean;
  legacy?: {title:string; reasoning:string; hypothesis:string; alternate:string; test:string; system:string; type:string};
}
export interface Evidence {
  id:string; observationId:string; quote:string; created:string;
}
export interface Investigation {
  id:string; profileId:string; framework:Framework; question:string; status:number; paused:boolean;
  unresolved:string; created:string; updated:string;
}
export interface Hypothesis {
  id:string; profileId:string; framework:Framework; investigationId:string; label:string;
  fields:Record<string,string>; current:boolean; created:string; updated:string;
}
export interface Revision {
  id:string; hypothesisId:string; label:string; fields:Record<string,string>; current:boolean; created:string;
}
export interface Analysis {
  id:string; profileId:string; investigationId:string; framework:Framework; concept:string;
  hypothesisId:string; compareId:string; observationIds:string[]; evidenceIds:string[];
  reasoning:string; stance:Stance; alternative:string; contrast:string; missionId:string;
  mbti?: { type:MbtiType; function:CognitiveFunction };
  created:string; updated:string;
}
export interface Award { id:string; analysisId:string; fingerprint:string; key:string; xp:number; created:string }
export interface Practice { id:string; analysisId:string; missionId:string; day:string; created:string }
export interface Lab {
  profiles:Profile[]; observations:Observation[]; evidence:Evidence[]; investigations:Investigation[];
  hypotheses:Hypothesis[]; revisions:Revision[]; analyses:Analysis[]; awards:Award[]; practice:Practice[];
}
export const keys = ["profiles","observations","evidence","investigations","hypotheses","revisions","analyses","awards","practice"] as const;
export const SELF = "self";
export const now = () => new Date().toISOString();
export const uuid = () => crypto.randomUUID();
export const today = (at:string | Date = new Date()) => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).format(typeof at === "string" ? new Date(at) : at);
export const shiftDay = (day:string,n:number) => new Date(Date.parse(day + "T12:00:00Z") + n*86400000).toISOString().slice(0,10);
export const dateText = (date:string) => date ? new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",day:"numeric",month:"numeric",year:"numeric"}).format(new Date(date)) : "Chưa ghi ngày";
export const newest = <T extends {updated:string}>(items:T[]) => [...items].sort((a,b) => b.updated.localeCompare(a.updated));
export const ranks = [
  ["Observer",0,"Khung quan sát"],["Explorer",300,"Khung vạch chéo"],["Investigator",1000,"Nền hồ sơ tím"],["Analyst",2500,"Hiệu ứng phần tử"],["Researcher",5000,"Aura nghiên cứu"],["Archetypist",10000,"Khung Archetypist"],
] as const;
export const xpMilestones = [
  ["reason",20,"Liên kết dẫn chứng và lập luận"], ["synthesis",10,"Tổng hợp nhiều quan sát"],
  ["alternative",10,"Xem xét cách giải thích khác"], ["compare",15,"So sánh hai giả thuyết"], ["contradict",15,"Phân tích dẫn chứng mâu thuẫn"],
] as const;
export function blankLab():Lab {
  return {profiles:[{id:SELF,name:"Bản thân",relationship:"",color:"lavender",portrait:"",info:{},created:now(),updated:now()}],
    observations:[],evidence:[],investigations:[],hypotheses:[],revisions:[],analyses:[],awards:[],practice:[]};
}

type Mission = {code:string; mode:string; title:string; prompt:string; framework:Framework; minutes:number; goal:"reason"|"synthesis"|"alternative"|"compare"|"contradict"};
const missionBank:Mission[][] = [
  [
    {code:"drive",mode:"Bản thân",title:"Động cơ ẩn",prompt:"Quan sát một quyết định của bạn hôm nay. Điều gì thực sự thúc đẩy nó?",framework:"Enneagram",minutes:3,goal:"reason"},
    {code:"attention",mode:"Bản thân",title:"Điểm mình chú ý",prompt:"Khi nhận một thông tin mới, bạn chú ý điều gì đầu tiên?",framework:"MBTI",minutes:4,goal:"reason"},
    {code:"habit",mode:"Bản thân",title:"Điều mình ưu tiên",prompt:"Trong một lựa chọn gần đây, điều gì bạn cố bảo vệ hoặc đầu tư trước?",framework:"Instinctual Variants",minutes:4,goal:"reason"},
  ],[
    {code:"pattern",mode:"Người khác",title:"Săn quy luật",prompt:"So sánh hai quan sát về cùng một người trong những ngữ cảnh khác nhau.",framework:"MBTI",minutes:6,goal:"synthesis"},
    {code:"decision",mode:"Người khác",title:"Trước khi quyết định",prompt:"Chọn một lần ai đó đưa ra lựa chọn. Họ hỏi, cân nhắc hay thử điều gì trước?",framework:"Socionics",minutes:4,goal:"reason"},
    {code:"position",mode:"Người khác",title:"Một chủ đề, một thái độ",prompt:"Quan sát cách một người phản hồi khi được mời chia sẻ ý kiến về một chủ đề quen thuộc.",framework:"Attitudinal Psyche",minutes:4,goal:"reason"},
  ],[
    {code:"challenge",mode:"Phản biện",title:"Kẻ phản biện",prompt:"Tìm một quan sát làm yếu đi giả thuyết hiện tại của bạn.",framework:"Attitudinal Psyche",minutes:5,goal:"contradict"},
    {code:"rivals",mode:"Phản biện",title:"Hai khả năng",prompt:"Giải thích một quan sát bằng hai giả thuyết và chỉ ra điều khác biệt.",framework:"MBTI",minutes:5,goal:"compare"},
    {code:"context",mode:"Phản biện",title:"Góc nhìn khác",prompt:"Thử giải thích hành vi bằng hoàn cảnh trước khi xem xét khung typology.",framework:"Enneagram",minutes:4,goal:"alternative"},
  ],
];
export function daily(day = today()) {
  const index = Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);
  return missionBank.map((pool,i) => {
    const mission = pool[(index + i) % pool.length];
    return {...mission,id:day + ":" + mission.code};
  });
}
export function stats(lab:Lab, day = today()) {
  const xp = lab.awards.reduce((sum,award) => sum + award.xp,0);
  const rank = ranks.findLastIndex(item => xp >= item[1]);
  const days = new Set(lab.practice.map(item => item.day));
  let cursor = days.has(day) ? day : shiftDay(day,-1);
  let streak = 0;
  while (days.has(cursor)) { streak++; cursor = shiftDay(cursor,-1); }
  const since = shiftDay(day,-6);
  const weekly = (at:string) => today(at) >= since && today(at) <= day;
  return {xp,rank,days,streak,missions:new Set(lab.practice.map(item => item.missionId)), weekly:[
    lab.observations.filter(item => weekly(item.created)).length,
    lab.practice.filter(item => item.day >= since && item.day <= day).length,
    lab.investigations.filter(item => weekly(item.updated)).length,
    lab.revisions.filter(item => weekly(item.created)).length,
    lab.profiles.filter(item => weekly(item.updated) && (item.id !== SELF || item.name !== "Bản thân")).length,
  ]};
}
export function analysisProblem(lab:Lab, a:Analysis):string {
  if (!frameworks.includes(a.framework)) return "Chọn một hệ typology.";
  if (!lab.profiles.some(p => p.id === a.profileId)) return "Chọn hồ sơ được phân tích.";
  const obs = lab.observations.filter(o => a.observationIds.includes(o.id));
  if (!obs.length || obs.length !== new Set(a.observationIds).size) return "Liên kết ít nhất một quan sát còn tồn tại.";
  if (obs.some(o => o.profileId && o.profileId !== a.profileId)) return "Chọn quan sát của cùng một hồ sơ hoặc quan sát chưa gắn hồ sơ.";
  if (!Object.hasOwn(stanceLabels,a.stance) || !a.reasoning.trim()) return "Viết lập luận của bạn và xác định mối liên hệ.";
  const investigations = new Map(lab.investigations.map(item => [item.id,item]));
  const inv = investigations.get(a.investigationId);
  if (a.investigationId && (!inv || inv.profileId !== a.profileId || inv.framework !== a.framework)) return "Điều tra phải cùng hệ typology và hồ sơ.";
  const candidate = (id:string) => lab.hypotheses.find(h => h.id === id && h.profileId === a.profileId && h.framework === a.framework && (!h.investigationId || !inv || h.investigationId === inv.id));
  const target = candidate(a.hypothesisId);
  if (a.hypothesisId && !target) return "Giả thuyết không thuộc điều tra hoặc hồ sơ này.";
  if (a.mbti !== undefined) {
    const type=readMbtiType(a.mbti?.type);
    if (a.framework!=="MBTI" || !type || !readMbtiFunction(type,a.mbti.function) ||
      (target && readMbtiType(target.label)!==type)) return "Chọn cognitive function thuộc type MBTI đang phân tích.";
  }
  if (!a.hypothesisId && !a.concept.trim()) return "Nhập một khái niệm hoặc chọn một giả thuyết.";
  if (a.compareId && (!a.hypothesisId || a.hypothesisId === a.compareId || !candidate(a.compareId) || !a.contrast.trim())) return "Chọn hai giả thuyết khác nhau và viết điểm so sánh.";
  if (a.evidenceIds.some(id => !lab.evidence.some(e => e.id === id && a.observationIds.includes(e.observationId)))) return "Đoạn trích phải thuộc các quan sát đã chọn.";
  return "";
}
function normalized(text:string) { return text.normalize("NFKC").toLocaleLowerCase("vi").replace(/[^\p{L}\p{N}]+/gu,""); }
async function digest(text:string) {
  const hash = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function awardChanges(before:Lab, after:Lab, timestamp = now()):Promise<Lab> {
  const awards = [...before.awards];
  const practice = [...before.practice];
  const old = new Map(before.analyses.map(a => [a.id,a]));
  const obs = new Map(after.observations.map(o => [o.id,o]));
  for (const item of after.analyses) {
    if (JSON.stringify(old.get(item.id)) === JSON.stringify(item)) continue;
    const signals = [...new Set(item.observationIds.map(id => normalized(obs.get(id)?.text ?? "")))].sort();
    const fingerprint = await digest(JSON.stringify([item.framework,signals]));
    const linkedHistory = awards.filter(a => a.analysisId === item.id || a.fingerprint === fingerprint);
    const newBase = !linkedHistory.some(a => a.key === "reason");
    const earned = new Set(linkedHistory.map(a => a.key));
    const qualifies:Record<string,boolean> = {
      reason:true,synthesis:signals.length >= 2,alternative:!!item.alternative.trim(),
      compare:!!item.compareId && !!item.contrast.trim(),contradict:item.stance === "contradict" && !!item.hypothesisId,
    };
    for (const [key,xp] of xpMilestones) {
      if (qualifies[key] && !earned.has(key)) awards.push({id:uuid(),analysisId:item.id,fingerprint,key,xp,created:timestamp});
      else if (earned.has(key) && !linkedHistory.some(a=>a.fingerprint===fingerprint && a.key===key)) {
        awards.push({id:uuid(),analysisId:item.id,fingerprint,key,xp:0,created:timestamp});
      }
    }
    const day = today(timestamp);
    const mission = daily(day).find(m => m.id === item.missionId && m.framework === item.framework &&
      (m.mode !== "Bản thân" || item.profileId === SELF) && (m.mode !== "Người khác" || item.profileId !== SELF));
    const missionId = mission && qualifies[mission.goal] && !earned.has(mission.goal) && !practice.some(p => p.missionId === mission.id) ? mission.id : "";
    if (newBase || missionId || xpMilestones.some(([k]) => qualifies[k] && !earned.has(k))) {
      practice.push({id:uuid(),analysisId:item.id,missionId,day,created:timestamp});
    }
  }
  return {...after,awards,practice};
}
export function removeEntity(lab:Lab, kind:"profile"|"observation"|"investigation"|"hypothesis"|"analysis", id:string):Lab {
  const next:Lab = structuredClone(lab);
  if (kind === "profile") {
    const obs = next.observations.filter(o => o.profileId === id).map(o => o.id);
    for (const oid of obs) Object.assign(next, removeEntity(next,"observation",oid));
    for (const h of next.hypotheses.filter(h => h.profileId === id)) Object.assign(next,removeEntity(next,"hypothesis",h.id));
    next.investigations = next.investigations.filter(i => i.profileId !== id);
    next.analyses = next.analyses.filter(a => a.profileId !== id);
    next.profiles = next.profiles.filter(p => p.id !== id || id === SELF);
  }
  if (kind === "observation") {
    const evidenceIds = new Set(next.evidence.filter(e => e.observationId === id).map(e => e.id));
    next.evidence = next.evidence.filter(e => !evidenceIds.has(e.id));
    next.observations = next.observations.filter(o => o.id !== id);
    next.analyses = next.analyses.map(a => ({...a,observationIds:a.observationIds.filter(value => value !== id),evidenceIds:a.evidenceIds.filter(value => !evidenceIds.has(value))})).filter(a=>a.observationIds.length);
  }
  if (kind === "investigation") {
    next.investigations = next.investigations.filter(i=>i.id !== id);
    next.hypotheses = next.hypotheses.map(h=>h.investigationId === id ? {...h,investigationId:""} : h);
    next.analyses = next.analyses.map(a=>a.investigationId === id ? {...a,investigationId:""} : a);
  }
  if (kind === "hypothesis") {
    next.hypotheses = next.hypotheses.filter(h=>h.id !== id);
    next.revisions = next.revisions.filter(r=>r.hypothesisId !== id);
    next.analyses = next.analyses.map(a=>a.hypothesisId === id ? {...a,hypothesisId:"",concept:a.concept || (a.mbti ? `${a.mbti.type} · ${a.mbti.function}` : lab.hypotheses.find(h=>h.id===id)?.label) || "Giả thuyết đã xóa",compareId:"",contrast:""} :
      a.compareId === id ? {...a,compareId:"",contrast:""} : a);
  }
  if (kind === "analysis") next.analyses = next.analyses.filter(a=>a.id !== id);
  return next;
}
export function withHypothesis(lab:Lab, item:Hypothesis):Lab {
  const previous = lab.hypotheses.find(h=>h.id === item.id);
  const changed = !previous || previous.label !== item.label || JSON.stringify(previous.fields) !== JSON.stringify(item.fields) || previous.current !== item.current;
  if (!changed) return lab;
  const superseded = item.current ? lab.hypotheses.filter(h=>h.id !== item.id && h.profileId === item.profileId && h.framework === item.framework && h.current) : [];
  const displacements = superseded.map(h=>({...h,current:false,updated:item.updated}));
  const revisions = [item,...displacements].map(h=>({id:uuid(),hypothesisId:h.id,label:h.label,fields:h.fields,current:h.current,created:item.updated}));
  return {...lab,hypotheses:[...lab.hypotheses.filter(h=>h.id !== item.id && !superseded.some(s=>s.id===h.id)),...displacements,item],revisions:[...lab.revisions,...revisions]};
}
export function sampleLab():Lab {
  const lab = blankLab();
  const t = now();
  lab.profiles = [
    {...lab.profiles[0],name:"Bản thân",portrait:"self",info:{"Nghề nghiệp":"Thiết kế hình ảnh","Sở thích":"Vẽ, game, đọc typology"}},
    {id:"brother",name:"Em trai",relationship:"Gia đình",color:"coral",portrait:"brother",info:{"Thói quen":"Hay hỏi xem bước tiếp theo là gì"},created:t,updated:t},
    {id:"friend",name:"Bạn thân A",relationship:"Bạn bè",color:"sky",portrait:"friend",info:{"Sở thích":"Game co-op, đi cà phê"},created:t,updated:t},
  ];
  lab.investigations = [
    {id:"demo-ap",profileId:"friend",framework:"Attitudinal Psyche",question:"Bạn A có xu hướng 2E hay 4E khi nói về cảm xúc?",status:2,paused:false,unresolved:"Bạn A có phản ứng tương tự trong một nhóm quen thuộc không?",created:t,updated:t},
    {id:"demo-brother-mbti",profileId:"brother",framework:"MBTI",question:"Em thường phản ứng thế nào trước một lựa chọn mới?",status:2,paused:false,unresolved:"Em có phản ứng giống vậy khi lựa chọn này không liên quan đến việc đi cùng không?",created:t,updated:t},
  ];
  const values = [["INTJ","5w4","sp/sx","541","LII","LVEF"],["ESTP","3w2","so/sp","379","ESE","FVLE"]];
  for (const [i,p] of lab.profiles.slice(0,2).entries()) {
    for(const [j,framework] of frameworks.entries()) {
      const label = values[i][j];
      lab.hypotheses.push({id:p.id+"-"+j,profileId:p.id,framework,investigationId:i===1&&j===0?"demo-brother-mbti":"",label,fields:{...(j===0?mbtiFields(i?"ESTP":"INTJ"):{}),...(j===5?{order:label}:{}),...(j===4?{type:label}:{})},current:true,created:t,updated:t});
    }
  }
  for (const [i,label] of ["LEVF","LFVE"].entries()) {
    lab.hypotheses.push({id:"candidate-"+i,profileId:"friend",framework:"Attitudinal Psyche",investigationId:"demo-ap",label,fields:{order:label},current:false,created:t,updated:t});
  }
  const examples = [
    ["friend","Bạn bè","Bạn A hỏi cả nhóm có thoải mái với kế hoạch không. Khi hai người trả lời khác nhau, bạn ấy tiếp tục hỏi họ muốn thay đổi phần nào."],
    ["friend","Xã giao","Khi được hỏi thấy bộ phim thế nào, bạn A nói “ổn” rồi chuyển sang hỏi cả nhóm ăn ở đâu."],
    ["friend","Áp lực","Trước buổi thuyết trình, bạn A bảo “mình đang hơi lo” và chủ động hỏi mọi người đã chuẩn bị tới đâu."],
    [SELF,"Ra quyết định","Tôi hoãn chọn khóa học đến khi so sánh được yêu cầu đầu vào và lịch học thực tế."],
    ["brother","Gia đình","Khi nghe tôi đang cân nhắc công việc gần chỗ em làm, em nói “có gì đi làm đi chung”. Sau khi nghe chi tiết, em hỏi tôi có định chuyển nghề không."],
  ];
  lab.observations = examples.map(([profileId,context,text],i)=>({id:"sample-"+i,profileId,context,text,source:sources[0],when:t,created:t,updated:t,archived:false}));
  lab.evidence = [
    {id:"demo-excerpt",observationId:"sample-0",quote:"bạn ấy tiếp tục hỏi họ muốn thay đổi phần nào.",created:t},
    {id:"demo-brother-quote",observationId:"sample-4",quote:"có gì đi làm đi chung",created:t},
    {id:"demo-brother-question",observationId:"sample-4",quote:"em hỏi tôi có định chuyển nghề không.",created:t},
  ];
  lab.analyses = [{id:"demo-analysis",profileId:"friend",investigationId:"demo-ap",framework:"Attitudinal Psyche",concept:"Emotion, vị trí 2 và 4",hypothesisId:"candidate-0",compareId:"candidate-1",observationIds:["sample-0"],evidenceIds:["demo-excerpt"],reasoning:"Bạn A tiếp tục mở rộng cuộc trò chuyện sau khi nghe hai câu trả lời khác nhau. Cần thêm ngữ cảnh để biết đây có phải một thái độ lặp lại.",stance:"unclear",alternative:"Bạn A có thể chỉ đang làm người điều phối buổi hẹn.",contrast:"Cả hai giả thuyết vẫn có thể giải thích hành vi này. Hãy quan sát thêm khi bạn ấy không cần điều phối.",missionId:"",created:t,updated:t}];
  lab.analyses.push(
    {id:"demo-brother-reason-1",profileId:"brother",investigationId:"demo-brother-mbti",framework:"MBTI",concept:"Phản ứng nhanh với cơ hội trước mắt",mbti:{type:"ESTP",function:"Se"},hypothesisId:"brother-0",compareId:"",observationIds:["sample-4"],evidenceIds:["demo-brother-quote"],reasoning:"Em đề xuất một việc có thể làm ngay trước khi nghe hết chi tiết. Đây là một dấu hiệu để kiểm chứng thêm về Se.",stance:"support",alternative:"Có thể em chỉ thấy đi cùng tiện đường.",contrast:"",missionId:"",created:t,updated:t},
    {id:"demo-brother-reason-2",profileId:"brother",investigationId:"demo-brother-mbti",framework:"MBTI",concept:"Hỏi lại khi bối cảnh thay đổi",hypothesisId:"brother-0",compareId:"",observationIds:["sample-4"],evidenceIds:["demo-brother-question"],reasoning:"Sau khi nghe thêm, em hỏi lại mục đích của việc chuyển công việc. Riêng chi tiết này chưa giúp phân biệt được các giả thuyết.",stance:"unclear",alternative:"Bạn ấy có thể chỉ muốn hiểu thêm về lựa chọn của anh.",contrast:"",missionId:"",created:t,updated:t},
  );
  return lab;
}
