import { useEffect, useState, useRef } from "react";
import { Archive, ArrowDownToLine, ArrowLeft, ArrowRight, Bell, Bookmark, Check, ChevronRight, CircleHelp, Ellipsis, Clock3, Compass, Eye, FileText, Flame, FlaskConical, Folder, Gem, Grid2X2, Layers, Link as LinkIcon, List, Lock, Pause, Pencil, Pin, Play, Plus, Quote, ScanLine, Search, SlidersHorizontal, Sparkles, Target, Trash2, UserRound, Users, X } from "lucide-react";
import { type Analysis, type Framework, type Hypothesis, type Investigation, type Lab, type Observation, type Profile, SELF,
  contexts, daily, dateText, frameworks, newest, now, ranks, relations, removeEntity, shiftDay, stanceLabels, stats, statuses, today, uuid, xpMilestones } from "./domain";
import { MbtiStackView } from "./MbtiControls";
import { functionQuestions, mbtiStack, readMbtiFunction, readMbtiType, type CognitiveFunction } from "./mbti";
import { CaptureForm, InvestigationForm, ProfileForm } from "./Forms";
import { Active, Avatar, Btn, byId, Chip, Empty, Field, fmt, inbox, isAnalyzed, LinkBtn, MiniLink, Modal, PageHead, Portrait, profileName, SearchBox, Section, updated } from "./ui";
import { goto, routeTo, useLab } from "./store";

const missionRoute=(m:ReturnType<typeof daily>[number],lab:Lab)=>routeTo("analysis/new",{mission:m.id,profile:m.mode==="Người khác"?lab.profiles.find(p=>p.id!==SELF)?.id??"":SELF});
const currentTypes=(lab:Lab,id:string)=>lab.hypotheses.filter(h=>h.profileId===id&&h.current);
const profileObservations=(lab:Lab,id:string)=>{
  const linked=new Set(lab.analyses.filter(a=>a.profileId===id).flatMap(a=>a.observationIds));
  return lab.observations.filter(o=>o.profileId===id||linked.has(o.id));
};
const activeCount=(lab:Lab,id:string)=>lab.investigations.filter(i=>i.profileId===id && Active(i.status,i.paused)).length;
const wordTitle=(text:string)=>text.length>90?text.slice(0,87).trim()+"…":text;
const statusChip=(i:Investigation)=><Chip tone={i.paused?"sky":i.status===5?"lime":"lavender"}>{i.paused?"Tạm dừng":statuses[i.status]}</Chip>;

export function Home() {
  const {lab,demo,toggleDemo}=useLab();
  const me=byId(lab.profiles,SELF)!;
  const progress=stats(lab);
  const missions=daily();
  const featured=missions.find(m=>!progress.missions.has(m.id) && (m.mode!=="Người khác" || lab.profiles.some(p=>p.id!==SELF)))??missions[0];
  const done=missions.filter(m=>progress.missions.has(m.id)).length;
  const waiting=inbox(lab);
  const active=newest(lab.investigations.filter(i=>Active(i.status,i.paused))).slice(0,2);
  const people=newest(lab.profiles.filter(p=>p.id!==SELF));
  const next=ranks[progress.rank+1];
  const rank=ranks[progress.rank];
  const percent=next?Math.min(100,100*(progress.xp-rank[1])/(next[1]-rank[1])):100;
  const reward={reason:20,synthesis:30,alternative:30,compare:35,contradict:35}[featured.goal];
  return <div className="reference-home">
    <section className="poster" aria-labelledby="poster-title">
      <div className="poster-art" aria-hidden="true"></div>
      <header className="poster-header"><a href="#home" className="wordmark">Archetype Lab<span className="barcode" aria-hidden="true"/></a>
        <a href="#inbox" className="poster-inbox" aria-label={`Chưa giải mã, ${waiting.length} quan sát`}><Bell size={23}/>{waiting.length>0 && <span>{waiting.length}</span>}</a></header>
      <div className="poster-tape" aria-hidden="true"><span>Quan sát</span><span>Dẫn chứng</span><span>Lập luận</span></div>
      <div className="poster-copy"><h1 id="poster-title">Hiểu mình.<br/>Hiểu người.</h1><p>Ghi chép · Phân tích · Xây dựng hồ sơ</p></div>
    </section>
    <nav className="poster-modes" aria-label="Chọn hồ sơ"><a className="tone-lime" href="#profile/self"><UserRound size={27}/><span>Bản thân</span><ChevronRight size={17}/></a><a className="tone-lavender" href="#profiles?mode=others"><Users size={29}/><span>Người khác</span><ChevronRight size={17}/></a></nav>
    <Section title="Nhiệm vụ hôm nay" className="reference-section" action={<a href="#explore" className="section-jump" aria-label={`${done} trên ${missions.length} nhiệm vụ hoàn thành`}>{done}/{missions.length}<ChevronRight size={18}/></a>}>
      <a className="mission-highlight" href={`#${done===missions.length?"explore":missionRoute(featured,lab)}`}><span className="mission-emblem"><Target size={31}/></span>
        <span className="mission-text"><strong>{featured.title}</strong><span>{featured.prompt}</span><span className="mission-progress" aria-hidden="true"><i style={{width:`${Math.round(100*done/missions.length)}%`}}/></span></span><Chip tone="coral">{progress.missions.has(featured.id)?<><Check size={13}/> Đã xong</>:`+${reward} XP`}</Chip></a>
    </Section>
    <Section title="Tiến trình" className="reference-section"><a href="#me" className="progress-poster">
      <span className="rank-crystal" aria-hidden="true"><Gem size={27}/></span><span className="progress-copy"><strong>Rank {String(progress.rank+1).padStart(2,"0")}</strong><span>{rank[0]}</span><span className="xp-track"><i style={{width:`${percent}%`}}/></span><small>{fmt(progress.xp)}{next?` / ${fmt(next[1])}`:""} XP</small></span>
      <span className="home-streak"><Flame size={17}/>{progress.streak} ngày</span><span className="progress-cutout" aria-hidden="true"/>
    </a></Section>
    {people.length>0 && <Section title="Hồ sơ đang theo dõi" className="reference-section" action={<a className="section-jump" href="#profiles?mode=others">Tất cả ({people.length})<ChevronRight size={18}/></a>}>
      <div className="home-character-strip">{people.slice(0,3).map(p=><ProfileCard key={p.id} p={p} list={false} compact/>)}<a className="character-add" href="#profiles?mode=others&new=1"><Plus size={26}/>Thêm hồ sơ</a></div></Section>}
    {people.some(p=>p.relationship) && <Section title="Nhóm" className="reference-section"><div className="relationship-list">{relations.map((relation,i)=>{
      const count=people.filter(p=>p.relationship===relation).length;
      return count>0&&<a key={relation} href={`#${routeTo("profiles",{mode:"others",group:relation})}`}><span className={`tone-${["lavender","lime","coral","sky"][i%4]} group-icon`}><Folder size={17}/></span><strong>{relation}</strong><span>{count} người</span><ChevronRight size={16}/></a>;
    })}</div></Section>}
    {active.length>0 && <Section title="Điều tra đang mở" className="reference-section" action={<a className="section-jump" href="#explore">Xem tất cả<ChevronRight size={18}/></a>}><div className="short-list">{active.map(i=><InvestigationCard key={i.id} item={i}/>)}</div></Section>}
    {waiting.length>0 && <Section title="Chưa giải mã" className="reference-section" action={<a className="section-jump" href="#inbox">Xem tất cả<ChevronRight size={18}/></a>}><div className="short-list">{waiting.slice(0,2).map(o=><ObservationCard key={o.id} item={o}/>)}</div></Section>}
    {!demo && <div className="demo-callout"><span className="icon-tile tone-lavender"><FlaskConical size={19}/></span><div><b>Thử với hồ sơ mẫu</b><p>Xem ba hồ sơ và một điều tra đang mở.</p></div><Btn variant="outline" onClick={toggleDemo}>Mở chế độ mẫu</Btn></div>}
    <a href="#profile/self" className="home-account"><Avatar profile={me}/><b>{me.name}</b><ChevronRight size={16}/></a>
  </div>;
}

