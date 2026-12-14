import { coreTypes, readEnneagram, wings } from "./enneagram";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Bookmark, Check, Info, Minus, Plus, Quote, Sparkles, X } from "lucide-react";
import {
  analysisProblem, colors, contexts, daily, frameworks, infoFields, now, relations, SELF, sources, stanceLabels, statuses, uuid,
  withHypothesis, type Analysis, type Framework, type Hypothesis, type Investigation, type Observation, type Profile, type Stance,
} from "./domain";
import { FrameworkTool } from "./Frameworks";
import { MbtiStackView, MbtiTypePicker, MbtiTypeSelect } from "./MbtiControls";
import { functionQuestions, mbtiFields, readMbtiFunction, readMbtiType, type CognitiveFunction, type MbtiType } from "./mbti";
import { Btn, byId, Chip, Field, Modal, PageHead, profileName } from "./ui";
import { goto, routeTo, useLab } from "./store";

const formValues = (event:FormEvent<HTMLFormElement>)=>Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>;
export function CaptureForm({item,profileId,after,close}:{item?:Observation;profileId?:string;after?:string;close:()=>void}) {
  const {lab,save,busy}=useLab();
  const [text,setText]=useState(item?.text??"");
  const [person,setPerson]=useState(item?.profileId??profileId??"");
  const [error,setError]=useState("");
  const people = lab.profiles.filter(p=>p.id!==SELF);
  const used=item && lab.analyses.some(a=>a.observationIds.includes(item.id));
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values=formValues(e);
    if(!text.trim()) return setError("Nhập nội dung quan sát.");
    if(item && lab.evidence.some(q=>q.observationId===item.id && !text.trim().includes(q.quote))) return setError("Một đoạn trích đã lưu không còn trong nội dung. Hãy giữ đoạn gốc hoặc gỡ dẫn chứng trước.");
    if (values.when && Number.isNaN(Date.parse(values.when+"+07:00"))) return setError("Ngày giờ chưa hợp lệ.");
    const t=now();
    const next:Observation={id:item?.id??uuid(),profileId:person,text:text.trim(),context:values.context??"",source:values.source??"",
      when:values.when ? new Date(values.when+"+07:00").toISOString() : item?.when??t,created:item?.created??t,updated:t,archived:item?.archived??false,legacy:item?.legacy};
    if(await save({...lab,observations:[...lab.observations.filter(o=>o.id!==next.id),next]},item?"Đã cập nhật quan sát":"Đã lưu vào Chưa giải mã")) {
      close(); if(after) goto(after);
    }
  }
  const localTime=item ? new Date(Date.parse(item.when)+7*3600000).toISOString().slice(0,16) : "";
  return <Modal title={item?"Sửa quan sát":"Ghi nhanh"} close={close}><form onSubmit={submit} className="form-stack">
    <Field label="Bạn quan sát thấy gì?" help="Ghi lại lời nói, hành động hoặc tình huống bạn muốn xem lại."><textarea autoFocus rows={5} maxLength={12000} required value={text} onChange={e=>setText(e.target.value)} placeholder="Ví dụ: Bạn A mở lịch trước khi trả lời về hạn nộp."/></Field>
    <div className="form-grid"><Field label="Hồ sơ"><select disabled={!!used} value={person} onChange={e=>setPerson(e.target.value)}><option value="">Gắn sau</option><option value={SELF}>Bản thân</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <Field label="Bối cảnh"><select name="context" defaultValue={item?.context??""}><option value="">Để trống</option>{contexts.map(c=><option key={c}>{c}</option>)}</select></Field></div>
    <details className="soft-details"><summary>Ngày giờ và nguồn</summary><div className="form-grid"><Field label="Ngày giờ (giờ Việt Nam)"><input type="datetime-local" name="when" defaultValue={localTime}/></Field>
      <Field label="Nguồn"><select name="source" defaultValue={item?.source??""}><option value="">Để trống</option>{sources.map(s=><option key={s}>{s}</option>)}</select></Field></div></details>
    {error && <p className="error" role="alert">{error}</p>}<div className="form-actions"><Btn onClick={close} variant="outline">Hủy</Btn><Btn type="submit" disabled={busy}><Bookmark size={17}/> {busy?"Đang lưu…":"Lưu quan sát"}</Btn></div>
  </form></Modal>;
}

