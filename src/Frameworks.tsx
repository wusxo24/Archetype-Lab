import { coreTypes, readEnneagram, wings } from "./enneagram";
import { ArrowDown, ArrowUp, Circle, Eye, Gem, Layers } from "lucide-react";
import { type Framework } from "./domain";
import { Btn, Chip, Field } from "./ui";
import { MbtiStackView, MbtiTypePicker } from "./MbtiControls";
import { mbtiFields, readMbtiType } from "./mbti";

const centers = [
  {name:"Head",tone:"sky",types:["5","6","7"],note:"Mình làm gì khi thấy tương lai bất định?"},
  {name:"Heart",tone:"coral",types:["2","3","4"],note:"Mình muốn được nhìn nhận như thế nào?"},
  {name:"Gut",tone:"lime",types:["8","9","1"],note:"Mình phản ứng thế nào khi ranh giới bị tác động?"},
];
const instincts = {sp:"Self-preservation",so:"Social",sx:"Sexual"};
const aspects = {L:["Logic","Mind","Đầu"],E:["Emotion","Soul","Tim"],F:["Physics","Body","Thân"],V:["Volition","Spirit","Hào quang"]};
const positions = ["Confident","Flexible","Vulnerable","Unbothered"];
const slots = ["Leading","Creative","Role","Vulnerable","Suggestive","Mobilizing","Ignoring","Demonstrative"];
const modelAElements = ["Ne","Ni","Se","Si","Te","Ti","Fi","Fe"];
export const quadras:Record<string,string[]> = {Alpha:["ILE","SEI","ESE","LII"],Beta:["EIE","LSI","SLE","IEI"],Gamma:["SEE","ILI","LIE","ESI"],Delta:["LSE","EII","IEE","SLI"]};
const apKey = (key:string) => key as keyof typeof aspects;
const orderOf = (value:string,choices:string[]) => {
  const tokens = choices[0].length > 1 ? value.split("/") : value.split("");
  return tokens.length === choices.length && new Set(tokens).size === choices.length && tokens.every(v=>choices.includes(v)) ? tokens : choices;
};

