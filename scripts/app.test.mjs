import { test } from "node:test";
import assert from "node:assert/strict";
import { createLocalDatabase } from "./local-db.mjs";
import { addDays, dayKey, newEntry, progress, suggestions } from "../web/model.mjs";
import "./build.mjs";

const { default: worker } = await import("../dist/server/index.js");
const base = "https://archetype.example";

function harness() {
  const DB = createLocalDatabase();
  return (path, {method = "GET", data, user = "owner", origin} = {}) => {
    const headers = new Headers();
    if (user) headers.set("oai-authenticated-user-id", user);
    if (origin) headers.set("origin", origin);
    if (data) headers.set("content-type", "application/json");
    return worker.fetch(new Request(base + path, {
      method, headers, body: data ? JSON.stringify(data) : undefined,
    }), {DB});
  };
}

function observation(profileId, mission) {
  const entry = newEntry(profileId, mission);
  const quote = "Tôi hỏi lại về thời hạn.";
  const item = {id: "quote-1", quote, kind:"words"};
  return {
    ...entry, title: "Buổi trao đổi", raw: quote + " Cả nhóm thống nhất sẽ trả lời vào thứ Hai.",
    evidence: [item], linked: [item.id], step: 3,
    reasoning: "Câu hỏi về thời hạn cho thấy mình cần thêm thông tin để lên kế hoạch.",
    hypothesis: "Mình muốn giảm sự không chắc chắn trước khi nhận việc.",
  };
}

test("Vietnamese suggestions preserve exact excerpts and Hanoi days roll over at midnight", () => {
  assert.deepEqual(suggestions("Anh ấy hỏi về ca làm.\nTôi nói chưa có lịch."), ["Anh ấy hỏi về ca làm.", "Tôi nói chưa có lịch."]);
  assert.equal(dayKey(new Date("2026-12-31T17:00:00Z")), "2027-01-01");
  assert.equal(addDays("2027-01-01", -1), "2026-12-31");
});

test("private journal requires identity and rejects cross-origin writes", async () => {
  const req = harness();
  assert.equal((await req("/api/data", {user:null})).status, 401);
  const data = {revision:0, name:"Bạn A"};
  assert.equal((await req("/api/profile/other", {method:"PUT", data, origin:"https://other.example"})).status, 403);
  assert.equal((await req("/api/profile/other", {method:"PUT", data, origin:base})).status, 200);
  assert.deepEqual(await (await req("/api/data", {user:"different"})).json(), {profiles:[], entries:[]});
});

test("Self and Others drafts round-trip with evidence, provenance and optional typology", async () => {
  const req = harness();
  const profile = await (await req("/api/profile/other", {method:"PUT", data:{revision:0, name:"Bạn A"}})).json();
  assert.equal(profile.name, "Bạn A");
  for (const profileId of ["self", profile.id]) {
    const entry = observation(profileId, "rethink");
    const path = "/api/entry/" + entry.id;
    const draft = await (await req(path, {method:"PUT", data:entry})).json();
    assert.equal(draft.revision, 1);
    assert.equal(draft.completedAt, undefined);
    const reload = await (await req("/api/data")).json();
    assert.equal(reload.entries.find(record => record.id === entry.id).evidence[0].quote, entry.evidence[0].quote);
    const finish = {...draft, finish:true};
    assert.equal((await req(path, {method:"PUT", data:finish})).status, 400);
    assert.equal((await req(path, {method:"PUT", data:{...finish, linked:[]}})).status, 400);
    const complete = await (await req(path, {method:"PUT", data:{...finish,
      alternate:"Có thể lịch hiện tại vừa thay đổi.", system:profileId === "self" ? "" : "MBTI", type:"Giả thuyết Ti",
    }})).json();
    assert.equal(complete.revision, 2);
    assert.ok(complete.completedAt);
    assert.equal(complete.xp, 40);
    assert.equal(complete.system, profileId === "self" ? "" : "MBTI");
    assert.equal((await req(path, {method:"PUT", data:finish})).status, 409);
  }
  const state = await (await req("/api/data")).json();
  const stats = progress(state.entries);
  assert.equal(stats.streak, 1);
  assert.equal(stats.xp, 80);
  assert.deepEqual(stats.done, {observe:true, rethink:true, verify:false});
});

