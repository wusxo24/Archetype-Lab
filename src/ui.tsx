import type { ComponentProps, ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, Check, CircleUser, Compass, FlaskConical, Plus, Search, Sparkles, X } from "lucide-react";
import { type Color, type Lab, type Profile, SELF, dateText, newest, today } from "./domain";

export const portraitStyles:Record<string,string> = {self:"/art/self.webp",brother:"/art/brother.webp",friend:"/art/friend.webp"};
export function Btn({children,variant = "primary",className = "",type = "button",...props}:ComponentProps<"button"> & {variant?:"primary"|"ink"|"outline"|"quiet"|"danger"}) {
  return <button className={`btn btn-${variant} ${className}`} type={type} {...props}>{children}</button>;
}
export function LinkBtn({children,to,variant="outline"}:{children:ReactNode;to:string;variant?:string}) {
  return <a className={`btn btn-${variant}`} href={`#${to}`}>{children}</a>;
}
export function Chip({children,tone = ""}:{children:ReactNode;tone?:string}) {
  return <span className={`chip ${tone ? "tone-"+tone : ""}`}>{children}</span>;
}
export function Avatar({profile,large = false}:{profile?:Profile;large?:boolean}) {
  const art = portraitStyles[profile?.portrait ?? ""];
  return <span className={`avatar tone-${profile?.color ?? "lavender"} ${large ? "avatar-lg" : ""}`}>
    {art ? <img src={art} alt="" /> : profile?.name && profile.id !== SELF ? profile.name.trim().split(/\s+/).slice(-2).map(x=>x[0]).join("").toUpperCase() : <CircleUser size={large ? 28 : 19}/>}
  </span>;
}
export function Portrait({profile,figure=true}:{profile:Profile;figure?:boolean}) {
  const art = portraitStyles[profile.portrait];
  return <div className={`portrait tone-${profile.color}`}>
    {art ? <img src={art} alt="" /> : figure ? <div className="silhouette" aria-hidden="true"><i/><i/><i/></div> : <CircleUser size={30}/>}
    <div className="portrait-lines" aria-hidden="true"/>
  </div>;
}
export function PageHead({eyebrow,title,desc,actions,back}:{eyebrow?:string;title:string;desc?:string;actions?:ReactNode;back?:string}) {
  return <header className="page-head">{back && <a className="back" href={`#${back}`}><ArrowLeft size={16}/> Quay lại</a>}
    <div className="page-head-row"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{desc && <p>{desc}</p>}</div>{actions && <div className="head-actions">{actions}</div>}</div>
  </header>;
}
export function Section({title,action,children,className=""}:{title:string;action?:ReactNode;children:ReactNode;className?:string}) {
  return <section className={`section ${className}`}><div className="section-head"><h2>{title}</h2>{action}</div>{children}</section>;
}
export function Empty({title,sub,children}:{title:string;sub?:string;children?:ReactNode}) {
  return <div className="empty"><span className="icon-tile tone-lavender"><BookOpen size={21}/></span><div><strong>{title}</strong>{sub && <p>{sub}</p>}</div>{children}</div>;
}
export function Field({label,help,children}:{label:string;help?:string;children:ReactNode}) {
  return <label className="field"><span>{label}</span>{children}{help && <small>{help}</small>}</label>;
}
export function SearchBox({value,onChange,placeholder}:{value:string;onChange:(s:string)=>void;placeholder:string}) {
  return <label className="search-box"><Search size={17}/><input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
export function MiniLink({to,children}:{to:string;children:ReactNode}) {
  return <a className="mini-link" href={`#${to}`}>{children}<ArrowUpRight size={15}/></a>;
}
export function Modal({title,children,close,wide=false}:{title:string;children:ReactNode;close:()=>void;wide?:boolean}) {
  return <div className="overlay" onClick={e=>{if(e.target === e.currentTarget) close()}}>
    <dialog ref={el=>{if(el && !el.open) el.showModal()}} className={wide?"dialog wide":"dialog"} aria-labelledby="modal-title" onCancel={e=>{e.preventDefault(); close()}}>
      <div className="dialog-top"><h2 id="modal-title">{title}</h2><Btn variant="quiet" aria-label="Đóng" onClick={close}><X size={20}/></Btn></div>{children}</dialog>
  </div>;
}
export function byId<T extends {id:string}>(items:T[],id:string):T|undefined { return items.find(item=>item.id===id); }
export function profileName(lab:Lab,id:string) { return byId(lab.profiles,id)?.name ?? "Chưa gắn hồ sơ"; }
export const fmt = (value:number) => value.toLocaleString("vi-VN");
export const featureIcons = {capture:Plus,investigate:Compass,framework:FlaskConical,reward:Sparkles,done:Check};
export const Active = (status:number, paused:boolean) => !paused && status < 5;
export const isAnalyzed = (lab:Lab,id:string) => lab.analyses.some(a=>a.observationIds.includes(id)) || !!byId(lab.observations,id)?.legacy?.reasoning;
export const inbox = (lab:Lab) => newest(lab.observations.filter(o=>!o.archived && !isAnalyzed(lab,o.id)));
export const updated = (at:string) => today(at) === today() ? "Hôm nay" : dateText(at);
export function accent(value:string):Color { return ["lavender","lime","coral","sky"].includes(value) ? value as Color : "lavender"; }