function ProfileCard({p,list,compact=false}:{p:Profile;list:boolean;compact?:boolean}) {
  const {lab}=useLab();
  const typing=currentTypes(lab,p.id);
  const core=["MBTI","Enneagram"].map(f=>typing.find(h=>h.framework===f)).filter((h):h is Hypothesis=>!!h);
  const values=core.length?core:typing.slice(0,2);
  const portrait=p.id===SELF&&!p.portrait?{...p,portrait:"self" as const,color:"lime" as const}:p;
  return <a href={`#profile/${p.id}`} className={`character-card collection-card tone-${p.color} ${list?"list-character":""} ${compact?"compact-character":""}`}>
    <div className="card-art"><Portrait profile={portrait}/>{p.id===SELF&&<span className="profile-pin" aria-label="Hồ sơ cá nhân"><Pin size={16} fill="currentColor"/></span>}</div>
    <div className="character-copy"><h3>{p.name}</h3>{list && <Chip tone={p.id===SELF?"":"lavender"}>{p.id===SELF?"Bản thân":p.relationship||"Người khác"}</Chip>}
      {list ? <div className="typing-labels">{values.map(h=><span key={h.id}><Chip>{h.framework}</Chip><b>{h.label}</b></span>)}{!values.length&&<span className="subtle">Chưa có giả thuyết</span>}</div>:
        <Chip tone="lavender">{values[0]?.label??"Chưa xác định"}</Chip>}
    </div>
  </a>;
}

