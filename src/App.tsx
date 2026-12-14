import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { CalendarCheck, Check, Home as HomeIcon, Plus, ScanLine, UserRound, Users, X } from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import "./editorial.css";
import { blankLab, sampleLab, type Lab } from "./domain";
import { AnalysisForm, CaptureForm, HypothesisForm, InvestigationForm } from "./Forms";
import { AnalysisPage, Explore, Home, InboxPage, InvestigationPage, MePage, ObservationPage, ProfilePage, Profiles } from "./Screens";
import { actualMode, goto, LabContext, loadSnapshot, localLoad, resetSnapshot, supabase, type Snapshot, writeSnapshot } from "./store";
import { Btn, byId, Empty, LinkBtn } from "./ui";

const links = [
  ["home","Trang chủ",HomeIcon], ["profiles","Hồ sơ",Users], ["explore","Nhiệm vụ",CalendarCheck], ["me","Tôi",UserRound],
] as const;
function SignIn({error,retry}:{error:string;retry:()=>void}) {
  const [sent,setSent]=useState("");const [message,setMessage]=useState(error);
  return <div className="loading-shell"><img src="/art/monogram.svg" alt="" width="51" height="51"/><h1>Archetype Lab</h1>
    {supabase?<form className="sign-in" onSubmit={async e=>{
      e.preventDefault();const form=new FormData(e.currentTarget);
      const email=String(form.get("email")||"");
      const result=await supabase?.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin}});
      if(result?.error)setMessage("Chưa gửi được liên kết đăng nhập.");else setSent("Kiểm tra liên kết đăng nhập trong email.");
    }}><p>{sent||message}</p><input aria-label="Email" name="email" type="email" required/><Btn type="submit">Gửi liên kết đăng nhập</Btn></form>:<><p role="alert">{error}</p><Btn onClick={retry}>Thử lại</Btn></>}
  </div>;
}
function App() {
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [demoSnapshot,setDemoSnapshot]=useState<Snapshot|null>(null);
  const [demo,setDemo]=useState(()=>sessionStorage.getItem("archetype-demo")==="yes");
  const [hash,setHash]=useState(location.hash.slice(1)||"home");
  const [captureForm,setCapture]=useState<{profile?:string;after?:string}|null>(null);
  const [busy,setBusy]=useState(false);const [loadError,setLoadError]=useState("");
  const [notice,setNotice]=useState<{text:string;error:boolean}|null>(null);
  const requestActive=useRef(false);
  const lastRoute=useRef("");
  const main=useRef<HTMLElement>(null);
  const current=demo ? demoSnapshot : snapshot;
  const [path,query=""]=hash.split("?");
  const [screen,id,action]=path.split("/");
  const params=new URLSearchParams(query);
  const nav=screen==="profiles"||screen==="profile"||screen==="hypothesis"?"profiles":screen==="explore"||screen==="investigation"||screen==="inbox"||screen==="observation"||screen==="analysis"?"explore":screen==="me"?"me":"home";
  async function reload() {
    setLoadError("");
    try {setSnapshot(await loadSnapshot(actualMode));}
    catch(error) {setLoadError(error instanceof Error?error.message:"Chưa mở được Archetype Lab.");}
  }
  useEffect(()=>{
    const change=()=>setHash(location.hash.slice(1)||"home");
    window.addEventListener("hashchange",change);
    void reload();
    const listener=supabase?.auth.onAuthStateChange((event)=>{
      if(event==="SIGNED_IN") setTimeout(()=>{void reload()},0);
    });
    return ()=>{window.removeEventListener("hashchange",change);listener?.data.subscription.unsubscribe()};
  },[]);
  useEffect(()=>{
    if(demo && !demoSnapshot) setDemoSnapshot(localLoad(true)??{lab:sampleLab(),revision:0});
  },[demo,demoSnapshot]);
  useEffect(()=>{
    if(lastRoute.current!==path) {
      if(!(screen==="observation" && params.get("focus")==="evidence")) {
        window.scrollTo(0,0);
        if(lastRoute.current) main.current?.focus({preventScroll:true});
      }
      lastRoute.current=path;
    }
  },[path]);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>setNotice(null),notice.error?8000:4100);
    return ()=>clearTimeout(timer);
  },[notice]);
  function toggleDemo() {
    if(requestActive.current)return;
    if(!demo) {
      setDemoSnapshot(localLoad(true)??{lab:sampleLab(),revision:0});
      sessionStorage.setItem("archetype-demo","yes");
    } else sessionStorage.removeItem("archetype-demo");
    setDemo(!demo);setCapture(null);goto("home");
  }
  async function save(next:Lab,message="Đã lưu") {
    if(!current||requestActive.current)return false;
    requestActive.current=true;setBusy(true);
    try {
      const saved=await writeSnapshot(demo?"demo":actualMode,current,next);
      (demo?setDemoSnapshot:setSnapshot)(saved);
      const gain=saved.lab.awards.reduce((sum,a)=>sum+a.xp,0)-current.lab.awards.reduce((sum,a)=>sum+a.xp,0);
      setNotice({text:`${message}${gain>0?" · +"+gain+" XP":""}`,error:false});
      return true;
    } catch(error) {setNotice({text:error instanceof Error?error.message:"Chưa lưu được dữ liệu.",error:true});return false;}
    finally {requestActive.current=false;setBusy(false);}
  }
  async function erase() {
    if(!current||requestActive.current)return;
    requestActive.current=true;setBusy(true);
    try {
      const saved=await resetSnapshot(demo?"demo":actualMode,current.revision);
      if(demo) setDemoSnapshot({lab:sampleLab(),revision:0});else setSnapshot(saved);
      setNotice({text:demo?"Đã đặt lại dữ liệu mẫu":"Đã xóa dữ liệu",error:false});
    } catch(error) {setNotice({text:error instanceof Error?error.message:"Chưa xóa được dữ liệu.",error:true});}
    finally {requestActive.current=false;setBusy(false);}
  }
  if(!current) return loadError?<SignIn error={loadError} retry={reload}/>:<div className="loading-shell" role="status"><img src="/art/monogram.svg" alt="" width="51" height="51"/>Đang mở Archetype Lab…</div>;
  const lab=current.lab;
  const profile=id&&byId(lab.profiles,id);
  const inv=id&&byId(lab.investigations,id);
  const obs=id&&byId(lab.observations,id);
  const hypothesis=id&&byId(lab.hypotheses,id);
  const analysis=id&&byId(lab.analyses,id);
  const personId=params.get("profile");
  const safeParams=new URLSearchParams(params);
  if(personId && !byId(lab.profiles,personId)) safeParams.delete("profile");
  const page = screen==="profiles"?<Profiles params={params}/>:
    screen==="profile"&&profile?<ProfilePage p={profile} initialFramework={params.get("framework")??""} tab={["typing","evidence","journey"].includes(params.get("tab")||"")?params.get("tab")!:"overview"}/>:
    screen==="explore"?<Explore/>:
    screen==="inbox"?<InboxPage/>:
    screen==="observation"&&obs?<ObservationPage item={obs} focusEvidence={params.get("focus")==="evidence"}/>:
    screen==="investigation"&&id==="new"?<InvestigationForm params={safeParams}/>:
    screen==="investigation"&&inv?<InvestigationPage item={inv}/>:
    screen==="hypothesis"&&(id==="new"||hypothesis)?<HypothesisForm params={safeParams} item={hypothesis||undefined}/>:
    screen==="analysis"&&id==="new"?<AnalysisForm params={safeParams}/>:
    screen==="analysis"&&analysis&&action==="edit"?<AnalysisForm params={safeParams} item={analysis}/>:
    screen==="analysis"&&analysis?<AnalysisPage item={analysis}/>:
    screen==="me"?<MePage/>:screen==="home"?<Home/>:
    <Empty title="Không tìm thấy mục này"><LinkBtn to="home">Về trang chủ</LinkBtn></Empty>;
  const context={lab,busy,demo,mode:demo?"demo" as const:actualMode,save,capture:(profile?:string,after?:string)=>setCapture({profile,after}),toggleDemo,erase};
  const navigation=(mobile:boolean)=><nav className={mobile?"mobile-nav":"desktop-nav"} aria-label={mobile?"Điều hướng di động":"Điều hướng chính"}>
    {links.map(([key,label,Icon],i)=><div key={key} className={mobile?"nav-mobile-slot":"nav-desktop-slot"}>
      {mobile&&i===2&&<button className="mobile-capture" type="button" aria-label="Ghi nhanh" onClick={()=>setCapture({})}><span><Plus size={26}/></span><small>Ghi chép</small></button>}
      <a className={nav===key?"selected":""} href={`#${key}`} aria-current={nav===key?"page":undefined}><Icon size={21}/><span>{label}</span></a>
    </div>)}</nav>;
  return <LabContext.Provider value={context}>
    <a className="skip" href="#main" onClick={e=>{e.preventDefault();main.current?.focus();}}>Đến nội dung chính</a>
    <div className="shell" data-screen={screen} data-editor={screen==="analysis"&&(id==="new"||action==="edit")?"analysis":undefined}>
      <aside className="sidebar"><a className="brand" href="#home" aria-label="Archetype Lab, Trang chủ"><img src="/art/monogram.svg" alt="" width="42" height="42"/><span>Archetype<b>Lab</b></span></a>
      {navigation(false)}<Btn variant="ink" onClick={()=>setCapture({})}><Plus size={20}/> Ghi nhanh</Btn>
      <a className="sidebar-inbox" href="#inbox"><ScanLine size={17}/> Chưa giải mã</a></aside>
      <div className="workspace">
        {demo&&<div className="demo-banner"><span><b>Chế độ mẫu</b></span><Btn onClick={toggleDemo} variant="outline">Thoát mẫu</Btn></div>}
        <main tabIndex={-1} id="main" ref={main} className="page"><div key={path+(screen==="analysis"||screen==="profiles"?query:"")}>{page}</div></main>
      </div>{navigation(true)}
    </div>
    {captureForm&&<CaptureForm profileId={captureForm.profile} after={captureForm.after} close={()=>setCapture(null)}/>}
    {notice&&<div className={`toast ${notice.error?"toast-error":""}`} role={notice.error?"alert":"status"}>{!notice.error&&<Check size={18}/>}<span>{notice.text}</span><button type="button" onClick={()=>setNotice(null)} aria-label="Đóng thông báo"><X size={16}/></button></div>}
  </LabContext.Provider>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><App/></StrictMode>);
