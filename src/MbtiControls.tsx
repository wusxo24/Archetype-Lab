import { Field } from "./ui";
import { functionPositions, mbtiGroups, mbtiStack, readMbtiType, type CognitiveFunction, type MbtiType } from "./mbti";

export function MbtiTypePicker({selected,onToggle,label="Chọn type MBTI"}:{selected:readonly MbtiType[];onToggle:(type:MbtiType)=>void;label?:string}) {
  return <fieldset className="mbti-picker">
    <legend>{label}</legend>
    {mbtiGroups.map(([group,types])=><div className="mbti-type-row" key={group}>
      <span>{group}</span>
      {types.map(type=><button className="function-button" type="button" key={type} aria-pressed={selected.includes(type)} onClick={()=>onToggle(type)}>{type}</button>)}
    </div>)}
  </fieldset>;
}

export function MbtiTypeSelect({label,value,onChange,empty="Chọn một trong 16 type",exclude}:{label:string;value:MbtiType|"";onChange:(type:MbtiType|"")=>void;empty?:string;exclude?:MbtiType|""}) {
  return <Field label={label}><select value={value} onChange={e=>onChange(readMbtiType(e.target.value)??"")}>
    <option value="">{empty}</option>
    {mbtiGroups.map(([group,types])=><optgroup key={group} label={group}>{types.filter(type=>type!==exclude).map(type=><option key={type}>{type}</option>)}</optgroup>)}
  </select></Field>;
}

export function MbtiStackView({type,value,onSelect,counts}:{type:MbtiType;value?:CognitiveFunction|"";onSelect?:(fn:CognitiveFunction)=>void;counts?:(fn:CognitiveFunction)=>number}) {
  return <div className="mbti-stack" role="group" aria-label={`Cognitive functions của ${type}`}>
    {mbtiStack(type).map((fn,i)=>{
      const body=<><strong>{fn}</strong><small>{functionPositions[i]}</small>{counts&&<small>{counts(fn)} lập luận</small>}</>;
      return onSelect ? <button className="function-button" type="button" key={fn} aria-pressed={value===fn} onClick={()=>onSelect(fn)}>{body}</button>:
        <div className="mbti-stack-slot" key={fn}>{body}</div>;
    })}
  </div>;
}