export function ProfileForm({item,close}:{item?:Profile;close:()=>void}) {
  const {lab,busy,save}=useLab();
  const [color,setColor]=useState(item?.color??"lavender");
  const [metadata,setMetadata]=useState(Object.keys(item?.info??{}).filter(k=>!infoFields.includes(k)).map(key=>[key,item!.info[key]]));
  const [error,setError]=useState("");
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); const values=formValues(e);
    if (!values.name.trim()) return setError("Nhập tên hiển thị.");
    const t=now();
    const info=Object.fromEntries([...infoFields.map((key,i)=>[key,values["info"+i]?.trim()??""]),...metadata.map(([k,v])=>[k.trim(),v.trim()])].filter(([k,v])=>k && v));
    const next:Profile={id:item?.id??uuid(),name:values.name.trim(),relationship:values.relationship??"",color,portrait:values.portrait??item?.portrait??"",frame:item?.frame,info,created:item?.created??t,updated:t};
    if(await save({...lab,profiles:[...lab.profiles.filter(p=>p.id!==next.id),next]},"Đã lưu hồ sơ")) {close(); goto("profile/"+next.id);}
  }
  return <Modal title={item?"Chỉnh sửa hồ sơ":"Thêm nhân vật"} close={close} wide><form onSubmit={submit} className="form-stack">
    <div className="form-grid"><Field label="Tên hiển thị"><input autoFocus required maxLength={70} name="name" defaultValue={item?.name??""} placeholder="Tên hoặc biệt danh"/></Field>
      {item?.id!==SELF && <Field label="Mối quan hệ"><select name="relationship" defaultValue={item?.relationship??""}><option value="">Chưa chọn</option>{relations.map(r=><option key={r}>{r}</option>)}</select></Field>}</div>
    <div className="field"><span>Màu hồ sơ</span><div className="swatches">{colors.map((c,i)=><button type="button" aria-label={["Tím lavender","Xanh chanh","Cam coral","Xanh trời"][i]} aria-pressed={color===c} className={`swatch tone-${c}`} key={c} onClick={()=>setColor(c)}>{color===c && <Check size={20}/>}</button>)}</div></div>
    <Field label="Hình đại diện"><select name="portrait" defaultValue={item?.portrait??""}><option value="">Silhouette</option><option value="self">Tím · Áo khoác sáng</option><option value="brother">Coral · Varsity</option><option value="friend">Xanh · Tai nghe</option></select></Field>
    <details className="soft-details" open={!!item}><summary>Thông tin cá nhân</summary><div className="form-grid">{infoFields.map((key,i)=><Field key={key} label={key}><input maxLength={160} name={"info"+i} defaultValue={item?.info[key]??""}/></Field>)}</div>
      {metadata.map(([k,v],i)=><div className="form-grid custom-fields" key={i}><Field label="Tên trường"><input maxLength={44} value={k} onChange={e=>setMetadata(m=>m.map((pair,j)=>j===i?[e.target.value,v]:pair))}/></Field><Field label="Giá trị"><input maxLength={160} value={v} onChange={e=>setMetadata(m=>m.map((pair,j)=>j===i?[k,e.target.value]:pair))}/></Field><Btn variant="quiet" onClick={()=>setMetadata(m=>m.filter((_,j)=>j!==i))}>Bỏ trường</Btn></div>)}<Btn variant="outline" onClick={()=>setMetadata(m=>[...m,["",""]])}><Plus size={16}/> Thêm trường</Btn></details>
    {error && <p role="alert" className="error">{error}</p>}<div className="form-actions"><Btn variant="outline" onClick={close}>Hủy</Btn><Btn type="submit" disabled={busy}>Lưu hồ sơ</Btn></div>
  </form></Modal>;
}
export function InvestigationForm({params,item,close}:{params:URLSearchParams;item?:Investigation;close?:()=>void}) {
  const {lab,save,busy}=useLab();
  const [error,setError]=useState("");
  const [framework,setFramework]=useState<Framework>(item?.framework??frameworks.find(f=>f===params.get("framework"))??"MBTI");
  const [enneaCandidates,setEnneaCandidates]=useState<string[]>([]);
  const [mbtiCandidates,setMbtiCandidates]=useState<MbtiType[]>([]);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); const values=formValues(e);
    const t=now();
    const question=values.question.trim();
    if(!question) return setError("Viết câu hỏi bạn muốn tìm hiểu.");
    const next:Investigation={id:item?.id??uuid(),profileId:item?.profileId??values.profile,framework,question,
      status:item ? Number(values.status) : 0,paused:item?.paused??false,unresolved:values.unresolved?.trim()??"",created:item?.created??t,updated:t};
    if(!frameworks.includes(next.framework) || !byId(lab.profiles,next.profileId)) return setError("Chọn hồ sơ và hệ typology.");
    let output={...lab,investigations:[...lab.investigations.filter(i=>i.id!==next.id),next]};
    const candidates=framework==="MBTI"?mbtiCandidates:framework==="Enneagram"?enneaCandidates:[...new Set((values.candidates??"").split("\n").map(s=>s.trim()).filter(Boolean))].slice(0,5);
    for (const label of candidates) {
      const type=framework==="MBTI"?readMbtiType(label):undefined;
      output=withHypothesis(output,{id:uuid(),profileId:next.profileId,framework,investigationId:next.id,label,fields:type?mbtiFields(type):framework==="Enneagram"?readEnneagram(label)??{}:{},current:false,created:t,updated:t});
    }
    if(await save(output,item?"Đã lưu điều tra":"Đã mở điều tra")) {close?.(); goto("investigation/"+next.id);}
  }
  const form=<form onSubmit={submit} className="form-stack"><div className="form-grid">
    <Field label="Hồ sơ"><select name="profile" disabled={!!item} defaultValue={item?.profileId??params.get("profile")??SELF}>{lab.profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
    <Field label="Hệ typology"><select name="framework" disabled={!!item} value={framework} onChange={e=>setFramework(e.target.value as Framework)}>{frameworks.map(f=><option key={f}>{f}</option>)}</select></Field></div>
    <Field label="Câu hỏi điều tra"><textarea required name="question" maxLength={400} rows={2} defaultValue={item?.question??""} placeholder="Ví dụ: Bạn A có xu hướng 2E hay 4E khi nói về cảm xúc?"/></Field>
    {item ? <Field label="Trạng thái"><select name="status" defaultValue={item.status}>{statuses.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></Field> :
    framework==="MBTI" ? <div className="form-stack"><MbtiTypePicker label="Type đang cân nhắc (tùy chọn)" selected={mbtiCandidates} onToggle={type=>{
      setMbtiCandidates(current=>current.includes(type)?current.filter(t=>t!==type):current.length<5?[...current,type]:current);
    }}/><p className="subtle">Chọn tối đa 5 type để đối chiếu.</p></div> :
    framework==="Enneagram" ? <div className="form-stack"><Field label="Type đang cân nhắc (tùy chọn)"><select value="" disabled={enneaCandidates.length>=5} onChange={e=>{if(e.target.value)setEnneaCandidates([...enneaCandidates,e.target.value])}}>
      <option value="">Thêm type hoặc type có wing</option>{coreTypes.map(t=><optgroup key={t} label={`Type ${t}`}>{[t,...wings(t).map(w=>t+"w"+w)].map(label=><option key={label} disabled={enneaCandidates.includes(label)}>{label}</option>)}</optgroup>)}</select></Field>
      <div className="tag-row">{enneaCandidates.map(t=><Btn key={t} variant="outline" aria-label={`Bỏ ${t}`} onClick={()=>setEnneaCandidates(enneaCandidates.filter(x=>x!==t))}>{t} ×</Btn>)}</div></div> :
    <Field label="Các giả thuyết ban đầu (tùy chọn)" help="Mỗi dòng một giả thuyết. Bạn có thể để trống khi chưa biết mình nghiêng về đâu."><textarea name="candidates" maxLength={450} rows={3} placeholder={"LEVF\nLFVE"}/></Field>}
    <Field label="Câu hỏi còn mở (tùy chọn)"><textarea name="unresolved" rows={2} maxLength={1200} defaultValue={item?.unresolved??""} placeholder="Bạn cần quan sát thêm điều gì?"/></Field>
    {error && <p role="alert" className="error">{error}</p>}<div className="form-actions">{close && <Btn onClick={close} variant="outline">Hủy</Btn>}<Btn type="submit" disabled={busy}>{item?"Lưu thay đổi":"Bắt đầu điều tra"}</Btn></div></form>;
  return close ? <Modal title="Cập nhật điều tra" close={close}>{form}</Modal> :
    <div className="editor-layout"><PageHead title="Mở điều tra" back="explore" desc="Bắt đầu bằng điều bạn muốn tìm hiểu."/><div className="panel form-panel">{form}</div></div>;
}
export function HypothesisForm({params,item}:{params:URLSearchParams;item?:Hypothesis}) {
  const {lab,save,busy}=useLab();
  const investigation=byId(lab.investigations,item?.investigationId??params.get("investigation")??"");
  const person=item?.profileId??investigation?.profileId??params.get("profile")??SELF;
  const [framework,setFramework]=useState<Framework>(item?.framework??investigation?.framework??(frameworks.includes(params.get("framework") as Framework)?params.get("framework") as Framework:frameworks[0]));
  const [label,setLabel]=useState(item?.label??"");
  const [fields,setFields]=useState(item?.fields??{});
  const [current,setCurrent]=useState(item?.current??false);
  const [error,setError]=useState("");
  const back=investigation?"investigation/"+investigation.id:routeTo("profile/"+person,{tab:"typing",framework});
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const type=framework==="MBTI"?readMbtiType(label):undefined;
    if (framework==="MBTI"&&!type) return setError("Chọn một trong 16 type MBTI.");
    if (framework==="Enneagram"&&!readEnneagram(label)) return setError("Chọn type Enneagram.");
    if (!label.trim()) return setError("Nhập tên giả thuyết hoặc tạo từ công cụ của hệ.");
    const investigationId=investigation?.id??"";
    const anotherType=!!item&&(type?readMbtiType(item.label)!==type:framework==="Enneagram"&&item.label!==label);
    const hasLinkedAnalysis=!!item&&lab.analyses.some(a=>a.hypothesisId===item.id||a.compareId===item.id);
    // A different type gets its own hypothesis when earlier reasoning refers to this one.
    const existing=(anotherType&&hasLinkedAnalysis?undefined:item) ??
      (type?lab.hypotheses.find(h=>h.profileId===person&&h.investigationId===investigationId&&h.framework==="MBTI"&&readMbtiType(h.label)===type):undefined);
    const t=now();
    const next:Hypothesis={id:existing?.id??uuid(),profileId:person,investigationId,framework,
      label:type??label.trim(),fields:type?mbtiFields(type):fields,current,created:existing?.created??t,updated:t};
    if(await save(withHypothesis(lab,next),"Đã lưu giả thuyết vào hồ sơ")) goto(back);
  }
  return <div className="editor-layout"><PageHead title={item?"Sửa giả thuyết":"Tạo giả thuyết"} desc={profileName(lab,person)} back={back}/>
    <form className="panel form-panel form-stack" onSubmit={submit}>
      <Field label="Hệ typology"><select value={framework} disabled={!!item||!!investigation} onChange={e=>{setFramework(e.target.value as Framework);setFields({});setLabel("");}}>{frameworks.map(f=><option key={f}>{f}</option>)}</select></Field>
      <FrameworkTool key={framework} framework={framework} fields={fields} label={label} onChange={(next,nextLabel)=>{setFields(next);if(nextLabel!==undefined)setLabel(nextLabel)}}/>
      {framework!=="MBTI"&&framework!=="Enneagram"&&<Field label="Giả thuyết"><input required maxLength={100} value={label} onChange={e=>setLabel(e.target.value)} placeholder="Nhập nhãn hoặc giả thuyết tạm thời"/></Field>}
      <label className="check-row"><input type="checkbox" checked={current} onChange={e=>setCurrent(e.target.checked)}/> Đặt làm giả thuyết hiện tại trong hồ sơ</label>
      {error && <p role="alert" className="error">{error}</p>}<div className="form-actions"><Btn type="submit" disabled={busy}><Check size={17}/> Lưu giả thuyết</Btn></div>
    </form></div>;
}