export function Profiles({params}:{params:URLSearchParams}) {
  const {lab}=useLab();
  const initialMode=params.get("mode")==="others"?"others":"all";
  const [mode,setMode]=useState<"all"|"self"|"others">(initialMode);
  const [query,setQuery]=useState("");const [relation,setRelation]=useState(params.get("group")??"");
  const [stage,setStage]=useState("");const [sort,setSort]=useState("updated");
  const [list,setList]=useState(initialMode==="all");const [newProfile,setNew]=useState(params.get("new")==="1");
  const [searchOpen,setSearchOpen]=useState(false);const [filterOpen,setFilterOpen]=useState(false);
  const people=lab.profiles.filter(p=>p.id!==SELF);
  const collection=mode==="others"?people:mode==="self"?lab.profiles.filter(p=>p.id===SELF):lab.profiles;
  const groups=relations.filter(r=>people.some(p=>p.relationship===r));
  const results=newest(collection).filter(p=>(!query||p.name.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi"))) &&
    (!relation||p.relationship===relation) && (!stage||(stage==="active"?activeCount(lab,p.id)>0:activeCount(lab,p.id)===0)));
  if(sort==="name") results.sort((a,b)=>a.name.localeCompare(b.name,"vi"));
  if(mode==="all"&&sort!=="name") results.sort((a,b)=>Number(b.id===SELF)-Number(a.id===SELF));
  function chooseMode(next:typeof mode) {
    setMode(next);setRelation("");setList(next!=="others");
  }
  return <div className="reference-collection">
    <header className="reference-top"><a className="round-action" href="#home" aria-label="Về trang chủ"><ArrowLeft size={24}/></a><h1>{mode==="others"?"Người khác":"Hồ sơ"}</h1><div className="reference-actions">
      <Btn variant="quiet" aria-label="Tìm hồ sơ" aria-pressed={searchOpen} onClick={()=>setSearchOpen(v=>!v)}><Search size={21}/></Btn>
      <Btn variant="quiet" aria-label="Bộ lọc hồ sơ" aria-expanded={filterOpen} onClick={()=>setFilterOpen(v=>!v)}><SlidersHorizontal size={21}/></Btn>
    </div></header>
    <nav className="collection-tabs" aria-label="Loại hồ sơ">{([
      ["all","Tất cả",lab.profiles.length],["self","Bản thân",lab.profiles.length-people.length],["others","Người khác",people.length],
    ] as const).map(([key,label,count])=><button type="button" key={key} className={mode===key?"active":""} aria-pressed={mode===key} onClick={()=>chooseMode(key)}>{label} ({count})</button>)}</nav>
    {(mode==="others"||filterOpen) && <div className="collection-filters">
      {mode!=="self" && <div className="filter-pills" aria-label="Nhóm hồ sơ"><button type="button" className={!relation?"active":""} aria-pressed={!relation} onClick={()=>setRelation("")}>Tất cả ({collection.length})</button>{groups.map(r=><button type="button" key={r} className={relation===r?"active":""} aria-pressed={relation===r} onClick={()=>setRelation(r)}>{r} ({people.filter(p=>p.relationship===r).length})</button>)}</div>}
      {filterOpen && <select aria-label="Trạng thái điều tra" value={stage} onChange={e=>setStage(e.target.value)}><option value="">Mọi trạng thái</option><option value="active">Đang điều tra</option><option value="inactive">Không có điều tra đang mở</option></select>}
    </div>}
    {searchOpen && <SearchBox value={query} onChange={setQuery} placeholder="Tìm tên hồ sơ"/>}
    <div className="collection-tools"><div className="view-toggle"><Btn variant={!list?"primary":"quiet"} aria-label="Dạng thẻ" aria-pressed={!list} onClick={()=>setList(false)}><Grid2X2 size={19}/></Btn><Btn variant={list?"primary":"quiet"} aria-label="Dạng danh sách" aria-pressed={list} onClick={()=>setList(true)}><List size={20}/></Btn></div>
      <label className="sort-label">Sắp xếp <select value={sort} onChange={e=>setSort(e.target.value)}><option value="updated">Cập nhật gần nhất</option><option value="name">Theo tên</option></select></label></div>
    {results.length>0 ? <div className={list?"profile-list collection-list":"character-grid collection-grid"}>
      {results.map(p=><ProfileCard key={p.id} p={p} list={list}/>)}{!list&&mode!=="self"&&<button className="character-add" type="button" onClick={()=>setNew(true)}><Plus size={29}/> Thêm hồ sơ</button>}</div>:
      <Empty title={query||relation||stage?"Không tìm thấy hồ sơ phù hợp":"Chưa có hồ sơ người khác"} sub={query||relation||stage?"Thử điều chỉnh bộ lọc.":"Bạn có thể bắt đầu bằng một tên hoặc biệt danh."}/>}
    {(list||!results.length) && <div className="collection-create"><Btn onClick={()=>setNew(true)}><Plus size={19}/> Tạo hồ sơ</Btn></div>}
    {newProfile && <ProfileForm close={()=>setNew(false)}/>}
  </div>;
}

const profileTabs=[["overview","Tổng quan"],["typing","Phân tích"],["evidence","Dẫn chứng"],["journey","Ghi chép"]];
export function ProfilePage({p,tab,initialFramework}:{p:Profile;tab:string;initialFramework:string}) {
  const {lab,demo,capture}=useLab();
  const [editing,setEditing]=useState(false);
  const [menu,setMenu]=useState(false);
  const typing=currentTypes(lab,p.id);
  const observations=newest(profileObservations(lab,p.id));
  const related=newest(lab.investigations.filter(i=>i.profileId===p.id));
  const records=newest(lab.analyses.filter(a=>a.profileId===p.id));
  const hypotheses=lab.hypotheses.filter(h=>h.profileId===p.id);
  const evidence=lab.evidence.filter(e=>observations.some(o=>o.id===e.observationId));
  const awarded=lab.awards.filter(a=>records.some(r=>r.id===a.analysisId)).reduce((sum,a)=>sum+a.xp,0);
  const histIds=new Set(hypotheses.map(h=>h.id));
  const info=Object.entries(p.info).filter(([key])=>key!=="Sở thích");
  const hobbies=p.info["Sở thích"]?.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean)??[];
  const timeline=[
    ...observations.map(o=>({id:o.id,at:o.created,type:"Quan sát",title:wordTitle(o.text),to:"observation/"+o.id})),
    ...records.map(a=>({id:a.id,at:a.created,type:"Lập luận",title:a.concept||byId(hypotheses,a.hypothesisId)?.label||a.framework,to:"analysis/"+a.id})),
    ...evidence.map(e=>({id:e.id,at:e.created,type:"Dẫn chứng",title:e.quote,to:"observation/"+e.observationId})),
    ...lab.revisions.filter(r=>histIds.has(r.hypothesisId)).map(r=>({id:r.id,at:r.created,type:"Cập nhật giả thuyết",title:r.label,to:`hypothesis/${r.hypothesisId}/edit`})),
    ...related.filter(i=>i.status===5).map(i=>({id:i.id,at:i.updated,type:"Hoàn thành điều tra",title:i.question,to:"investigation/"+i.id})),
  ].sort((a,b)=>b.at.localeCompare(a.at));
  const portrait=p.id===SELF&&!p.portrait?{...p,portrait:"self" as const}:p;
  return <div className="reference-dossier">
    <header className="reference-top"><a className="round-action" href="#profiles" aria-label="Về bộ sưu tập"><ArrowLeft size={24}/></a><span className="screen-kicker">Hồ sơ</span>
      <div className="reference-actions"><Btn variant="quiet" aria-label="Tùy chọn hồ sơ" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Ellipsis size={25}/></Btn>
      {menu && <div className="profile-menu"><Btn variant="quiet" onClick={()=>{setEditing(true);setMenu(false)}}><Pencil size={16}/> Chỉnh sửa hồ sơ</Btn><Btn variant="quiet" onClick={()=>{capture(p.id);setMenu(false)}}><Plus size={17}/> Ghi quan sát</Btn></div>}</div>
    </header>
    <header className={`dossier-poster tone-${p.color}`} data-portrait={portrait.portrait}>
      <div className="dossier-art" aria-hidden="true"><Portrait profile={portrait}/></div>
      <div className="dossier-caption"><h1>{p.name}</h1><div className="tag-row"><Chip>{p.id===SELF?"Bản thân":p.relationship||"Người khác"}{p.info["Tuổi"]?` · ${p.info["Tuổi"]} tuổi`:""}</Chip>{demo && <Chip tone="lavender">Hồ sơ mẫu</Chip>}</div><span className="barcode" aria-hidden="true"/></div>
    </header>
    <nav className="dossier-tabs" aria-label="Các tab hồ sơ">{profileTabs.map(([key,label])=><a className={tab===key?"active":""} aria-current={tab===key?"page":undefined} href={`#profile/${p.id}?tab=${key}`} key={key}>{label}</a>)}</nav>
    {tab==="overview" && <div className="dossier-content">
      <Section title="Thông tin cơ bản" className="reference-section" action={<Btn variant="quiet" aria-label="Sửa thông tin" onClick={()=>setEditing(true)}><Pencil size={17}/></Btn>}>
        {info.length||p.relationship?<dl className="basic-profile">{info.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}{p.relationship&&<div><dt>Mối quan hệ</dt><dd>{p.relationship}</dd></div>}</dl>:
        <Empty title="Chưa có thông tin cá nhân" sub="Thêm những thông tin bạn muốn lưu về hồ sơ này."/>}</Section>
      {(hobbies.length>0) && <Section title="Sở thích" className="reference-section"><div className="tag-row">{hobbies.map((h,i)=><Chip key={i} tone="lavender">{h}</Chip>)}</div></Section>}
      <Section title="Giả thuyết nổi bật" className="reference-section" action={<a className="section-jump" href={`#profile/${p.id}?tab=typing`}>Phân tích<ChevronRight size={17}/></a>}>
        {typing.length?<div className="hypothesis-previews">{typing.slice(0,3).map(h=><a key={h.id} href={`#${routeTo("profile/"+p.id,{tab:"typing",framework:h.framework})}`}><Chip tone="lavender">{h.framework}</Chip><b>{h.label}</b><ChevronRight size={17}/></a>)}</div>:<Empty title="Chưa có giả thuyết hiện tại"/>}
      </Section>
      <Section title="Tiến trình phân tích" className="reference-section"><dl className="profile-metrics"><div><dd>{evidence.length}</dd><dt>Dẫn chứng</dt></div><div><dd>{records.length}</dd><dt>Lập luận</dt></div><div><dd>{fmt(awarded)} XP</dd><dt>Đã nhận</dt></div></dl></Section>
      <Section title="Điều tra" className="reference-section" action={<MiniLink to={routeTo("investigation/new",{profile:p.id})}>Mở điều tra</MiniLink>}>{related.length?<div className="short-list">{related.map(i=><InvestigationCard key={i.id} item={i}/>)}</div>:<Empty title="Chưa có điều tra về hồ sơ này"/>}</Section>
    </div>}
    {tab==="typing" && <ProfileAnalysis key={initialFramework} p={p} hypotheses={hypotheses} investigations={related} analyses={records} initialFramework={initialFramework}/>}
    {tab==="evidence" && <ProfileEvidence p={p} observations={observations} analyses={records}/>}
    {tab==="journey" && <Section title="Dòng thời gian" className="reference-section" action={<Btn variant="outline" onClick={()=>capture(p.id)}><Plus size={17}/> Ghi quan sát</Btn>}>{timeline.length?<ol className="timeline">{timeline.map(row=><li key={row.id}><Chip tone="lavender">{row.type}</Chip><a href={`#${row.to}`}>{row.title}</a><small>{dateText(row.at)}</small></li>)}</ol>:<Empty title="Chưa có hoạt động trong hồ sơ này"/>}</Section>}
    {p.id!==SELF && tab==="overview" && <div className="delete-row"><DeleteControl kind="profile" id={p.id} to="profiles" label="Xóa hồ sơ" /></div>}
    {editing && <ProfileForm item={p} close={()=>setEditing(false)}/>}
  </div>;
}