test("evidence must be the original text; editing preserves the raw event and won't duplicate XP", async () => {
  const req = harness();
  const entry = {...observation("self", "verify"), test:"Quan sát trong lần kế tiếp.", finish:true};
  const path = "/api/entry/" + entry.id;
  assert.equal((await req(path, {method:"PUT", data:{...entry, profileId:"unknown"}})).status, 400);
  assert.equal((await req(path, {method:"PUT", data:{...entry, evidence:[{...entry.evidence[0], quote:"Nội dung khác"}]}})).status, 400);
  const complete = await (await req(path, {method:"PUT", data:entry})).json();
  assert.equal(complete.xp, 40);
  const edited = await (await req(path, {method:"PUT", data:{...complete, raw:"new raw", hypothesis:"Giả thuyết sau khi xem lại"}})).json();
  assert.equal(edited.raw, entry.raw);
  assert.equal(edited.xp, complete.xp);
  assert.equal(edited.completedAt, complete.completedAt);
  assert.equal((await req(path, {method:"DELETE", data:{revision:edited.revision}})).status, 200);
  assert.equal((await (await req("/api/data")).json()).entries.length, 0);
});

test("streak counts calendar days during gaps and rank uses accumulated XP", () => {
  const entries = [0, 1, 1, 2, 4].map(offset => ({
    completedAt: addDays("2026-12-09", -offset) + "T12:00:00Z",
    xp: 30,
  }));
  assert.equal(progress(entries, "2026-12-09").streak, 3);
  assert.equal(progress(entries, "2026-12-10").streak, 3);
  assert.equal(progress(entries, "2026-12-11").streak, 0);
  assert.equal(progress(entries, "2026-12-09").longest, 3);
  assert.equal(progress(entries, "2026-12-09").rank, 1);
});

test("RPG migration preserves old observations, provenance, XP, and identity isolation", async () => {
  const req=harness();
  const old=observation("self","observe");
  const written=await (await req("/api/entry/"+old.id,{method:"PUT",data:{...old,finish:true}})).json();
  assert.equal(written.xp,30);
  const v2=await (await req("/api/rpg")).json();
  assert.equal(v2.lab.observations[0].text,old.raw);
  assert.equal(v2.lab.evidence[0].quote,old.evidence[0].quote);
  assert.equal(v2.lab.observations[0].legacy.reasoning,old.reasoning);
  assert.equal(v2.lab.awards[0].xp,30);
  assert.equal((await req("/api/rpg",{user:null})).status,401);
  const other=await (await req("/api/rpg",{user:"other-user"})).json();
  assert.equal(other.lab.observations.length,0);
  const saved=await (await req("/api/rpg",{method:"PUT",data:v2})).json();
  assert.equal(saved.revision,1);
  const erased=await (await req("/api/rpg",{method:"DELETE",data:{revision:saved.revision}})).json();
  assert.equal(erased.lab.observations.length,0);
  assert.equal((await (await req("/api/data")).json()).entries.length,0);
});

