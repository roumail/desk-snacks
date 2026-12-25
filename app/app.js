{
const E=(n,d,c,x,v)=>({n,d,c,x,v});
const W={
 A:{name:"Workout A",halves:[
  {t:"First half: upper back + shoulders",ex:[
   E("Dumbbell row, 5 kg","8–10 each arm","Hand and knee on a chair. Pull to your hip.","12–15 reps → 1 s pause at top → 3 s lowering → 10 kg","bodyrow"),
   E("Downward dog","hold 10–20 s","Knees bent, heels up, hips high. Push the floor away.","Straighter legs → feet on a step","pike-stand")]},
  {t:"Second half: legs + core",ex:[
   E("Half lunge","5–8 each leg","Hold the chair. Short step back, bend halfway.","Deeper → no chair → 5 kg at chest","lunge"),
   E("Back press + small curl","8–10","Knees bent, lower back pressed down, lift shoulders a little.","Bring knees in too","hollow-body-crunch")]}]},
 B:{name:"Workout B",halves:[
  {t:"First half: push + glutes",ex:[
   E("Wall push-up","8–10","Hands on the wall, body straight.","Hands on the desk edge","incline-push-up"),
   E("Glute bridge","8–10","On your back, knees bent. Lift hips, squeeze.","2 s pause at top → 5 kg on hips","easy-bridge-raise")]},
  {t:"Second half: legs + core",ex:[
   E("Sit to stand","8–10","Sit to a chair, stand tall. Hands if needed.","No hands → stop above seat → 5 kg at chest","squat"),
   E("Plank","hold 10–20 s","Forearms. Knees down if your back sags.","+5 s","plank")]}]}
};
const WEEKS=[{n:"Week 1",r:[1,2]},{n:"Week 2",r:[2,2]},{n:"Week 3",r:[2,2]},{n:"Week 4",r:[2,3]}];
const WARM=["20 arm circles each way","10 slow squats to a chair","10 cat-cows"];
const COOL=["Child's pose, 30 s","Hamstring stretch, knees soft, 30 s each leg","5 slow breaths"];
const WEEKDAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
const FIRST_BLOCK={start:"2026-12-07",days:["Mon","Thu","Fri"]};

// ---------- dates: local calendar days as "YYYY-MM-DD" ----------
const pad=(n)=>String(n).padStart(2,"0");
const iso=(d)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=(s)=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const daysBetween=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const weekday=(s)=>WEEKDAYS[(parse(s).getDay()+6)%7];
const dayMonth=(s)=>{const d=parse(s);return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`};
const withYear=(s)=>`${dayMonth(s)} ${parse(s).getFullYear()}`;
const label=(s)=>`${weekday(s)} ${dayMonth(s)}`;
const todayIso=()=>iso(new Date());
const SLOT=/^\d{4}-\d{2}-\d{2}-[12]$/;
const DATE=/^\d{4}-\d{2}-\d{2}$/;
// Ticks saved before halves had dates were "<week>-<day>-<half>" in the first block.
const OLD=/^([0-3])-([0-2])-([12])$/;
const dated=(k)=>{const m=OLD.exec(k);return m?`${addDays(FIRST_BLOCK.start,7*m[1]+[0,3,4][m[2]])}-${m[3]}`:k};

// Every half of these blocks; a block ends where the next one starts.
function schedule(list,cut=true){
 return list.flatMap((b,bi)=>{
  const end=cut&&bi+1<list.length?addDays(list[bi+1].start,-1):addDays(b.start,27);
  const dates=[];
  for(let i=0;i<28;i++){const d=addDays(b.start,i);if(d>end)break;if(b.days.includes(weekday(d)))dates.push(d)}
  return dates.flatMap((date,i)=>[0,1].map((h)=>({k:`${date}-${h+1}`,date,h,p:i%2?"B":"A",wi:Math.floor(daysBetween(b.start,date)/7),block:bi})));
 });
}

const KEY="desk-snacks-v1",SKEY="desk-snacks-skipped",BKEY="desk-snacks-blocks",MKEY="desk-snacks-madeup",TIMES_KEY="desk-snacks-times",SPLITS_KEY="desk-snacks-steps",PKEY="desk-snacks-pos",TKEY="desk-snacks-token",QKEY="desk-snacks-pending";
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")||d}catch(e){return d}};
const validBlocks=(a)=>Array.isArray(a)&&a.length>0&&a.every((b)=>DATE.test(b?.start)&&Array.isArray(b.days)&&b.days.length>0&&b.days.every((d)=>WEEKDAYS.includes(d)));
const ordered=(b)=>({start:b.start,days:WEEKDAYS.filter((d)=>b.days.includes(d))});
const doneLoaded=load(KEY,{});
let done=new Set(Object.keys(doneLoaded).filter((k)=>doneLoaded[k]===true).map(dated).filter((k)=>SLOT.test(k)));
let skipped=new Set(load(SKEY,[]).map(dated).filter((k)=>SLOT.test(k)));
let blocks=validBlocks(load(BKEY,null))?load(BKEY,null).map(ordered):[FIRST_BLOCK];
// Made-up halves: the half's key -> the date it was made up.
const validMadeUp=(o)=>Object.fromEntries(Object.entries(o&&typeof o==="object"?o:{}).filter(([k,d])=>SLOT.test(k)&&DATE.test(d)));
let madeUp=validMadeUp(load(MKEY,{}));
// How long finished halves took: the half's key -> seconds.
const validTimes=(o)=>Object.fromEntries(Object.entries(o&&typeof o==="object"?o:{}).filter(([k,n])=>SLOT.test(k)&&Number.isInteger(n)&&n>=0).sort());
const mmss=(n)=>`${pad(Math.floor(n/60))}:${pad(n%60)}`;
let times=validTimes(load(TIMES_KEY,{}));
// That time split by step: the half's key -> {step key -> seconds}; steps of no time are left out.
const STEP_KEY=/^(warm|cool|rest-[12]|[123]-[12])$/;
const validSplits=(o)=>Object.fromEntries(Object.entries(o&&typeof o==="object"?o:{}).filter(([k])=>SLOT.test(k))
 .map(([k,t])=>[k,Object.fromEntries(Object.entries(t&&typeof t==="object"?t:{}).filter(([x,n])=>STEP_KEY.test(x)&&Number.isInteger(n)&&n>0))])
 .filter(([,t])=>Object.keys(t).length).sort(([a],[b])=>a<b?-1:1));
let splits=validSplits(load(SPLITS_KEY,{}));
let pos=load(PKEY,{}),pending=load(QKEY,[]);
let token=null;try{token=localStorage.getItem(TKEY)}catch(e){}
const sorted=(set)=>[...set].sort();
const save=()=>{try{
 localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(sorted(done).map((k)=>[k,true]))));
 localStorage.setItem(SKEY,JSON.stringify(sorted(skipped)));
 localStorage.setItem(MKEY,JSON.stringify(madeUp));
 localStorage.setItem(TIMES_KEY,JSON.stringify(times));
 localStorage.setItem(SPLITS_KEY,JSON.stringify(splits));
 localStorage.setItem(BKEY,JSON.stringify(blocks));
 localStorage.setItem(PKEY,JSON.stringify(pos));
 localStorage.setItem(QKEY,JSON.stringify(pending));
}catch(e){}};

const block=()=>blocks[blocks.length-1];
const blockSlots=()=>schedule([block()]);
const stateOf=(s)=>done.has(s.k)?"done":madeUp[s.k]?"madeup":skipped.has(s.k)?"skipped":s.date<todayIso()?"missed":"upcoming";
const counts=(s)=>done.has(s.k)||Boolean(madeUp[s.k]);
// One queue: today's halves, then the block's oldest missed half to make up, then the next half.
function current(){
 const t=todayIso(),b=block(),slots=blockSlots();
 const todays=slots.find((s)=>s.date===t&&stateOf(s)==="upcoming");
 if(todays)return todays;
 if(t<=addDays(b.start,27)){
  const missed=slots.find((s)=>stateOf(s)==="missed");
  if(missed)return {...missed,makeup:true};
 }
 return slots.find((s)=>stateOf(s)==="upcoming");
}

// Every change is an op, so it can be replayed on the branch's latest state.
const snapshot=(st)=>JSON.stringify([sorted(st.done),sorted(st.skipped),st.blocks,Object.entries(st.madeUp).sort(),Object.entries(st.times).sort(),st.splits]);
function apply(st,op){
 const before=snapshot(st);
 if(op.op==="done"){st.done.add(op.k);st.skipped.delete(op.k)}
 else if(op.op==="undone")st.done.delete(op.k);
 else if(op.op==="skipped"){st.skipped.add(op.k);st.done.delete(op.k)}
 else if(op.op==="unskipped")st.skipped.delete(op.k);
 else if(op.op==="madeup"){st.madeUp={...st.madeUp,[op.k]:op.on};st.done.delete(op.k);st.skipped.delete(op.k)}
 else if(op.op==="unmadeup"){const {[op.k]:_gone,...rest}=st.madeUp;st.madeUp=rest}
 else if(op.op==="settings")st.blocks=[...st.blocks.slice(0,-1),{start:op.start,days:op.days}];
 else if(op.op==="block")st.blocks=[...st.blocks,{start:op.start,days:op.days}];
 // A half keeps the first time saved for it, with its steps, until it is no longer done.
 if(op.op==="done"||op.op==="madeup"){
  if(op.s!==undefined&&st.times[op.k]===undefined){
   st.times=validTimes({...st.times,[op.k]:op.s});
   st.splits=validSplits({...st.splits,[op.k]:op.t});
  }
 }else if(op.k){
  const {[op.k]:_time,...restTimes}=st.times,{[op.k]:_split,...restSplits}=st.splits;
  st.times=restTimes;st.splits=restSplits;
 }
 return snapshot(st)!==before;
}
const halfLabel=(k)=>`${label(k.slice(0,10))}, half ${k.slice(11)}`;
const took=(op)=>op.s===undefined?"":`, in ${mmss(op.s)}`;
const message=(op)=>op.op==="madeup"?`Made up: ${halfLabel(op.k)}, on ${label(op.on)}${took(op)}`
 :op.op==="unmadeup"?`Not made up: ${halfLabel(op.k)}`
 :op.op==="settings"?`Settings: ${op.days.join(", ")} from ${withYear(op.start)}`
 :op.op==="block"?`New block from ${withYear(op.start)}`
 :`${{done:"Done",undone:"Undone",skipped:"Skipped",unskipped:"Unskipped"}[op.op]}: ${halfLabel(op.k)}${took(op)}`;
function change(op){
 const st={done,skipped,blocks,madeUp,times,splits};
 apply(st,op);
 ({done,skipped,blocks,madeUp,times,splits}=st);
 if(token)pending.push(op);
 save();renderAll();
 flush();
}

// ---------- sync with the progress branch ----------
const API="https://api.github.com/repos/roumail/desk-snacks/contents/progress.json";
let sync=token?"syncing":"off",flushing=false,askToken=false;
async function call(method,body){
 const res=await fetch(method==="GET"?`${API}?ref=progress`:API,{method,cache:"no-store",
  headers:{Authorization:`Bearer ${token}`,Accept:"application/vnd.github+json",...(body?{"Content-Type":"application/json"}:{})},
  body:body&&JSON.stringify(body)});
 if(res.status===401||res.status===403)throw "rejected";
 return res;
}
async function readBranch(){
 const res=await call("GET");
 if(!res.ok)throw "unsynced";
 const j=await res.json(),p=JSON.parse(atob(j.content.replace(/\s/g,"")));
 const raw=[...(Array.isArray(p.done)?p.done:[]),...(Array.isArray(p.skipped)?p.skipped:[])];
 const keys=(a)=>new Set((Array.isArray(a)?a:[]).filter((k)=>typeof k==="string").map(dated).filter((k)=>SLOT.test(k)));
 return {done:keys(p.done),skipped:keys(p.skipped),blocks:validBlocks(p.blocks)?p.blocks.map(ordered):[FIRST_BLOCK],madeUp:validMadeUp(p.madeUp),times:validTimes(p.times),splits:validSplits(p.steps),sha:j.sha,
  stale:!validBlocks(p.blocks)||raw.some((k)=>OLD.test(k))};
}
const content=(st)=>btoa(JSON.stringify({done:sorted(st.done),skipped:sorted(st.skipped),blocks:st.blocks,
 ...(Object.keys(st.madeUp).length?{madeUp:st.madeUp}:{}),
 ...(Object.keys(st.times).length?{times:st.times}:{}),
 ...(Object.keys(st.splits).length?{steps:st.splits}:{})})+"\n");
async function write(st,sha,msg){
 const res=await call("PUT",{message:msg,branch:"progress",sha,content:content(st)});
 if(res.status===409)return null;
 if(!res.ok)throw "unsynced";
 return (await res.json()).content.sha;
}
async function flush(){
 if(!token||flushing)return;
 flushing=true;sync="syncing";renderSync();
 try{
  let branch=await readBranch(),conflicts=0;
  if(branch.stale){
   const sha=await write(branch,branch.sha,"Ticks moved to their dates");
   if(!sha)throw "unsynced";
   branch={...branch,sha,stale:false};
  }
  while(pending.length){
   const op=pending[0],next={done:new Set(branch.done),skipped:new Set(branch.skipped),blocks:branch.blocks,madeUp:branch.madeUp,times:branch.times,splits:branch.splits};
   if(apply(next,op)){
    const sha=await write(next,branch.sha,message(op));
    if(!sha){if(++conflicts<3){branch=await readBranch();continue}throw "unsynced"}
    branch={...next,sha};
   }
   pending.shift();save();
  }
  ({done,skipped,blocks,madeUp,times,splits}=branch);sync="synced";
 }catch(e){
  sync=e==="rejected"?"rejected":"unsynced";
  if(sync==="rejected")askToken=true;
 }
 flushing=false;save();renderAll();
}
const syncEl=document.getElementById("sync");
function renderSync(){
 syncEl.dataset.sync=sync;
 const n=pending.length;
 let h={off:"<span>Not synced: ticks stay on this device.</span>",syncing:"<span>Syncing…</span>",synced:"<span class=\"ok\">✓ Synced</span>",
  unsynced:`<span>Not synced: ${n} change${n===1?"":"s"} waiting.</span><button type="button" data-testid="sync-retry">Retry</button>`,
  rejected:"<span>GitHub didn't accept the token.</span>"}[sync];
 if(askToken)h+=`<input data-testid="sync-token" type="password" autocomplete="off" aria-label="GitHub token" placeholder="GitHub token"><button type="button" data-testid="sync-save">Save</button>`;
 else if(sync==="off")h+=`<button type="button" data-testid="sync-connect">Add token</button>`;
 syncEl.innerHTML=h;
}
syncEl.addEventListener("click",(e)=>{
 const id=e.target.dataset.testid;
 if(id==="sync-connect"){askToken=true;renderSync();syncEl.querySelector("input").focus()}
 else if(id==="sync-retry")flush();
 else if(id==="sync-save"){
  const t=syncEl.querySelector("input").value.trim();if(!t)return;
  token=t;try{localStorage.setItem(TKEY,t)}catch(e){}
  askToken=false;
  // Ticks made on this device so far are added to the branch; ones already there change nothing.
  sorted(done).forEach((k)=>pending.push({op:"done",k,s:times[k],t:splits[k]}));
  sorted(skipped).forEach((k)=>pending.push({op:"skipped",k}));
  Object.entries(madeUp).forEach(([k,on])=>pending.push({op:"madeup",k,on,s:times[k],t:splits[k]}));
  save();flush();
 }
});

// ---------- the Up next card ----------
const exHTML=(x)=>`<div class="ex"><b>${x.n}</b><span class="dose">${x.d}</span><span class="how">${x.c}</span><span class="nx">Next: ${x.x}</span></div>`;
function steps(s){
 const [mn,mx]=WEEKS[s.wi].r,ex=W[s.p].halves[s.h].ex,out=[{t:"intro"},{t:"warm"}];
 for(let r=1;r<=mx;r++){ex.forEach((e,i)=>out.push({t:"ex",r,i,e}));if(r<mx)out.push({t:r>=mn?"choice":"rest",r})}
 out.push({t:"cool"});
 return out;
}
const STEP={intro:"intro",warm:"warm",ex:"exercise",rest:"rest",choice:"choice",cool:"cool"};
const el=document.getElementById("next");
// Seconds since the half in progress was started, if that was today.
const elapsed=()=>pos.at&&iso(new Date(pos.at))===todayIso()?Math.max(0,Math.floor((Date.now()-pos.at)/1000)):undefined;
const stepKey=(x)=>x.t==="ex"?`${x.r}-${x.i+1}`:x.t==="rest"||x.t==="choice"?`rest-${x.r}`:x.t;
// Leaving the step at pos.i: its time is added to those so far. pos.from is when it was shown, in seconds from the start.
function stepDone(s){
 const n=elapsed();if(n===undefined)return {};
 const key=stepKey(steps(s)[pos.i]),t=pos.t??{};
 return {from:n,t:{...t,[key]:(t[key]??0)+Math.max(0,n-(pos.from??0))}};
}
setInterval(()=>{
 const c=el.querySelector("[data-testid=half-clock]"),n=elapsed(),text=n===undefined?"":mmss(n);
 if(c&&c.textContent!==text)c.textContent=text;
},250);
const title=(s)=>`<small>${WEEKS[s.wi].n} · ${s.makeup?"Make up ":""}${label(s.date)} · ${s.h?"afternoon":"morning"}</small><div class="id"><span class="tag">${s.p}</span><b>${W[s.p].name} · Half ${s.h+1}</b><span class="hc">${s.h+1}</span></div>`;
// The half's steps in order, a line per round; the longest exercise or rest stands out.
function splitsHTML(s){
 const t=splits[s.k];if(!t)return "";
 const longest=Object.keys(t).filter((k)=>k!=="warm"&&k!=="cool").sort((a,b)=>t[b]-t[a])[0];
 const one=(k,name)=>t[k]?`<span data-longest="${k===longest}">${name} ${mmss(t[k])}</span>`:"";
 const lines=[one("warm","Warm-up")];
 for(let r=1;r<=WEEKS[s.wi].r[1];r++){
  const did=W[s.p].halves[s.h].ex.map((e,i)=>one(`${r}-${i+1}`,e.n)).filter(Boolean).join(" · ");
  lines.push(did&&`Round ${r}: ${did}`,one(`rest-${r}`,"Rest"));
 }
 lines.push(one("cool","Cool-down"));
 return `<ul class="splits" data-testid="summary-steps">${lines.filter(Boolean).map((x)=>`<li>${x}</li>`).join("")}</ul>`;
}
let summary=null; // the half just finished and its rounds, until Continue
function renderSummary(){
 const {s,rounds}=summary,n=times[s.k],slots=blockSlots(),nx=current();
 el.dataset.slot=s.k;el.dataset.step="summary";el.dataset.makeup=String(Boolean(s.makeup));
 el.innerHTML=`<div class="nh">${title(s)}</div><div class="pane"><p class="ok">✓ Half ${s.h+1} done</p>${n===undefined?"":`<p class="big" data-testid="summary-time">${mmss(n)}</p>`}${splitsHTML(s)}
  <p class="cue" data-testid="summary-did">${rounds} round${rounds===1?"":"s"} of ${W[s.p].halves[s.h].ex.map((e)=>e.n).join(" and ")}</p><p class="cue" data-testid="summary-block">${slots.filter(counts).length} of ${slots.length} halves done</p>
  ${nx?`<p class="then" data-testid="summary-next">Next: ${nx.makeup?"Make up ":""}${label(nx.date)} · ${W[nx.p].name} · Half ${nx.h+1}</p>`:""}<button class="done" type="button" data-testid="step-next" data-continue>Continue</button></div>`;
}
function renderNext(){
 if(summary&&!counts(summary.s))summary=null;
 if(summary){renderSummary();return}
 const s=current();
 if(!s){
  el.dataset.slot="";el.dataset.step="block-done";el.dataset.makeup="false";
  el.innerHTML=`<div class="nh"><small>${dayMonth(block().start)} to ${dayMonth(addDays(block().start,27))}</small><b>4 weeks complete</b></div><div class="pane"><p>Same days, starting today.</p><button class="done" type="button" data-testid="new-block" data-newblock>Start a new block</button></div>`;
  return;
 }
 const w=WEEKS[s.wi],[mn,mx]=w.r,st=steps(s),n=W[s.p].halves[s.h].ex.length;
 const i=pos.k===s.k?Math.min(pos.i,st.length-1):0,cur=st[i];
 const coolAt=st.length-1;
 el.dataset.slot=s.k;el.dataset.step=STEP[cur.t];el.dataset.makeup=String(Boolean(s.makeup));
 const state=(j)=>j<i?"done":j===i?"now":"";
 // Cooling down early keeps the last exercise done in pos.b: the rounds after it were left out.
 const skippedRound=(r)=>cur.t==="cool"&&pos.b!==undefined&&r>st[pos.b].r;
 let bar=`<div data-part class="seg w ${state(1)}"><i><b></b></i><span>Warm-up</span></div>`;
 for(let r=1;r<=mx;r++){
  const idx=st.map((x,j)=>x.t==="ex"&&x.r===r?j:-1).filter((j)=>j>=0);
  const segSt=idx.every((j)=>j<i)?"done":idx.includes(i)?"now":"";
  bar+=`<div data-part class="seg ${segSt}${r>mn?" opt":""}${r>mn&&skippedRound(r)?" skip":""}"><i>${idx.map((j)=>`<b class="${j<i?"done":j===i?"now":""}"></b>`).join("")}</i><span>Round ${r}${r>mn?" (opt.)":""}</span></div>`;
  if(r<mx){const j=st.findIndex((x)=>(x.t==="rest"||x.t==="choice")&&x.r===r);bar+=`<div data-part class="seg r ${state(j)}${r>=mn&&skippedRound(r+1)?" skip":""}"><i><b></b></i><span>Rest</span></div>`}
 }
 bar+=`<div data-part class="seg cd ${state(coolAt)}"><i><b></b></i><span>Cool-down</span></div>`;
 const nx=st[i+1],nxName=!nx?"":nx.t==="ex"?nx.e.n:nx.t==="cool"?"Cool-down":nx.t==="warm"?"Warm-up":"Rest";
 const go=(j,text,cls="done",back)=>`<button class="${cls}" type="button" data-testid="${cls==="done"?"step-next":"step-cool-down"}" data-go="${j}"${back===undefined?"":` data-back="${back}"`}>${text}</button>`;
 let pane;
 if(cur.t==="intro"){
  const hf=W[s.p].halves[s.h],slots=blockSlots(),prev=slots[slots.findIndex((x)=>x.k===s.k)-1];
  const justDone=prev&&done.has(prev.k)&&prev.date===s.date;
  pane=`<div class="pane intro">${justDone?`<p class="ok">✓ Half 1 done${times[prev.k]===undefined?"":` in ${mmss(times[prev.k])}`}</p>`:""}<div class="lbl">${hf.t.replace(/^[^:]*: /,"")} · ${mn===mx?mx:mn+"–"+mx} rounds</div><ul>${hf.ex.map((e)=>`<li>${e.n}<span>${e.d}</span></li>`).join("")}</ul>
  ${go(i+1,"Start warm-up")}<button class="back" type="button" data-testid="skip-half" data-skip>Skip this half</button>`;
 }else if(cur.t==="warm"){
  pane=`<div class="pane w"><div class="lbl w">Warm-up · 3–5 min</div><ul class="wl">${WARM.map((x)=>`<li>${x}</li>`).join("")}</ul><p class="cue">Still stiff? Repeat it.</p>
  ${go(i+1,"Start round 1")}`;
 }else if(cur.t==="ex"){
  pane=`<div class="pane"><div class="lbl">Round ${cur.r} · exercise ${cur.i+1} of ${n}</div><p class="big">${cur.e.n}</p><p class="dosebig">${cur.e.d}</p><p class="cue">${cur.e.c}</p>
  ${go(i+1,`Next: ${nxName}`)}<button class="watch" type="button" data-testid="watch-demo" data-watch="${cur.e.v}"${missing(cur.e.v)?" disabled":""}>${missing(cur.e.v)?"No demo on the shelf":"Watch demo"}</button>`;
 }else if(cur.t==="cool"){
  pane=`<div class="pane cd"><div class="lbl cd">Cool-down · 2 min</div><ul class="wl">${COOL.map((x)=>`<li>${x}</li>`).join("")}</ul>
  <button class="done" type="button" data-testid="finish-half" data-fin>Done, finish this half</button>`;
 }else{
  const first=W[s.p].halves[s.h].ex[0].n;
  pane=`<div class="pane r"><div class="lbl">Round ${cur.r} done</div><p class="big">Rest 30–60 s</p><p class="cue">Then round ${cur.r+1}: ${first}.</p>`+
  (cur.t==="choice"?`<div class="row2">${go(i+1,`Start round ${cur.r+1}`)}${go(coolAt,"Cool down","done alt",i-1)}</div>`:go(i+1,`Start round ${cur.r+1}`));
 }
 if(i>0)pane+=`<button class="back" type="button" data-testid="step-back" data-go="${cur.t==="cool"&&pos.b!==undefined?pos.b:i-1}">← Back</button>`;
 pane+=`</div>`;
 el.innerHTML=`<div class="nh">${i>0&&elapsed()!==undefined?`<span class="clk" role="timer" aria-live="off" aria-label="Time so far" data-testid="half-clock">${mmss(elapsed())}</span>`:""}${title(s)}</div><div class="bar" data-testid="step-bar">${bar}</div>${pane}`;
}
el.addEventListener("click",(e)=>{
 const b=e.target.closest("button");if(!b)return;
 const s=current();
 if(b.dataset.continue!==undefined){summary=null;renderAll();return}
 if(b.dataset.watch){playVideo(b.dataset.watch);return}
 if(b.dataset.newblock!==undefined){pos={};change({op:"block",start:todayIso(),days:block().days});return}
 if(b.dataset.go!==undefined){
  // The clock starts on leaving the start screen, and going back there resets it.
  const to=+b.dataset.go,under=pos.k===s.k&&pos.i>0;
  const timing=!under?{at:Date.now()}:pos.at?{at:pos.at,...stepDone(s)}:{};
  pos={k:s.k,i:to,...(to>0?timing:{}),...(b.dataset.back===undefined?{}:{b:+b.dataset.back})};save();renderAll();
 }
 else if(b.dataset.fin!==undefined){
  // Cooling down early keeps the last exercise done in pos.b; otherwise every round was done.
  const n=elapsed(),{t}=stepDone(s);
  summary={s,rounds:pos.b===undefined?WEEKS[s.wi].r[1]:steps(s)[pos.b].r};
  pos={};change(s.makeup?{op:"madeup",k:s.k,on:todayIso(),s:n,t}:{op:"done",k:s.k,s:n,t});
 }
 else if(b.dataset.skip!==undefined){pos={};change({op:"skipped",k:s.k})}
});

// ---------- the tracker ----------
const grid=document.getElementById("grid");
function renderGrid(){
 const b=block(),slots=blockSlots(),cs=current()||{},cur=cs.k,going=pos.k===cur&&pos.i>0,t=todayIso();
 grid.style.gridTemplateColumns=`auto repeat(${b.days.length},minmax(0,1fr))`;
 let h='<div class="hd" style="padding-left:14px"></div>'+b.days.map((d)=>`<div class="hd" data-testid="tracker-day">${d}</div>`).join("");
 for(let wi=0;wi<4;wi++){
  const ws=addDays(b.start,7*wi),cw=wi===cs.wi?" cw":"";
  const nv=weekFiles?.[wi+1]?.length??0;
  h+=`<div class="wk${cw}${cw?"":" dim"}" data-testid="tracker-week">Week ${wi+1}<small>${dayMonth(ws)}</small>${nv?`<button type="button" class="wv" data-testid="week-videos-${wi+1}" data-week-videos="${wi+1}">▶ ${nv} video${nv===1?"":"s"}</button>`:""}</div>`;
  b.days.forEach((d)=>{
   const date=[0,1,2,3,4,5,6].map((i)=>addDays(ws,i)).find((x)=>weekday(x)===d);
   const two=slots.filter((s)=>s.date===date);
   if(!two.length){h+=`<div class="day${cw}"></div>`;return}
   const p=two[0].p,isToday=cs.date===date;
   h+=`<div class="day${cw}"><span class="tag${isToday?"":" dim"}" title="${W[p].name}" data-testid="tracker-workout-${date}">${p}</span>`+two.map((s)=>{
    const st=stateOf(s),on=st==="done";
    return `<button type="button" class="hole${on?" on":""}${st==="skipped"?" skip":""}${st==="missed"?" miss":""}${st==="madeup"?" madeup":""}${s.k===cur?" cur"+(going?" go":""):""}${st==="upcoming"&&s.k!==cur?" dim":""}" data-k="${s.k}" data-testid="slot-${s.k}" data-state="${st}" data-current="${s.k===cur}" aria-pressed="${on}" aria-label="${label(date)} workout ${p} ${s.h?"second":"first"} half, ${st}"${s.date>t?" disabled":""}>${s.h+1}</button>`;
   }).join("")+`</div>`;
  });
 }
 grid.innerHTML=h;
 const n=slots.filter(counts).length;
 document.getElementById("prog").innerHTML=`<span data-testid="tracker-count">${n} of ${slots.length} halves done</span><i><s style="width:${n/slots.length*100}%"></s></i>`;
}
let focusWeek=null;
grid.addEventListener("click",(e)=>{
 const wv=e.target.closest("[data-week-videos]");
 if(wv){focusWeek=wv.dataset.weekVideos;location.hash="videos";return}
 const b=e.target.closest(".hole");if(!b||b.disabled)return;
 const k=b.dataset.k;
 change({op:madeUp[k]?"unmadeup":skipped.has(k)?"unskipped":done.has(k)?"undone":"done",k});
 grid.querySelector(`[data-k="${k}"]`)?.focus();
});

// ---------- exercise videos, from the Desk Snacks folder in Google Drive ----------
const EXERCISES=Object.values(W).flatMap((w)=>w.halves.flatMap((h)=>h.ex));
const GOOGLE_KEPT="desk-snacks-google",FILES="https://www.googleapis.com/drive/v3/files";
let googleSetUp=null,gsi=null,reader=null,player=null,shelfFiles=null,playing=0;
let onShelf=null; // the clips on the shelf, once it has been read
const missing=(clip)=>onShelf!==null&&!onShelf.has(clip);
let gToken=null;try{gToken=JSON.parse(sessionStorage.getItem(GOOGLE_KEPT))}catch(e){}
async function googleConfig(){
 if(googleSetUp===null){
  try{const res=await fetch("google.json",{cache:"no-cache"});googleSetUp=res.ok?await res.json():false}catch(e){googleSetUp=false}
  if(googleSetUp&&typeof googleSetUp.clientId!=="string")googleSetUp=false;
 }
 return googleSetUp;
}
const loadGsi=()=>gsi??=new Promise((resolve,reject)=>{
 const script=document.createElement("script");
 script.src="https://accounts.google.com/gsi/client";
 script.onload=resolve;
 script.onerror=()=>{gsi=null;reject(new Error("Google can't be reached."))};
 document.head.append(script);
});
const signedIn=()=>Boolean(gToken)&&Date.now()<gToken.expiresAt;
function signIn(clientId){
 return new Promise((resolve,reject)=>{
  const closed=()=>reject(new Error("The Google sign-in was closed."));
  google.accounts.oauth2.initTokenClient({client_id:clientId,scope:"https://www.googleapis.com/auth/drive.readonly",prompt:"",
   callback:(r)=>{
    if(!r.access_token)return closed();
    gToken={value:r.access_token,expiresAt:Date.now()+(r.expires_in-60)*1000};
    try{sessionStorage.setItem(GOOGLE_KEPT,JSON.stringify(gToken))}catch(e){}
    resolve();
   },
   error_callback:closed}).requestAccessToken();
 });
}
async function drive(url,headers={}){
 let res;
 try{res=await fetch(url,{headers:{Authorization:`Bearer ${gToken.value}`,...headers}})}catch(e){throw new Error("Google Drive can't be reached.")}
 if(res.status===401){
  gToken=null;shelfFiles=null;
  try{sessionStorage.removeItem(GOOGLE_KEPT)}catch(e){}
  throw new Error("The Google sign-in ran out: tap Play again.");
 }
 if(!res.ok)throw new Error("Google Drive can't be reached.");
 return res;
}
const FOLDER="application/vnd.google-apps.folder";
// The Desk Snacks folder's files, and the files in its "Week 1" … "Week 4" folders.
async function listShelf(){
 const q=encodeURIComponent(`name = 'Desk Snacks' and mimeType = '${FOLDER}' and trashed = false`);
 const folder=(await (await drive(`${FILES}?q=${q}&fields=files(id,name)&pageSize=10`)).json()).files?.[0];
 if(!folder)throw new Error("The Desk Snacks folder isn't shared with this Google account.");
 const list=async(id)=>(await (await drive(`${FILES}?q=${encodeURIComponent(`'${id}' in parents and trashed = false`)}&fields=files(id,name,size,mimeType)&pageSize=1000`)).json()).files??[];
 const inside=await list(folder.id),weeks={};
 for(const f of inside){
  const m=f.mimeType===FOLDER&&/^Week ([1-4])$/.exec(f.name);
  if(m)weeks[m[1]]=await list(f.id);
 }
 return {files:inside.filter((f)=>f.mimeType!==FOLDER),weeks};
}
let weekFiles=null; // week number -> its videos ({id, name, size, title}), once the shelf has been read
const esc=(t)=>t.replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Signed in, the reader loaded and the shelf read; returns the reader.
async function openShelf(){
 const config=await googleConfig();
 if(!config)throw new Error("Videos aren’t set up on this site yet.");
 if(!signedIn()){await loadGsi();await signIn(config.clientId)}
 const shelf=await (reader??=import("./vendor/shelfvideo-1.1.1/shelfvideo.js"));
 if(!shelfFiles){
  const {files,weeks}=await listShelf();
  shelfFiles=files;
  onShelf=new Set(files.filter((f)=>shelf.isContainer(f.name)).map((f)=>shelf.titleOf(f.name)));
  weekFiles=Object.fromEntries(Object.entries(weeks).map(([n,list])=>[n,list.filter((f)=>shelf.isContainer(f.name))
   .map((f)=>({...f,title:shelf.titleOf(f.name)})).sort((a,b)=>a.title.localeCompare(b.title))]));
  renderAll();
  if(route()==="videos")renderVideos();
 }
 return shelf;
}
const overlay=document.getElementById("overlay"),demoVideo=document.getElementById("demo"),ovMsg=document.getElementById("ov-msg");
// Plays a file of the shelf in the overlay; pick(reader) finds it once the shelf is read.
async function play(title,pick){
 const me=++playing;
 document.getElementById("ov-title").textContent=title;
 ovMsg.textContent="Loading…";
 overlay.hidden=false;
 try{
  const shelf=await openShelf();
  const file=pick(shelf);
  player??=shelf.attach(demoVideo);
  await player.load({name:file.name,size:Number(file.size),
   read:async(start,end)=>(await drive(`${FILES}/${file.id}?alt=media`,{Range:`bytes=${start}-${end-1}`})).arrayBuffer()});
  if(me!==playing)return;
  ovMsg.textContent="";
  await demoVideo.play().catch(()=>{});
 }catch(e){
  if(me===playing)ovMsg.textContent=e.message;
 }
}
function playVideo(clip){
 const ex=EXERCISES.find((x)=>x.v===clip);
 play(ex.n,(shelf)=>{
  const file=shelfFiles.find((f)=>shelf.isContainer(f.name)&&shelf.titleOf(f.name)===clip);
  if(!file)throw new Error(`No video for ${ex.n} on the shelf yet.`);
  return file;
 });
}
document.getElementById("close-video").addEventListener("click",async()=>{
 playing++;
 overlay.hidden=true;
 demoVideo.pause();
 await player?.unload();
});

// ---------- settings, dashboard and videos ----------
const plan=document.getElementById("plan"),view=document.getElementById("view");
let month=null;
function renderSettings(){
 const b=block();
 view.innerHTML=`<section class="band"><div class="wrap view" data-testid="settings"><h2>Settings</h2>
  <fieldset><legend>Workout days</legend>${WEEKDAYS.map((d)=>`<label class="chk"><input type="checkbox" id="weekday-${d}" data-testid="weekday-${d}" value="${d}"${b.days.includes(d)?" checked":""}>${d}</label>`).join("")}</fieldset>
  <label class="field">This block starts on<input type="date" id="start-date" data-testid="start-date" value="${b.start}"></label>
  <p class="err" data-testid="settings-error" role="alert"></p>
  <div class="row2"><button class="done" type="button" data-testid="save-settings" data-save>Save</button><button class="done alt" type="button" data-testid="back-to-plan" data-back-to-plan>Back</button></div>
 </div></section>`;
}
function renderDashboard(){
 const t=todayIso(),all=schedule(blocks),byDate=new Map();
 all.forEach((s)=>{if(!byDate.has(s.date))byDate.set(s.date,[]);byDate.get(s.date).push(s)});
 let streak=0;
 for(const d of [...byDate.keys()].filter((x)=>x<=t).sort().reverse()){
  const both=byDate.get(d).every((s)=>done.has(s.k));
  if(d===t&&!both)continue;
  if(!both)break;
  streak++;
 }
 month??=t.slice(0,7);
 const [y,m]=month.split("-").map(Number),lead=(new Date(y,m-1,1).getDay()+6)%7,count=new Date(y,m,0).getDate();
 let cells=WEEKDAYS.map((d)=>`<div class="wd">${d}</div>`).join("")+"<div></div>".repeat(lead);
 for(let d=1;d<=count;d++){
  const date=`${y}-${pad(m)}-${pad(d)}`,two=byDate.get(date),made=Object.keys(madeUp).filter((k)=>madeUp[k]===date).sort();
  cells+=`<div class="cday${date===t?" today":""}" data-testid="day-${date}"${two?` data-halves="${two.map(stateOf).join(" ")}"`:""}${made.length?` data-made-up="${made.join(" ")}"`:""}><span>${d}</span>${two?`<span class="dots">${two.map((s)=>`<i class="${stateOf(s)}"></i>`).join("")}</span>`:""}</div>`;
 }
 const weeks=blocks.flatMap((b,bi)=>{
  const end=bi+1<blocks.length?addDays(blocks[bi+1].start,-1):addDays(b.start,27);
  return [0,1,2,3].map((wi)=>addDays(b.start,7*wi)).filter((ws)=>ws<=t&&ws<=end).map((ws)=>{
   const sl=all.filter((s)=>s.block===bi&&s.date>=ws&&s.date<=addDays(ws,6));
   const timed=sl.map((s)=>times[s.k]).filter((n)=>n!==undefined);
   return {ws,n:sl.filter(counts).length,of:sl.length,min:timed.length?Math.round(timed.reduce((a,n)=>a+n,0)/timed.length/60):null};
  });
 });
 view.innerHTML=`<section class="band"><div class="wrap view" data-testid="dashboard"><h2>Dashboard</h2>
  <p class="streak" data-testid="streak">${streak} workout day${streak===1?"":"s"} in a row</p>
  <div class="cal"><div class="calhead"><button type="button" data-testid="month-prev" data-month="-1" aria-label="Previous month">‹</button><b data-testid="calendar-month">${MONTHS[m-1]} ${y}</b><button type="button" data-testid="month-next" data-month="1" aria-label="Next month">›</button></div><div class="cgrid">${cells}</div></div>
  <div class="weeks">${weeks.map((w)=>`<div class="wrow" data-testid="week-${w.ws}"><span>Week of ${withYear(w.ws)}</span><b><span>${w.n} of ${w.of} halves done</span>${w.min===null?"":` <span>· ${w.min} min a half</span>`}</b><i><s style="width:${w.of?w.n/w.of*100:0}%"></s></i></div>`).join("")}</div>
  <button class="done alt" type="button" data-testid="back-to-plan" data-back-to-plan style="max-width:220px">Back</button>
 </div></section>`;
}
const route=()=>location.hash.slice(1);
async function renderVideos(){
 const config=await googleConfig();
 if(route()!=="videos")return;
 const t=todayIso(),b=block(),inBlock=t>=b.start&&t<=addDays(b.start,27),thisWeek=inBlock?String(Math.floor(daysBetween(b.start,t)/7)+1):null;
 const weekSection=(n)=>{
  const files=weekFiles[n]??[];
  return `<section data-testid="week-section-${n}" id="week-section-${n}"><h3 class="vh">${n===thisWeek?"This week · ":""}Week ${n}</h3>`
   +(files.length?files.map((f,i)=>`<div class="vrow" data-testid="week-video"><span>${esc(f.title)}</span><button type="button" data-week="${n}" data-index="${i}">Play</button></div>`).join("")
    :"<p>No videos for this week yet.</p>")+`</section>`;
 };
 const weeks=!config?"":weekFiles===null
  ?`<button class="done" type="button" data-testid="load-shelf" data-load-shelf style="max-width:320px">Show this week’s videos</button><p class="ovmsg" data-testid="shelf-message"></p>`
  :[thisWeek,...["1","2","3","4"].filter((n)=>n!==thisWeek&&weekFiles[n]?.length)].filter(Boolean).map(weekSection).join("");
 const list=Object.values(W).map((w)=>w.halves.map((h)=>`<h3 class="vh">${w.name} · ${h.t.replace(/^[^:]*: /,"")}</h3>`
  +h.ex.map((x)=>`<div class="vrow" data-testid="video-row" data-missing="${missing(x.v)}"><span>${x.n}</span>${missing(x.v)?`<span class="miss">Not on the shelf</span>`:""}<button type="button" data-testid="play-${x.v}" data-play="${x.v}"${missing(x.v)?" disabled":""}>Play</button></div>`).join("")).join("")).join("");
 view.innerHTML=`<section class="band"><div class="wrap view" data-testid="videos"><h2>Videos</h2>
  ${weeks}
  ${config?list:"<p>Videos aren’t set up on this site yet.</p>"}
  <button class="done alt" type="button" data-testid="back-to-plan" data-back-to-plan style="max-width:220px;margin-top:20px">Back</button>
 </div></section>`;
 if(focusWeek){document.getElementById(`week-section-${focusWeek}`)?.scrollIntoView();focusWeek=null}
}
function show(){
 const r=route();
 plan.hidden=["settings","dashboard","videos"].includes(r);
 if(r==="settings")renderSettings();
 else if(r==="dashboard")renderDashboard();
 else if(r==="videos")renderVideos();
 else view.innerHTML="";
}
plan.addEventListener("click",(e)=>{const v=e.target.closest("[data-view]")?.dataset.view;if(v){month=null;location.hash=v}});
view.addEventListener("click",(e)=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.play){playVideo(b.dataset.play);return}
 if(b.dataset.week){const f=weekFiles[b.dataset.week][Number(b.dataset.index)];play(f.title,()=>f);return}
 if(b.dataset.loadShelf!==undefined){
  openShelf().catch((err)=>{const m=view.querySelector("[data-testid=shelf-message]");if(m)m.textContent=err.message});
  return;
 }
 if(b.dataset.backToPlan!==undefined)location.hash="";
 else if(b.dataset.month){const [y,m]=month.split("-").map(Number);month=iso(new Date(y,m-1+Number(b.dataset.month),1)).slice(0,7);renderDashboard()}
 else if(b.dataset.save!==undefined){
  const days=WEEKDAYS.filter((d)=>view.querySelector(`#weekday-${d}`).checked);
  if(!days.length){view.querySelector("[data-testid=settings-error]").textContent="Pick at least one workout day.";return}
  const start=view.querySelector("#start-date").value;
  pos={};
  change({op:"settings",start:DATE.test(start)?start:block().start,days});
  location.hash="";
 }
});
addEventListener("hashchange",show);

function renderAll(){
 renderNext();renderGrid();renderSync();
 document.getElementById("days-line").textContent=`${block().days.join(" · ")} · two halves a day`;
 if(route()==="dashboard")renderDashboard();
}
document.getElementById("workouts").innerHTML=["A","B"].map((k)=>{
 const w=W[k];
 return `<div class="wo"><h3><span class="tag" style="margin-right:8px">${k}</span>${w.name}</h3>`+
 w.halves.map((s)=>`<div class="half"><h4>${s.t}</h4>`+s.ex.map(exHTML).join("")+`</div>`).join("")+`</div>`;
}).join("");
renderAll();
show();
flush();
fetch("version.json",{cache:"no-cache"}).then((r)=>r.ok?r.json():null).then((v)=>{
 if(typeof v?.version==="string")document.querySelector("[data-testid=app-version]").textContent=v.version;
}).catch(()=>{});
// Ready before the first Play, so Google's sign-in opens within the tap.
googleConfig().then((c)=>c&&loadGsi()).catch(()=>{});
}