function ProfileAnalysis({p,hypotheses,investigations,analyses,initialFramework}:{p:Profile;hypotheses:Hypothesis[];investigations:Investigation[];analyses:Analysis[];initialFramework:string}) {
  const {lab}=useLab();
  const [framework,setFramework]=useState<Framework>(frameworks.find(f=>f===initialFramework)??"MBTI");
  const [more,setMore]=useState(false);
  const [inspecting,setInspecting]=useState("");
  const [focusedFunction,setFocusedFunction]=useState<CognitiveFunction|"">("");
  const primaryFrameworks=["MBTI","Enneagram","Tritype","Socionics"] as const;
  const additionalFrameworks=["Instinctual Variants","Attitudinal Psyche"] as const;
  const isAdditional=additionalFrameworks.some(f=>f===framework);
  const candidates=newest(hypotheses.filter(h=>h.framework===framework));
  const current=candidates.find(h=>h.current);
  const allRecords=analyses.filter(a=>a.framework===framework);
  const related=investigations.filter(i=>i.framework===framework);
  const investigation=current&&byId(related,current.investigationId);
  const typologyPath=routeTo("hypothesis/new",{profile:p.id,framework});
  const typed=framework==="MBTI"?candidates.filter(h=>readMbtiType(h.label)):[];
  const inspected=byId(typed,inspecting)??typed.find(h=>h.current)??typed[0];
  const inspectedType=readMbtiType(inspected?.label);
  const activeFunction=readMbtiFunction(inspectedType,focusedFunction);
  const stackType=framework==="MBTI"?readMbtiType(current?.label):undefined;
  const countFor=(fn:CognitiveFunction)=>allRecords.filter(a=>matchesFunction(a,fn)).length;
  function matchesFunction(a:Analysis,fn:CognitiveFunction) {
    if(a.mbti) return a.mbti.type===inspectedType && a.mbti.function===fn;
    return readMbtiType(byId(hypotheses,a.hypothesisId)?.label)===inspectedType && readMbtiFunction(inspectedType,a.concept)===fn;
  }
  const records=activeFunction?allRecords.filter(a=>matchesFunction(a,activeFunction)):allRecords;
  const target=framework==="MBTI"?inspected:current;
  const analysisPath=routeTo("analysis/new",{profile:p.id,framework,hypothesis:target?.id??"",investigation:target?.investigationId??"",function:activeFunction??""});
  return <div className="dossier-content">
    <Section title="Giả thuyết typology" className="reference-section">
      <div className="framework-strip dossier-frameworks" aria-label="Hệ typology">{primaryFrameworks.map(f=><button key={f} type="button" className={framework===f?"active":""} aria-pressed={framework===f} onClick={()=>{setFramework(f);setMore(false)}}>{f}</button>)}
        <button type="button" className={isAdditional?"active":""} aria-label="Hệ typology khác" aria-expanded={more} onClick={()=>setMore(v=>!v)}>{isAdditional?(framework==="Attitudinal Psyche"?"AP":"IV"):<Ellipsis size={19}/>}</button></div>
      {more&&<div className="framework-strip extra-frameworks">{additionalFrameworks.map(f=><button key={f} type="button" className={framework===f?"active":""} aria-pressed={framework===f} onClick={()=>{setFramework(f);setMore(false)}}>{f}</button>)}</div>}
      {current?<article className="hypothesis-feature"><div><small>Giả thuyết hiện tại</small><strong>{current.label}</strong>{stackType&&<p>{mbtiStack(stackType).join(" – ")}</p>}</div>
        <div className="hypothesis-aside"><a href={`#hypothesis/${current.id}/edit`} className="round-action" aria-label="Sửa giả thuyết hiện tại"><Pencil size={17}/></a>
          <Chip tone="lavender">{investigation?statuses[investigation.status]:"Giả thuyết"}</Chip></div>
      </article>:<div className="hypothesis-feature no-current"><div><small>{framework}</small><p>Chưa có giả thuyết hiện tại.</p></div><LinkBtn to={typologyPath}><Plus size={16}/> Tạo giả thuyết</LinkBtn></div>}
      {candidates.length>0 && <details className="soft-details alternatives-list"><summary>Giả thuyết và lịch sử</summary>{candidates.map(h=><HypothesisRow key={h.id} item={h}/>)}<MiniLink to={typologyPath}>Thêm giả thuyết</MiniLink></details>}
    </Section>
    {inspectedType&&<Section title={`Cognitive functions · ${inspectedType}`} className="reference-section">
      <div className="mbti-function-panel">
        {typed.length>1&&<Field label="Giả thuyết đang xem"><select value={inspected!.id} onChange={e=>{setInspecting(e.target.value);setFocusedFunction("");}}>
          {typed.map(h=><option key={h.id} value={h.id}>{h.label}{h.current?" · Hiện tại":""}</option>)}</select></Field>}
        <MbtiStackView type={inspectedType} value={activeFunction} counts={countFor} onSelect={fn=>setFocusedFunction(activeFunction===fn?"":fn)}/>
        <p className="tip">{activeFunction?functionQuestions[activeFunction]:"Chọn một function để xem những lập luận liên kết."}</p>
      </div>
    </Section>}
    <Section title={activeFunction?`Lập luận về ${activeFunction} (${records.length})`:`Lập luận (${records.length})`} className="reference-section" action={<LinkBtn to={analysisPath}><Plus size={17}/> {activeFunction?`Thêm lập luận ${activeFunction}`:"Thêm lập luận"}</LinkBtn>}>
      {records.length?<div className="reasoning-stack">{records.map(a=>{
        const quote=lab.evidence.find(e=>a.evidenceIds.includes(e.id));
        const obs=byId(lab.observations,a.observationIds[0]??"");
        return <a className={`reasoning-preview stance-${a.stance}`} href={`#analysis/${a.id}`} key={a.id}>
          <div className="reasoning-tag"><span>{a.stance==="support"?<Check size={14}/>:a.stance==="contradict"?<X size={14}/>:<CircleHelp size={14}/>}</span>{stanceLabels[a.stance]}<ChevronRight size={16}/></div>
          <h3>{a.concept||(a.mbti?`${a.mbti.type} · ${a.mbti.function}`:byId(hypotheses,a.hypothesisId)?.label||a.framework)}</h3>
          {a.mbti&&a.concept&&<div><Chip tone="lavender">{a.mbti.type} · {a.mbti.function}</Chip></div>}<p>{a.reasoning}</p>
          {(quote||obs)&&<blockquote><span>{quote?.quote??wordTitle(obs!.text)}</span><LinkIcon size={15}/></blockquote>}
        </a>;
      })}</div>:<Empty title="Chưa có lập luận" sub="Chọn một dẫn chứng để bắt đầu xem xét giả thuyết."/>}
    </Section>
    {related.length>0&&<Section title="Điều tra liên quan" className="reference-section"><div className="short-list">{related.map(i=><InvestigationCard key={i.id} item={i}/>)}</div></Section>}
  </div>;
}