export function AnalysisForm({params,item}:{params:URLSearchParams;item?:Analysis}) {
  const {lab,busy,save,capture}=useLab();
  const mission=daily().find(m=>m.id===params.get("mission"));
  const initialObs=byId(lab.observations,params.get("observation")??"");
  const initialInv=byId(lab.investigations,item?.investigationId??params.get("investigation")??"");
  const startingPerson=item?.profileId||initialInv?.profileId||initialObs?.profileId||params.get("profile")||SELF;
  const startingFramework=item?.framework??initialInv?.framework??mission?.framework??frameworks.find(f=>f===params.get("framework"))??"MBTI";
  const suppliedQuote=lab.evidence.find(e=>e.id===params.get("evidence") && e.observationId===initialObs?.id);
  const suppliedHypothesis=lab.hypotheses.find(h=>h.id===params.get("hypothesis") && h.profileId===startingPerson && h.framework===startingFramework);
  const mbti=startingFramework==="MBTI";
  const startingHypothesis=byId(lab.hypotheses,item?.hypothesisId??"")??suppliedHypothesis;
  const startingType=mbti?(item?.mbti?.type??readMbtiType(startingHypothesis?.label)??""):"";
  const [mbtiType,setMbtiType]=useState<MbtiType|"">(startingType);
  const [mbtiFunction,setMbtiFunction]=useState<CognitiveFunction|"">(readMbtiFunction(startingType||undefined,item?.mbti?.function??params.get("function")??item?.concept)??"");
  const [rivalType,setRivalType]=useState<MbtiType|"">(mbti?readMbtiType(byId(lab.hypotheses,item?.compareId??"")?.label)??"":"");
  const [person,setPerson]=useState(startingPerson);
  const [framework,setFramework]=useState<Framework>(startingFramework);
  const [investigationId,setInvestigation]=useState(initialInv?.id??"");
  const [obs,setObs]=useState<string[]>(item?.observationIds??(initialObs?[initialObs.id]:[]));
  const [quotes,setQuotes]=useState<string[]>(item?.evidenceIds??(suppliedQuote?[suppliedQuote.id]:[]));
  const [hypothesis,setHypothesis]=useState(item?.hypothesisId??suppliedHypothesis?.id??"");
  const [rival,setRival]=useState(item?.compareId??"");
  const [error,setError]=useState("");
  const [concept,setConcept]=useState(item?.concept??"");
  const [reasoning,setReasoning]=useState(item?.reasoning??"");
  const [aspect,setAspect]=useState("L");
  const [position,setPosition]=useState("1");
  const [search,setSearch]=useState("");
  const [picker,setPicker]=useState(!initialObs && !item?.observationIds.length);
  const candidates=lab.hypotheses.filter(h=>h.profileId===person && h.framework===framework && (!h.investigationId || !investigationId || h.investigationId===investigationId));
  const available=lab.observations.filter(o=>(!o.archived || obs.includes(o.id)) && (!o.profileId || o.profileId===person));
  const chosenQuotes=lab.evidence.filter(e=>quotes.includes(e.id));
  const selectedSources=lab.observations.filter(o=>obs.includes(o.id)&&!chosenQuotes.some(e=>e.observationId===o.id));
  const back=initialInv?"investigation/"+initialInv.id:initialObs?"observation/"+initialObs.id:item?"analysis/"+item.id:params.get("profile")?"profile/"+params.get("profile")+"?tab=typing":"inbox";
  const toggle=(array:string[],id:string)=>array.includes(id)?array.filter(v=>v!==id):[...array,id];
  function toggleSource(id:string) {
    setObs(current=>toggle(current,id));
    if(obs.includes(id))setQuotes(current=>current.filter(q=>!lab.evidence.some(e=>e.id===q&&e.observationId===id)));
  }
  function toggleQuote(id:string,source:string) {
    setQuotes(current=>toggle(current,id));
    if(!obs.includes(source))setObs(current=>[...current,source]);
  }
  function removeQuote(id:string,source:string) {
    setQuotes(current=>current.filter(q=>q!==id));
    if(!chosenQuotes.some(e=>e.id!==id&&e.observationId===source))setObs(current=>current.filter(o=>o!==source));
  }
  function resolveMbtiHypothesis(data:typeof lab,type:MbtiType,preferred:string,t:string) {
    const matching=candidates.filter(h=>readMbtiType(h.label)===type);
    const existing=matching.find(h=>h.id===preferred)??matching.find(h=>h.investigationId===investigationId)??matching.find(h=>h.current)??matching[0];
    if (existing) return {data,id:existing.id};
    const id=uuid();
    return {data:withHypothesis(data,{id,profileId:person,investigationId,framework:"MBTI",
      label:type,fields:mbtiFields(type),current:false,created:t,updated:t}),id};
  }
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); const v=formValues(e); const t=now();
    let data=lab;
    let target=hypothesis;
    let compare=rival;
    if (framework==="MBTI") {
      if (!mbtiType) return setError("Chọn type MBTI đang phân tích.");
      if (!mbtiFunction||!readMbtiFunction(mbtiType,mbtiFunction)) return setError("Chọn cognitive function trong stack của type đó.");
      const main=resolveMbtiHypothesis(data,mbtiType,hypothesis,t);
      data=main.data;
      target=main.id;
      compare="";
      if (rivalType) {
        const other=resolveMbtiHypothesis(data,rivalType,rival,t);
        data=other.data;
        compare=other.id;
      }
    }
    const a:Analysis={id:item?.id??uuid(),profileId:person,framework,investigationId,concept:concept.trim(),hypothesisId:target,compareId:compare,
      ...(framework==="MBTI"&&mbtiType&&mbtiFunction?{mbti:{type:mbtiType,function:mbtiFunction}}:{}),
      reasoning:reasoning.trim(),stance:v.stance as Stance,alternative:v.alternative?.trim()??"",contrast:v.contrast?.trim()??"",
      observationIds:obs,evidenceIds:quotes,missionId:item?.missionId??mission?.id??"",created:item?.created??t,updated:t};
    const problem=analysisProblem(data,a); if(problem) return setError(problem);
    const inv=byId(lab.investigations,investigationId);
    const next={...data,analyses:[...data.analyses.filter(x=>x.id!==a.id),a],investigations:inv ? lab.investigations.map(i=>i.id===inv.id?{...i,status:i.status===0?1:i.status,updated:t}:i):lab.investigations};
    if(await save(next,"Đã lưu lập luận")) goto("analysis/"+a.id);
  }
  return <div className="editor-layout reference-editor">
    <header className="reference-top"><a className="round-action" href={`#${back}`} aria-label="Quay lại"><ArrowLeft size={24}/></a><h1>{item?"Sửa lập luận":"Tạo lập luận"}</h1></header>
    <div className="editor-hint"><Info size={19}/><p>{mission?.prompt??initialInv?.question??"Nhận XP khi liên kết dẫn chứng với lập luận và một giả thuyết hoặc khái niệm."}</p></div>
    <form className="reference-analysis" onSubmit={submit}>
      <details className="soft-details analysis-context"><summary><span>{profileName(lab,person)} · {framework}</span><small>Đổi hồ sơ hoặc hệ</small></summary>
        <div className="form-grid"><Field label="Hồ sơ"><select value={person} disabled={!!initialInv||mission?.mode==="Bản thân"} onChange={e=>{setPerson(e.target.value);setObs([]);setQuotes([]);setHypothesis("");setRival("");setMbtiType("");setMbtiFunction("");setRivalType("");setInvestigation("");}}>
          {lab.profiles.filter(p=>mission?.mode!=="Người khác"||p.id!==SELF||p.id===person).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Hệ typology"><select value={framework} disabled={!!initialInv||!!mission} onChange={e=>{setFramework(e.target.value as Framework);setHypothesis("");setRival("");setInvestigation("");}}>{frameworks.map(f=><option key={f}>{f}</option>)}</select></Field></div>
        {!initialInv && <Field label="Điều tra liên quan"><select value={investigationId} onChange={e=>{setInvestigation(e.target.value);setHypothesis("");setRival("");}}><option value="">Phân tích độc lập</option>{lab.investigations.filter(i=>i.profileId===person && i.framework===framework).map(i=><option key={i.id} value={i.id}>{i.question}</option>)}</select></Field>}
      </details>
      {framework==="MBTI"&&<section className="mbti-analysis-context" aria-label="Type và cognitive function">
        <MbtiTypeSelect label="Type MBTI đang phân tích" value={mbtiType} onChange={type=>{
          if(type!==mbtiType){setMbtiType(type);setMbtiFunction("");}
          if(type===rivalType)setRivalType("");
        }}/>
        {mbtiType&&<><strong>Chọn function trong stack của {mbtiType}</strong>
          <MbtiStackView type={mbtiType} value={mbtiFunction} onSelect={setMbtiFunction}/>
          {mbtiFunction&&<p className="tip">{functionQuestions[mbtiFunction]}</p>}</>}
      </section>}
      <section className="analysis-step" aria-labelledby="step-evidence">
        <div className="step-title"><h2 id="step-evidence"><span>1.</span> Chọn dẫn chứng</h2><small>Đã chọn: {chosenQuotes.length+selectedSources.length}</small></div>
        {[...chosenQuotes.map(q=>({id:q.id,text:q.quote,context:byId(lab.observations,q.observationId)?.context??"",code:"E"+String(lab.evidence.indexOf(q)+1).padStart(3,"0"),remove:()=>removeQuote(q.id,q.observationId)})),
          ...selectedSources.map(o=>({id:o.id,text:o.legacy?.title||o.text,context:o.context,code:"Quan sát gốc",remove:()=>toggleSource(o.id)}))].map(entry=><div className="evidence-slip picked-slip" key={entry.id}>
          <span className="picked-check"><Check size={16}/></span><div className="picked-content"><div className="tag-row"><b>{entry.code}</b>{entry.context&&<Chip tone="lavender">{entry.context}</Chip>}</div><blockquote>“{entry.text}”</blockquote></div>
          <Btn variant="quiet" aria-label={`Bỏ chọn ${entry.code}`} onClick={entry.remove}><X size={17}/></Btn>
        </div>)}
        <Btn variant="outline" className="picker-trigger" aria-expanded={picker} onClick={()=>setPicker(v=>!v)}>{picker?<Minus size={17}/>:<Plus size={17}/>} {picker?"Thu gọn danh sách":"Thêm dẫn chứng"}</Btn>
        {picker&&<div className="analysis-picker">
          <input type="search" aria-label="Tìm quan sát để liên kết" placeholder="Tìm trong quan sát" value={search} onChange={e=>setSearch(e.target.value)}/>
          <div className="observation-pick">{available.filter(o=>!search || o.text.toLowerCase().includes(search.toLowerCase())||lab.evidence.some(q=>q.observationId===o.id&&q.quote.toLowerCase().includes(search.toLowerCase()))).map(o=><div key={o.id}>
            <label className="check-row"><input type="checkbox" checked={obs.includes(o.id)} onChange={()=>toggleSource(o.id)}/><span><b>{o.context||profileName(lab,o.profileId)}</b>{o.text}</span></label>
            {lab.evidence.filter(q=>q.observationId===o.id).map(q=><label key={q.id} className="check-row quote-pick"><input type="checkbox" checked={quotes.includes(q.id)} onChange={()=>toggleQuote(q.id,o.id)}/><Quote size={13}/>{q.quote}</label>)}
          </div>)}{!available.length && <p className="subtle">Chưa có quan sát phù hợp.</p>}</div>
          <Btn variant="outline" onClick={()=>capture(person)}><Plus size={17}/> Ghi quan sát</Btn>
        </div>}
      </section>
      <section className="analysis-step" aria-labelledby="step-reasoning">
        <div className="step-title"><h2 id="step-reasoning"><span>2.</span> Lập luận &amp; giả thuyết</h2></div>
        <label className="field"><span className="field-counter"><strong>Lập luận <span aria-hidden="true" className="required-mark">*</span></strong><small>{reasoning.length} / 5.000</small></span><textarea rows={4} required maxLength={5000} value={reasoning} onChange={e=>setReasoning(e.target.value)} placeholder="Dẫn chứng này cho bạn biết gì về cách suy nghĩ, động cơ hoặc hành vi của người đó?"/></label>
        {framework!=="MBTI"&&<Field label="Giả thuyết liên quan"><select value={hypothesis} onChange={e=>{setHypothesis(e.target.value);if(e.target.value===rival||!e.target.value)setRival("");}}><option value="">Dùng khái niệm</option>{candidates.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></Field>}
        {framework!=="MBTI"&&(!hypothesis||concept) && <Field label="Khái niệm"><input maxLength={140} value={concept} onChange={e=>setConcept(e.target.value)} placeholder={framework==="Attitudinal Psyche"?"Ví dụ: Emotion, vị trí 2":"Ví dụ: Se hoặc động cơ cốt lõi"}/></Field>}
        {framework==="Attitudinal Psyche" && <details className="soft-details"><summary>Liên kết aspect và vị trí</summary><div className="form-grid"><Field label="Aspect"><select value={aspect} onChange={e=>setAspect(e.target.value)}><option value="L">Logic</option><option value="E">Emotion</option><option value="F">Physics</option><option value="V">Volition</option></select></Field><Field label="Vị trí"><select value={position} onChange={e=>setPosition(e.target.value)}>{["1","2","3","4"].map(x=><option key={x}>{x}</option>)}</select></Field></div><Btn variant="outline" onClick={()=>setConcept(`${position}${aspect}`)}>Dùng {position}{aspect}</Btn></details>}
        <fieldset className="stance-picker"><legend>Mối liên hệ <span className="required-mark" aria-hidden="true">*</span></legend>{Object.entries(stanceLabels).map(([k,v])=><label key={k}><input type="radio" name="stance" value={k} defaultChecked={k===(item?.stance??"unclear")}/>{v}</label>)}</fieldset>
        <details className="soft-details alternatives-box" open={!!item?.alternative||!!item?.compareId||mission?.mode==="Phản biện"}><summary>Giải thích thay thế (tùy chọn)</summary>
          <Field label="Cách giải thích khác"><textarea rows={2} name="alternative" maxLength={2000} defaultValue={item?.alternative??""} placeholder="Hoàn cảnh có thể giải thích chi tiết này như thế nào?"/></Field>
          {framework==="MBTI"?
            <MbtiTypeSelect label="Type MBTI đối chiếu" empty="Chưa chọn" value={rivalType} exclude={mbtiType} onChange={setRivalType}/>:
            <Field label="Giả thuyết đối chiếu"><select disabled={!hypothesis} value={rival} onChange={e=>setRival(e.target.value)}><option value="">Chưa chọn</option>{candidates.filter(h=>h.id!==hypothesis).map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></Field>}
          {(framework==="MBTI"?rivalType:rival) && <Field label="Điểm khác biệt"><textarea rows={2} name="contrast" maxLength={2000} defaultValue={item?.contrast??""} placeholder="Dẫn chứng giúp phân biệt hai giả thuyết ở điểm nào?"/></Field>}
        </details>
      </section>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="analysis-save"><Btn disabled={busy} type="submit"><Sparkles size={19}/> Lưu lập luận</Btn></div>
    </form></div>;
}