test("RPG capture, analysis links, and ledger survive reopen and reject repeated rewards", async () => {
  const req=harness();
  let saved=await (await req("/api/rpg")).json();
  const t=new Date().toISOString();
  const obs=(id,text)=>({id,profileId:"self",text,context:"Bạn bè",source:"",created:t,updated:t,when:t,archived:false});
  const first=obs("obs1","Tôi hỏi lại hạn nộp.");
  const second=obs("obs2","Tôi xem lịch trước khi trả lời.");
  const save=async (body)=>{
    const res=await req("/api/rpg",{method:"PUT",data:body});
    assert.equal(res.status,200,JSON.stringify(await res.clone().json()));
    return res.json();
  };
  saved.lab.observations=[first,second];
  saved.lab.evidence=[{id:"q1",observationId:first.id,quote:"hỏi lại hạn nộp",created:t}];
  saved=await save(saved);
  assert.equal(saved.lab.awards.length,0);
  saved.lab.analyses=[{id:"a1",profileId:"self",investigationId:"",framework:"MBTI",concept:"Te",hypothesisId:"",compareId:"",observationIds:[first.id],evidenceIds:["q1"],
    reasoning:"Mình muốn có một mốc thời gian cụ thể.",stance:"unclear",alternative:"",contrast:"",missionId:"",created:t,updated:t}];
  saved=await save(saved);
  assert.equal(saved.lab.awards.reduce((n,a)=>n+a.xp,0),20);
  const stale=structuredClone(saved);
  saved.lab.analyses[0].observationIds.push(second.id);
  saved.lab.analyses[0].alternative="Có thể mình đang lo trễ một công việc khác.";
  saved=await save(saved);
  assert.equal(saved.lab.awards.reduce((n,a)=>n+a.xp,0),40);
  const staleResponse=await req("/api/rpg",{method:"PUT",data:stale});
  assert.equal(staleResponse.status,409);
  const clone={...saved.lab.analyses[0],id:"a2"};
  saved.lab.analyses=[];
  saved=await save(saved);
  saved.lab.analyses=[clone];
  saved=await save(saved);
  const reload=await (await req("/api/rpg")).json();
  assert.equal(reload.lab.awards.reduce((n,a)=>n+a.xp,0),40);
  assert.equal(reload.lab.analyses[0].evidenceIds[0],"q1");
  assert.equal(reload.lab.practice.length,2);
});

test("RPG optimistic writes allow exactly one concurrent save", async()=>{
  const req=harness();
  const empty=await (await req("/api/rpg")).json();
  const competing=await Promise.all([req("/api/rpg",{method:"PUT",data:empty}),req("/api/rpg",{method:"PUT",data:empty})]);
  assert.deepEqual(competing.map(res=>res.status).sort(),[200,409]);
});

test("structured MBTI reasoning is saved against the selected type and function", async()=>{
  const req=harness();
  const saved=await (await req("/api/rpg")).json();
  const at=new Date().toISOString();
  saved.lab.observations=[{id:"mbti-observation",profileId:"self",text:"Tôi so sánh ba kết quả trước khi chọn phương án.",context:"Ra quyết định",source:"",when:at,created:at,updated:at,archived:false}];
  saved.lab.hypotheses=[{id:"mbti-intj",profileId:"self",framework:"MBTI",investigationId:"",label:"INTJ",fields:{dominant:"Ni",auxiliary:"Te",tertiary:"Fi",inferior:"Se"},current:true,created:at,updated:at}];
  const analysis={id:"mbti-reasoning",profileId:"self",investigationId:"",framework:"MBTI",concept:"",hypothesisId:"mbti-intj",compareId:"",
    observationIds:["mbti-observation"],evidenceIds:[],reasoning:"Đối chiếu kết quả là một dấu hiệu cần xem thêm khi xét Te.",
    stance:"unclear",alternative:"",contrast:"",missionId:"",created:at,updated:at};
  const submit=(type,fn)=>req("/api/rpg",{method:"PUT",data:{...saved,lab:{...saved.lab,analyses:[{...analysis,mbti:{type,function:fn}}]}}});
  assert.equal((await submit("INTJ","Ti")).status,400);
  assert.equal((await submit("INTP","Ti")).status,400);
  assert.equal((await submit("INTJ","Te")).status,200);
  const result=await (await req("/api/rpg")).json();
  assert.deepEqual(result.lab.analyses[0].mbti,{type:"INTJ",function:"Te"});
  assert.equal(result.lab.analyses[0].hypothesisId,"mbti-intj");
});