function ProfileEvidence({p,observations,analyses}:{p:Profile;observations:Observation[];analyses:Analysis[]}) {
  const {lab,capture}=useLab();
  const [filter,setFilter]=useState<"all"|"support"|"contradict"|"raw">("all");
  const [query,setQuery]=useState("");const [advanced,setAdvanced]=useState(false);
  const [context,setContext]=useState("");const [after,setAfter]=useState("");const [framework,setFramework]=useState("");
  const [picking,setPicking]=useState(false);
  const active=observations.filter(o=>!o.archived);
  const sources=new Map(active.map(o=>[o.id,o]));
  const raw=active.filter(o=>(!context||o.context===context)&&(!after||today(o.when)>=after));
  const displayed=lab.evidence.filter(e=>raw.some(o=>o.id===e.observationId)).map(e=>({
    ...e,source:sources.get(e.observationId)!,
    related:analyses.filter(a=>a.evidenceIds.includes(e.id)),
    code:"E"+String(lab.evidence.indexOf(e)+1).padStart(3,"0"),
  }));
  const results=displayed.filter(e=>(filter==="all"||e.related.some(a=>a.stance===filter))&&(!framework||e.related.some(a=>a.framework===framework))&&
    (!query||`${e.code} ${e.quote} ${e.source.context}`.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi"))));
  function addEvidence() {
    if(!active.length) {capture(p.id,"profile/"+p.id+"?tab=evidence");return;}
    if(active.length===1) {goto(routeTo("observation/"+active[0].id,{focus:"evidence"}));return;}
    setPicking(true);
  }
  return <div className="dossier-content evidence-index">
    <Section title="Dẫn chứng" className="reference-section" action={<Btn variant="quiet" aria-label="Bộ lọc dẫn chứng" aria-expanded={advanced} onClick={()=>setAdvanced(v=>!v)}><SlidersHorizontal size={20}/></Btn>}>
      <div className="filter-pills">
      {([["all","Tất cả",displayed.length],["support","Ủng hộ",displayed.filter(e=>e.related.some(a=>a.stance==="support")).length],
        ["contradict","Mâu thuẫn",displayed.filter(e=>e.related.some(a=>a.stance==="contradict")).length],["raw","Quan sát gốc",raw.length]] as const).map(([key,label,count])=><button key={key} type="button" className={filter===key?"active":""} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label} ({count})</button>)}
      </div>
      {advanced&&<div className="filters">
        <SearchBox value={query} onChange={setQuery} placeholder="Tìm đoạn trích hoặc quan sát"/>
        <select aria-label="Bối cảnh" value={context} onChange={e=>setContext(e.target.value)}><option value="">Mọi bối cảnh</option>{contexts.map(c=><option key={c}>{c}</option>)}</select>
        <select aria-label="Hệ typology" value={framework} onChange={e=>setFramework(e.target.value)}><option value="">Mọi hệ typology</option>{frameworks.map(f=><option key={f}>{f}</option>)}</select>
        <label className="filter-date">Từ ngày <input type="date" value={after} onChange={e=>setAfter(e.target.value)}/></label>
      </div>}
      {filter==="raw"?<div className="short-list">{raw.filter(o=>(!query||o.text.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi")))&&(!framework||analyses.some(a=>a.framework===framework&&a.observationIds.includes(o.id)))).map(o=><ObservationCard key={o.id} item={o}/>)}</div>:
      <div className="evidence-stack">{results.map(e=><article key={e.id} className="evidence-slip">
        <div className="evidence-slip-top"><b>{e.code}</b>{e.source.context&&<Chip tone="lavender">{e.source.context}</Chip>}<a className="round-action" href={`#observation/${e.source.id}`} aria-label="Xem quan sát gốc"><LinkIcon size={17}/></a></div>
        <blockquote>“{e.quote}”</blockquote><div className="evidence-slip-bottom"><small>{e.source.source||"Quan sát"} · {dateText(e.source.when)}</small><a className="mini-link" href={`#${routeTo("analysis/new",{profile:p.id,observation:e.source.id,evidence:e.id})}`}>Phân tích<ChevronRight size={15}/></a></div>
      </article>)}{!results.length&&<Empty title="Chưa có dẫn chứng phù hợp" sub="Chọn một đoạn nguyên văn từ quan sát gốc."/>}</div>}
      <div className="evidence-add-bar"><Btn onClick={addEvidence}><Plus size={18}/> Thêm dẫn chứng</Btn></div>
    </Section>
    {picking&&<Modal title="Chọn quan sát để trích dẫn" close={()=>setPicking(false)}><div className="short-list">{active.map(o=><a key={o.id} className="record-row" href={`#${routeTo("observation/"+o.id,{focus:"evidence"})}`}><span className="icon-tile tone-lavender"><Quote size={17}/></span><div><b>{wordTitle(o.text)}</b><small>{dateText(o.when)}</small></div><ChevronRight size={17}/></a>)}</div></Modal>}
  </div>;
}

function HypothesisRow({item}:{item:Hypothesis}) {
  const {lab}=useLab();
  const analyses=lab.analyses.filter(a=>a.hypothesisId===item.id||a.compareId===item.id);
  const revisions=[...lab.revisions.filter(r=>r.hypothesisId===item.id)].reverse();
  return <details className="hypothesis-row"><summary><b>{item.label}</b><Chip tone={item.current?"lime":"sky"}>{item.current?"Hiện tại":"Phương án khác"}</Chip></summary>
    <div className="hypothesis-content">{analyses.length?analyses.map(a=><a className="linked-row" href={`#analysis/${a.id}`} key={a.id}><Quote size={16}/>{stanceLabels[a.stance]} · {a.observationIds.length} quan sát<ArrowRight size={15}/></a>):<p className="subtle">Chưa có lập luận liên kết.</p>}
      {revisions.length>0 && <details className="soft-details"><summary>Lịch sử sửa · {revisions.length}</summary>{revisions.map(r=><p className="revision" key={r.id}>{dateText(r.created)} · {r.label}{r.current?" · Hiện tại":""}</p>)}</details>}
      <div className="head-actions"><MiniLink to={`hypothesis/${item.id}/edit`}>Sửa giả thuyết</MiniLink><DeleteControl kind="hypothesis" id={item.id} label="Xóa" /></div></div>
    </details>;
}
export function ObservationCard({item}:{item:Observation}) {
  const {lab}=useLab();
  return <a className="record-row" href={`#observation/${item.id}`}><span className="icon-tile tone-sky"><FileText size={19}/></span><div><b>{wordTitle(item.text)}</b><small>{profileName(lab,item.profileId)}{item.context?" · "+item.context:""} · {dateText(item.when)}</small></div>
    <Chip tone={item.archived?"sky":isAnalyzed(lab,item.id)?"lime":"lavender"}>{item.archived?"Đã lưu trữ":isAnalyzed(lab,item.id)?"Đã phân tích":"Chưa giải mã"}</Chip><ArrowRight size={16}/></a>;
}
export function InboxPage() {
  const {lab,capture}=useLab();
  const [view,setView]=useState("unread");const [search,setSearch]=useState("");
  const items=newest(lab.observations.filter(o=>(view==="archived"?o.archived:!o.archived&&(view==="all"||!isAnalyzed(lab,o.id))) && (!search||o.text.toLowerCase().includes(search.toLowerCase())||profileName(lab,o.profileId).toLowerCase().includes(search.toLowerCase()))));
  return <><PageHead title="Chưa giải mã" desc="Quay lại bất cứ lúc nào bạn muốn xem kỹ một quan sát." actions={<Btn onClick={()=>capture()}><Plus size={18}/> Ghi nhanh</Btn>}/>
    <div className="filters"><div className="segmented">{[["unread","Chưa giải mã"],["all","Tất cả"],["archived","Đã lưu trữ"]].map(([key,label])=><Btn key={key} variant={view===key?"ink":"quiet"} onClick={()=>setView(key)}>{label}</Btn>)}</div>
    <SearchBox value={search} onChange={setSearch} placeholder="Tìm quan sát hoặc hồ sơ"/></div>
    {items.length?<div className="short-list">{items.map(o=><ObservationCard key={o.id} item={o}/>)}</div>:<Empty title="Chưa có quan sát phù hợp" sub="Bạn có thể ghi một sự kiện chỉ với phần nội dung."/>}</>;
}
export function ObservationPage({item,focusEvidence=false}:{item:Observation;focusEvidence?:boolean}) {
  const {lab,busy,save}=useLab();
  const [edit,setEdit]=useState(false);const [attach,setAttach]=useState(false);
  const [profile,setProfile]=useState(item.profileId);const [quote,setQuote]=useState("");const [error,setError]=useState("");
  const raw=useRef<HTMLTextAreaElement>(null);
  const excerpt=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{if(focusEvidence) excerpt.current?.focus();},[focusEvidence]);
  const evidence=lab.evidence.filter(e=>e.observationId===item.id);
  const linked=lab.analyses.filter(a=>a.observationIds.includes(item.id));
  async function change(change:Partial<Observation>,message:string) {
    return save({...lab,observations:lab.observations.map(o=>o.id===item.id?{...o,...change,updated:now()}:o)},message);
  }
  async function add() {
    const text=quote.trim();
    if(!text||!item.text.includes(text)) return setError("Đoạn trích phải xuất hiện nguyên văn trong quan sát.");
    if(evidence.some(e=>e.quote===text)) return setError("Đoạn trích này đã được lưu.");
    if(await save({...lab,evidence:[...lab.evidence,{id:uuid(),observationId:item.id,quote:text,created:now()}]},"Đã lưu dẫn chứng")) {setQuote("");setError("");}
  }
  return <div className="editor-layout">
    <PageHead title="Chi tiết quan sát" back="inbox" desc={`${profileName(lab,item.profileId)} · ${dateText(item.when)}`} actions={<LinkBtn to={routeTo("analysis/new",{observation:item.id,profile:item.profileId})} variant="primary"><ScanLine size={18}/> Phân tích</LinkBtn>}/>
    <section className="panel form-panel form-stack"><div className="tag-row">{item.context && <Chip tone="lavender">{item.context}</Chip>}{item.source && <Chip tone="sky">{item.source}</Chip>}{item.archived && <Chip>Đã lưu trữ</Chip>}</div>
      <label className="field"><span>Quan sát gốc</span><textarea className="source-text" rows={Math.min(9,Math.max(4,Math.ceil(item.text.length/75)))} readOnly ref={raw} value={item.text}/></label>
      <div className="head-actions"><Btn variant="outline" onClick={()=>setEdit(true)}><Pencil size={16}/> Chỉnh sửa</Btn><Btn variant="outline" disabled={!!linked.length} onClick={()=>setAttach(true)}><Users size={16}/> Gắn vào hồ sơ</Btn><Btn variant="outline" disabled={busy} onClick={()=>change({archived:!item.archived},item.archived?"Đã đưa về hộp quan sát":"Đã lưu trữ quan sát")}><Archive size={16}/> {item.archived?"Bỏ lưu trữ":"Lưu trữ"}</Btn></div>
    </section>
    <Section title="Dẫn chứng"><div className="panel form-panel form-stack">
      <p className="subtle">Bôi đen một đoạn trong quan sát gốc, hoặc dán nguyên văn bên dưới.</p>
      <Btn variant="outline" className="self-start" onClick={()=>{
        const field=raw.current;
        const selected=field?.value.slice(field.selectionStart,field.selectionEnd).trim();
        if(selected) {setQuote(selected);setError("");} else setError("Bôi đen một đoạn trong quan sát gốc trước.");
      }}><Quote size={16}/> Dùng đoạn bôi đen</Btn>
      <Field label="Đoạn trích"><textarea ref={excerpt} rows={2} maxLength={1600} value={quote} onChange={e=>{setQuote(e.target.value);setError("");}}/></Field>
      {error&&<p className="error" role="alert">{error}</p>}<Btn disabled={busy} variant="outline" className="self-start" onClick={add}><Plus size={17}/> Lưu dẫn chứng</Btn>
      {evidence.map(e=><blockquote className="quote-block" key={e.id}><Quote size={16}/><span>{e.quote}</span><Btn variant="quiet" aria-label="Gỡ đoạn trích" disabled={busy} onClick={()=>save({...lab,evidence:lab.evidence.filter(q=>q.id!==e.id),analyses:lab.analyses.map(a=>({...a,evidenceIds:a.evidenceIds.filter(id=>id!==e.id)}))},"Đã gỡ đoạn trích")}><Trash2 size={16}/></Btn></blockquote>)}
    </div></Section>
    {linked.length>0 && <Section title="Lập luận liên kết"><div className="short-list">{linked.map(a=><AnalysisRow key={a.id} item={a}/>)}</div></Section>}
    {item.legacy?.reasoning&&<Section title="Lập luận đã lưu ở bản trước"><div className="panel form-panel form-stack"><b>{item.legacy.hypothesis}</b><p>{item.legacy.reasoning}</p>{item.legacy.type && <Chip>{item.legacy.system} · {item.legacy.type}</Chip>}{item.legacy.alternate&&<p>{item.legacy.alternate}</p>}{item.legacy.test&&<p>{item.legacy.test}</p>}</div></Section>}
    <div className="delete-row"><DeleteControl kind="observation" id={item.id} to="inbox" label="Xóa quan sát"/></div>
    {edit && <CaptureForm item={item} close={()=>setEdit(false)}/>}
    {attach && <Modal title="Gắn vào hồ sơ" close={()=>setAttach(false)}><div className="form-stack"><Field label="Hồ sơ"><select value={profile} onChange={e=>setProfile(e.target.value)}><option value="">Chưa gắn</option>{lab.profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><div className="form-actions"><Btn disabled={busy} onClick={async()=>{if(await change({profileId:profile},"Đã cập nhật hồ sơ"))setAttach(false);}}>Lưu</Btn></div></div></Modal>}
  </div>;
}
export function InvestigationCard({item}:{item:Investigation}) {
  const {lab}=useLab();
  return <a className="record-row" href={`#investigation/${item.id}`}><span className="icon-tile tone-lavender"><Compass size={21}/></span><div><b>{item.question}</b><small>{profileName(lab,item.profileId)} · {item.framework}</small></div>{statusChip(item)}<ArrowRight size={16}/></a>;
}
export function Explore() {
  const {lab}=useLab();
  const [view,setView]=useState("active");
  const progress=stats(lab);
  const records=newest(lab.investigations.filter(i=>view==="active"?Active(i.status,i.paused):view==="paused"?i.paused&&i.status!==5:i.status===5));
  return <>
    <PageHead title="Khám phá" desc="Mở câu hỏi, theo dõi dẫn chứng và thử thách giả thuyết." actions={<LinkBtn to="inbox"><ScanLine size={17}/> Chưa giải mã</LinkBtn>}/>
    <Section title="Nhiệm vụ hôm nay"><div className="missions-grid">{daily().map((m,i)=><article className={`mission-tile tone-${["lime","lavender","coral"][i]}`} key={m.id}><div className="tag-row"><Chip>{m.mode}</Chip><span className="mission-time"><Clock3 size={15}/> {m.minutes} phút</span></div><h3>{m.title}</h3><p>{m.prompt}</p><div className="tag-row"><Chip>{m.framework}</Chip><Chip>+{({reason:20,synthesis:30,alternative:30,compare:35,contradict:35})[m.goal]} XP</Chip></div>
      {progress.missions.has(m.id)?<span className="done"><Check size={17}/> Đã hoàn thành</span>:m.mode==="Người khác"&&!lab.profiles.some(p=>p.id!==SELF)?<MiniLink to="profiles">Tạo hồ sơ người khác</MiniLink>:<LinkBtn to={missionRoute(m,lab)} variant="ink">Thực hiện</LinkBtn>}</article>)}</div></Section>
    <Section title="Sổ điều tra" action={<LinkBtn to="investigation/new" variant="primary"><Plus size={18}/> Mở điều tra</LinkBtn>}>
      <div className="segmented">{[["active","Đang mở"],["paused","Tạm dừng"],["done","Hoàn thành"]].map(([key,label])=><Btn key={key} variant={view===key?"ink":"quiet"} onClick={()=>setView(key)}>{label}</Btn>)}</div>
      {records.length?<div className="short-list">{records.map(i=><InvestigationCard key={i.id} item={i}/>)}</div>:<Empty title="Chưa có điều tra ở trạng thái này" sub="Câu hỏi của bạn có thể bắt đầu trước khi có giả thuyết."/>}
    </Section>
  </>;
}
function AnalysisRow({item}:{item:Analysis}) {
  const {lab}=useLab();
  return <a className="record-row" href={`#analysis/${item.id}`}><span className="icon-tile tone-lime"><Bookmark size={18}/></span><div><b>{item.concept||byId(lab.hypotheses,item.hypothesisId)?.label||item.framework}</b><small>{wordTitle(item.reasoning)}</small></div><Chip tone={item.stance==="contradict"?"coral":item.stance==="support"?"lime":"sky"}>{stanceLabels[item.stance]}</Chip><ArrowRight size={16}/></a>;
}
export function InvestigationPage({item}:{item:Investigation}) {
  const {lab,busy,save,capture}=useLab();
  const [edit,setEdit]=useState(false);
  const candidates=newest(lab.hypotheses.filter(h=>h.investigationId===item.id));
  const analyses=newest(lab.analyses.filter(a=>a.investigationId===item.id));
  const evidenceIds=new Set(analyses.flatMap(a=>a.evidenceIds));
  const observationIds=new Set(analyses.flatMap(a=>a.observationIds));
  const relation=(stance:Analysis["stance"])=>analyses.filter(a=>a.stance===stance);
  const phase=item.status===0?0:item.status===1?analyses.length?2:1:item.status===2||item.status===4?3:4;
  const prompts:Record<string,string>={"MBTI":"Người đó tiếp nhận thông tin và đi tới quyết định bằng cách nào?","Enneagram":"Cùng một hành vi có thể xuất phát từ những động cơ nào?","Instinctual Variants":"Người đó ưu tiên nguồn lực cho việc gì khi các nhu cầu xung đột?","Tritype":"Người đó phản ứng thế nào với bất định, hình ảnh cá nhân và ranh giới?","Socionics":"Kiểu thông tin nào người đó chủ động đưa vào cuộc trò chuyện?","Attitudinal Psyche":"Thái độ đó thay đổi thế nào giữa tình huống tự chọn và bị yêu cầu?"};
  return <>
    <PageHead eyebrow={item.framework} title={item.question} desc={profileName(lab,item.profileId)} back="explore" actions={<>{statusChip(item)}<Btn variant="outline" onClick={()=>setEdit(true)}><Pencil size={16}/> Cập nhật</Btn><Btn variant="outline" disabled={busy} onClick={()=>save({...lab,investigations:lab.investigations.map(i=>i.id===item.id?{...i,paused:!i.paused,updated:now()}:i)},item.paused?"Đã tiếp tục điều tra":"Đã tạm dừng")}>{item.paused?<Play size={16}/>:<Pause size={16}/>} {item.paused?"Tiếp tục":"Tạm dừng"}</Btn></>}/>
    <ol className="phases">{["Khám phá","Quan sát","Suy luận","Phản biện","Định hình"].map((label,i)=><li key={label} className={i===phase?"active":i<phase?"past":""}><span>{String(i+1).padStart(2,"0")}</span>{label}</li>)}</ol>
    <div className="investigation-grid"><div>
      <Section title="Các giả thuyết" action={<MiniLink to={routeTo("hypothesis/new",{investigation:item.id})}>Thêm giả thuyết</MiniLink>}>
        <div className="panel form-panel">{candidates.length?candidates.map(h=><HypothesisRow key={h.id} item={h}/>):<Empty title="Chưa có phương án" sub="Bạn có thể đợi đến khi có thêm dẫn chứng."/ >}</div>
      </Section>
      <Section title="Lập luận" action={<LinkBtn to={routeTo("analysis/new",{investigation:item.id})} variant="primary"><ScanLine size={17}/> Thêm lập luận</LinkBtn>}>
        {analyses.length?Object.entries(stanceLabels).map(([key,label])=><div className="stance-group" key={key}><h3>{label} <Chip>{relation(key as Analysis["stance"]).length}</Chip></h3>{relation(key as Analysis["stance"]).map(a=><AnalysisRow key={a.id} item={a}/>)}</div>):<Empty title="Chưa có lập luận" sub="Chọn quan sát có sẵn hoặc ghi thêm về người này."/>}</Section>
    </div><div>
      <Section title="Điều cần quan sát" action={<Btn variant="outline" onClick={()=>capture(item.profileId)}><Plus size={17}/> Ghi nhanh</Btn>}>
        <div className="panel form-panel form-stack"><div className="tip"><Target size={16}/> {prompts[item.framework]}</div>
        <h3>Câu hỏi còn mở</h3><p>{item.unresolved||"Chưa có câu hỏi phụ."}</p>
        <Btn variant="outline" className="self-start" onClick={()=>setEdit(true)}>Sửa câu hỏi</Btn></div>
      </Section>
      <Section title="Dẫn chứng liên quan"><div className="panel form-panel form-stack">
        {lab.evidence.filter(e=>evidenceIds.has(e.id)).map(e=><a className="quote-block" href={`#observation/${e.observationId}`} key={e.id}><Quote size={15}/>{e.quote}</a>)}
        {lab.observations.filter(o=>observationIds.has(o.id)).map(o=><ObservationCard key={o.id} item={o}/>)}
        {!observationIds.size&&<p className="subtle">Quan sát sẽ xuất hiện khi được dùng trong lập luận.</p>}
      </div></Section>
    </div></div>
    <div className="delete-row"><DeleteControl kind="investigation" id={item.id} to="explore" label="Xóa điều tra"/></div>
    {edit&&<InvestigationForm params={new URLSearchParams()} item={item} close={()=>setEdit(false)}/>}
  </>;
}
export function AnalysisPage({item}:{item:Analysis}) {
  const {lab}=useLab();
  const h=byId(lab.hypotheses,item.hypothesisId);const rival=byId(lab.hypotheses,item.compareId);
  const awarded=lab.awards.filter(a=>a.analysisId===item.id);
  return <div className="editor-layout">
    <PageHead title={item.concept||(item.mbti?`${item.mbti.type} · ${item.mbti.function}`:h?.label||"Lập luận")} eyebrow={item.framework} desc={profileName(lab,item.profileId)} back={item.investigationId?"investigation/"+item.investigationId:"inbox"} actions={<LinkBtn to={`analysis/${item.id}/edit`}><Pencil size={16}/> Chỉnh sửa</LinkBtn>}/>
    <div className="panel form-panel form-stack"><div className="tag-row"><Chip tone="lavender">{stanceLabels[item.stance]}</Chip>{item.mbti?<Chip>{item.mbti.type} · {item.mbti.function}</Chip>:h&&<Chip>{h.label}</Chip>}{awarded.length>0 && <Chip tone="lime">+{awarded.reduce((n,a)=>n+a.xp,0)} XP</Chip>}</div>
    <h2>Lập luận</h2><p className="preserve">{item.reasoning}</p>
    {item.alternative&&<><h3>Cách giải thích khác</h3><p className="preserve">{item.alternative}</p></>}
    {rival&&<><h3>Đối chiếu với {rival.label}</h3><p className="preserve">{item.contrast}</p></>}
    {lab.evidence.filter(e=>item.evidenceIds.includes(e.id)).map(e=><blockquote key={e.id} className="quote-block"><Quote size={16}/>{e.quote}</blockquote>)}
    </div><Section title="Quan sát gốc"><div className="short-list">{lab.observations.filter(o=>item.observationIds.includes(o.id)).map(o=><ObservationCard key={o.id} item={o}/>)}</div></Section>
    <div className="delete-row"><DeleteControl id={item.id} kind="analysis" label="Xóa lập luận" to={item.investigationId?"investigation/"+item.investigationId:"inbox"}/></div>
  </div>;
}
export function DeleteControl({kind,id,label,to}:{kind:Parameters<typeof removeEntity>[1];id:string;label:string;to?:string}) {
  const {lab,save,busy}=useLab();const [open,setOpen]=useState(false);
  const message=kind==="profile"?"Quan sát, dẫn chứng và điều tra thuộc hồ sơ này sẽ bị xóa.":kind==="observation"?"Dẫn chứng và liên kết tới quan sát này cũng sẽ bị gỡ.":"Mục này sẽ được xóa khỏi hồ sơ.";
  return <><Btn variant="quiet" className="danger-text" onClick={()=>setOpen(true)}><Trash2 size={15}/> {label}</Btn>
    {open&&<Modal title={label+"?"} close={()=>setOpen(false)}><p>{message}</p><div className="form-actions"><Btn variant="outline" onClick={()=>setOpen(false)}>Quay lại</Btn>
    <Btn variant="danger" disabled={busy} onClick={async()=>{if(await save(removeEntity(lab,kind,id),"Đã xóa")){setOpen(false);if(to)goto(to);}}}>Xóa</Btn></div></Modal>}</>;
}
function exportLab(lab:Lab,mode:string) {
  const file=new Blob([JSON.stringify({format:"archetype-lab",version:2,exportedAt:now(),mode,...lab},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(file);
  const a=document.createElement("a");a.href=url;a.download=`archetype-lab-${today()}.json`;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function MePage() {
  const {lab,busy,demo,mode,save,toggleDemo,erase}=useLab();
  const [eraseOpen,setEraseOpen]=useState(false);const [confirm,setConfirm]=useState("");
  const me=byId(lab.profiles,SELF)!;const s=stats(lab);const current=ranks[s.rank];const next=ranks[s.rank+1];
  const progress = next ? 100*(s.xp-current[1])/(next[1]-current[1]) : 100;
  const skinKeys=["observer","explorer","investigator","analyst","researcher","archetypist"];
  return <>
    <PageHead title="Tôi" desc="Tiến trình luyện tập và dữ liệu của bạn." actions={<LinkBtn to="profile/self"><Avatar profile={me}/> Hồ sơ cá nhân</LinkBtn>}/>
    <div className="account-grid"><div className="rank-board tone-lavender"><span className="rank-emblem"><Gem size={32}/></span><div><span className="eyebrow">RANK {String(s.rank+1).padStart(2,"0")}</span><h2>{current[0]}</h2><p>{fmt(s.xp)} XP {next?`/ ${fmt(next[1])} XP`:" · Đã đạt Rank cao nhất"}</p><span className="xp-track" role="progressbar" aria-label="XP tới Rank tiếp theo" aria-valuenow={Math.round(progress)}><i style={{width:`${progress}%`}}/></span></div></div>
    <div className="panel form-panel streak-board"><span className="icon-tile tone-coral"><Flame size={22}/></span><div><h2>{s.streak} ngày liên tiếp</h2><p className="subtle">Tính theo ngày có phân tích đủ điều kiện.</p></div>
    <div className="week-row">{Array.from({length:7},(_,i)=>{
      const day=shiftDay(today(),i-6);
      return <div key={day} title={dateText(day)}><span>{new Intl.DateTimeFormat("vi-VN",{weekday:"short",timeZone:"UTC"}).format(new Date(day+"T12:00:00Z"))}</span><b className={s.days.has(day)?"tone-lime":""}>{s.days.has(day)?<Check size={16}/>:"·"}</b></div>;
    })}</div></div></div>
    <Section title="7 ngày gần đây"><dl className="recap-grid">{["Quan sát đã ghi","Hoạt động phân tích","Điều tra cập nhật","Lần sửa giả thuyết","Hồ sơ cập nhật"].map((label,i)=><div className="panel" key={label}><dt>{label}</dt><dd>{s.weekly[i]}</dd></div>)}</dl></Section>
    <div className="home-columns"><Section title="Rank và trang trí"><div className="panel form-panel"><ol className="rank-list">{ranks.map(([label,xp,reward],i)=><li key={label}><span className={`icon-tile ${i<=s.rank?"tone-lime":"tone-lavender"}`}>{i<=s.rank?<Gem size={18}/>:<Lock size={16}/>}</span><span><b>{label}</b><small>{fmt(xp)} XP · {reward}</small></span>{i<=s.rank&&<Btn variant="outline" disabled={busy||((me.frame||"observer")===skinKeys[i])} onClick={()=>save({...lab,profiles:lab.profiles.map(p=>p.id===SELF?{...p,frame:skinKeys[i],updated:now()}:p)},"Đã đổi trang trí")}>{(me.frame||"observer")===skinKeys[i]?"Đang dùng":"Dùng"}</Btn>}</li>)}</ol></div></Section>
    <Section title="Cách tính XP"><div className="panel form-panel form-stack">{xpMilestones.map(([key,xp,label])=><div className="xp-rule" key={key}><span>{label}</span><Chip tone="lime">+{xp} XP</Chip></div>)}<p className="subtle">XP ghi nhận các bước thực hành đã lưu. Mỗi mốc chỉ được thưởng một lần cho cùng một hành động phân tích.</p></div></Section></div>
    <Section title="Dữ liệu riêng tư"><div className="panel form-panel form-stack"><p>{mode==="sites"?"Hồ sơ lưu trong tài khoản ChatGPT của bạn.":mode==="supabase"?"Hồ sơ lưu trong tài khoản Supabase của bạn.":"Dữ liệu này lưu trong trình duyệt hiện tại."}</p>
      <div className="head-actions"><Btn variant="outline" onClick={()=>exportLab(lab,mode)}><ArrowDownToLine size={17}/> Xuất JSON</Btn><Btn variant="outline" onClick={toggleDemo}>{demo?"Thoát hồ sơ mẫu":"Mở hồ sơ mẫu"}</Btn><Btn variant="quiet" onClick={()=>setEraseOpen(true)} className="danger-text"><Trash2 size={17}/> Xóa dữ liệu</Btn></div></div></Section>
    {eraseOpen && <Modal title={demo?"Xóa thay đổi trong hồ sơ mẫu?":"Xóa toàn bộ dữ liệu?"} close={()=>{setEraseOpen(false);setConfirm("");}}><div className="form-stack"><p>Nhật ký hiện tại và tiến trình đi kèm sẽ bị xóa. Bạn có thể tải bản JSON trước khi tiếp tục.</p><Field label="Nhập XÓA để xác nhận"><input value={confirm} onChange={e=>setConfirm(e.target.value)}/></Field>
      <div className="form-actions"><Btn variant="outline" onClick={()=>setEraseOpen(false)}>Hủy</Btn><Btn variant="danger" disabled={confirm!=="XÓA"||busy} onClick={async()=>{await erase();setEraseOpen(false);}}>Xóa dữ liệu</Btn></div></div></Modal>}
  </>;
}