function Order({values,labels,onChange}:{values:string[];labels:string[];onChange:(v:string[])=>void}) {
  function move(index:number,delta:number) {
    const changed = [...values];
    [changed[index],changed[index+delta]] = [changed[index+delta],changed[index]];
    onChange(changed);
  }
  return <ol className="order-list">{values.map((v,i)=><li key={v}><span className="order-pos">{i+1}</span><div><b>{v.length===1 && v in aspects ? aspects[apKey(v)][0] : v in instincts ? instincts[v as keyof typeof instincts] : v}</b><small>{labels[i]}</small></div><Btn variant="quiet" disabled={i===0} aria-label={`Chuyển ${v} lên`} onClick={()=>move(i,-1)}><ArrowUp size={16}/></Btn><Btn variant="quiet" disabled={i===values.length-1} aria-label={`Chuyển ${v} xuống`} onClick={()=>move(i,1)}><ArrowDown size={16}/></Btn></li>)}</ol>;
}
export function SoulVisual({order}:{order:string}) {
  const items = orderOf(order,["L","E","F","V"]);
  return <div className="soul-visual" aria-label={`Soul Matrix ${order}`}>
    <svg viewBox="0 0 180 170" aria-hidden="true"><ellipse cx="90" cy="29" rx="38" ry="10" fill="none" stroke="currentColor" opacity=".3"/><circle cx="90" cy="57" r="18" fill="currentColor" opacity=".18"/><path d="M63 82Q90 70 117 82L130 121 113 126 109 111 113 156H67l4-45-4 15-17-5Z" fill="currentColor" opacity=".18"/></svg>
    {["V","L","E","F"].map((item,i)=><span key={item} className={`aspect aspect-${item.toLowerCase()} pos-${items.indexOf(item)+1}`} style={{top:`${[13,32,52,68][i]}%`}} title={aspects[apKey(item)][1]}>{item}<small>{items.indexOf(item)+1}</small></span>)}
  </div>;
}
export function FrameworkTool({framework,fields,label,onChange}:{framework:Framework;fields:Record<string,string>;label:string;onChange:(fields:Record<string,string>,nextLabel?:string)=>void}) {
  const put = (key:string,value:string,nextLabel?:string) => onChange({...fields,[key]:value},nextLabel);
  if (framework==="MBTI") {
    const type=readMbtiType(label);
    return <div className="framework-tool">
      <MbtiTypePicker selected={type?[type]:[]} onToggle={next=>onChange(mbtiFields(next),next)}/>
      {type&&<><div className="tool-title">{type} · Cognitive functions</div><MbtiStackView type={type}/></>}
    </div>;
  }
  if (framework==="Enneagram") {
    const selection=readEnneagram(label);
    const core=selection?.core??"";
    const wing=selection?.wing??"";
    function choose(nextCore:string,nextWing:string) {
      onChange({...fields,core:nextCore,wing:nextWing}, nextCore+(nextWing?"w"+nextWing:""));
    }
    return <div className="form-grid">
      <Field label="Type Enneagram"><select required value={core} onChange={e=>choose(e.target.value,"")}>
        <option value="">Chọn type</option>{coreTypes.map(t=><option key={t}>{t}</option>)}</select></Field>
      <Field label="Wing (tùy chọn)"><select value={wing} disabled={!core} onChange={e=>choose(core,e.target.value)}>
        <option value="">Chưa xác định</option>{wings(core).map(w=><option key={w} value={w}>{core}w{w}</option>)}</select></Field>
    </div>;
  }
  if (framework==="Instinctual Variants") {
    const order=orderOf(fields.order || "",["sp","so","sx"]);
    const commit=(next:string[])=>put("order",next.join("/"),next.slice(0,2).join("/"));
    return <div className="framework-tool"><div className="tool-title"><Layers size={19}/> Thứ tự ưu tiên</div>
      <Order values={order} labels={["Ưu tiên giả định","Ưu tiên thứ hai","Blindspot giả định"]} onChange={commit}/>
      <div className="form-grid">{order.map(key=><Field label={instincts[key as keyof typeof instincts]} key={key}><input maxLength={120} placeholder="Dấu hiệu bạn quan sát được" value={fields[key]??""} onChange={e=>put(key,e.target.value)}/></Field>)}</div>
      <Btn variant="outline" onClick={()=>commit(order)}>Dùng thứ tự này</Btn>
    </div>;
  }
  if (framework==="Tritype") {
    const order=orderOf(fields.order||"",["H","A","G"]);
    const makeLabel=(data:Record<string,string>,next:string[])=>next.map(code=>data[code]).filter(Boolean).join("");
    const names:Record<string,string>={H:"Head",A:"Heart",G:"Gut"};
    return <div className="framework-tool"><div className="tool-title"><Gem size={19}/> Ba vị trí Tritype</div><div className="form-grid triple">{centers.map((c,i)=>{
      const key=["H","A","G"][i];
      return <Field label={c.name} key={c.name}><select value={fields[key]??""} onChange={e=>{
        const next={...fields,[key]:e.target.value}; onChange(next,makeLabel(next,order));
      }}><option value="">Chưa chọn</option>{c.types.map(t=><option key={t}>{t}</option>)}</select></Field>
    })}</div><Order values={order.map(v=>names[v])} labels={["Vị trí 1","Vị trí 2","Vị trí 3"]} onChange={next=>{
      const keys=next.map(n=>Object.keys(names).find(k=>names[k]===n)!); put("order",keys.join(""),makeLabel(fields,keys));
    }}/></div>;
  }
  if (framework==="Socionics") {
    const quadra = fields.quadra || Object.keys(quadras).find(q=>quadras[q].includes(label)) || "";
    return <div className="framework-tool"><div className="tool-title"><CompassIcon/> Model A</div>
      <div className="centers four">{Object.keys(quadras).map(q=><button type="button" key={q} className={`tone-lavender ${quadra===q?"active":""}`} aria-pressed={quadra===q} onClick={()=>put("quadra",q)}>{q}</button>)}</div>
      {quadra && <div className="tag-row">{quadras[quadra].map(t=><Btn key={t} variant={label===t?"ink":"outline"} onClick={()=>put("type",t,t)}>{t}</Btn>)}</div>}
      <div className="model-grid">{slots.map((slot,i)=>{
        const valued=[0,1,4,5].includes(i);const strong=[0,1,6,7].includes(i);
        return <Field label={`${i+1}. ${slot}`} key={slot} help={`${valued?"Valued":"Unvalued"} · ${strong?"Strong":"Weak"}`}><select value={fields[slot]??""} onChange={e=>put(slot,e.target.value)}><option value="">Chưa chọn</option>{modelAElements.map(f=><option key={f} disabled={slots.some(s=>s!==slot && fields[s]===f)}>{f}</option>)}</select></Field>
      })}</div><p className="tip">Đặt information elements theo cách bạn đang kiểm chứng.</p></div>;
  }
  const order = orderOf(fields.order || label,["L","E","F","V"]);
  const commit = (next:string[])=>put("order",next.join(""),next.join(""));
  return <div className="framework-tool"><div className="tool-title"><Circle size={17}/> Soul Matrix</div><div className="soul-grid"><SoulVisual order={order.join("")}/><Order values={order} labels={positions} onChange={commit}/></div>
    <div className="tag-row">{Object.entries(aspects).map(([key,[name,mind]])=><Btn key={key} variant={fields.focus===key?"ink":"outline"} onClick={()=>put("focus",key)}>{name} · {mind}</Btn>)}</div>
    <Btn variant="outline" onClick={()=>commit(order)}>Dùng thứ tự {order.join("")}</Btn></div>;
}
function CompassIcon(){return <Eye size={19}/>;}
