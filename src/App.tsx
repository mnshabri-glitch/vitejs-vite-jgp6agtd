// @ts-nocheck
import { useState, useEffect, useMemo } from "react";

// ─── Workout Plan ────────────────────────────────────────────────
const WORKOUT_PLAN = {
  1:{label:"Day 1",title:"Push + Shoulders + Abs",groups:[
    {name:"CHEST",color:"#3B82F6",exercises:["Inclined Dumbbell Press","Dumbbell Bench Press","Dumbbell Flies"]},
    {name:"TRICEPS",color:"#8B5CF6",exercises:["Tricep Kickbacks","Dumbbell Overhead Triceps Extension"]},
    {name:"SHOULDERS + ABS",color:"#06B6D4",exercises:["Arnold Press","Lateral Raises","Crunches","Mountain Climbers"]},
  ]},
  2:{label:"Day 2",title:"Back + Biceps + Forearms",groups:[
    {name:"BACK",color:"#3B82F6",exercises:["Lat Pulldowns","Seated Cable Rowing","Barbell Rowing","Deadlift"]},
    {name:"BICEPS",color:"#8B5CF6",exercises:["Ezee Bar Curls","Inclined Dumbbell Curls","Preacher Curls"]},
    {name:"FOREARMS",color:"#06B6D4",exercises:["Wrist Rotations","Barbell Rotations"]},
  ]},
  3:{label:"Day 3",title:"Legs",groups:[
    {name:"QUADS",color:"#3B82F6",exercises:["Back Squats","Leg Press","Leg Extension","Calf Raises"]},
    {name:"HAMSTRINGS",color:"#8B5CF6",exercises:["Walking Lunges","Hamstring Curls","Hip Thrusts"]},
  ]},
  4:{label:"Day 4",title:"Push + Shoulders + Abs",groups:[
    {name:"CHEST",color:"#3B82F6",exercises:["Inclined Barbell Press","Barbell Bench Press","Cable Flies / Machine Flies"]},
    {name:"TRICEPS",color:"#8B5CF6",exercises:["Rope Pushdowns (Drop Set)","Rope Overhead Triceps Extension"]},
    {name:"SHOULDERS + ABS",color:"#06B6D4",exercises:["Rear Delt Flies","Shrugs","Russian Twist","Leg Raises"]},
  ]},
  5:{label:"Day 5",title:"Back + Biceps + Forearms",groups:[
    {name:"BACK",color:"#3B82F6",exercises:["Lat Pull Downs","Seated Cable Rowing","Single Arm Dumbbell Rowing","Hyper-Extensions"]},
    {name:"BICEPS",color:"#8B5CF6",exercises:["Dumbbell Curls","Ezee Bar Wide Grip Curls","Hammer Curls"]},
    {name:"FOREARMS",color:"#06B6D4",exercises:["Wrist Rotations","Reverse Curls"]},
  ]},
};
const ALL_PLAN_EXERCISES = Object.values(WORKOUT_PLAN).flatMap(d=>d.groups.flatMap(g=>g.exercises));
const DAY_COLORS={"1":"#3B82F6","2":"#8B5CF6","3":"#10B981","4":"#F59E0B","5":"#EF4444","rest":"#374151","custom":"#EC4899"};
const DAY_ICONS={"1":"💪","2":"🏋️","3":"🦵","4":"💪","5":"🏋️","rest":"🌊","custom":"✏️"};

// ─── Storage (localStorage, unlimited) ──────────────────────────
const IDX_KEY="shabri-index-v1";
const eKey=dk=>`shabri-entry-${dk}`;
const loadIdx=()=>{try{return JSON.parse(localStorage.getItem(IDX_KEY)||"[]");}catch{return[];}};
const saveIdx=arr=>localStorage.setItem(IDX_KEY,JSON.stringify(arr));
const loadEntry=dk=>{try{return JSON.parse(localStorage.getItem(eKey(dk))||"null");}catch{return null;}};
function saveEntry(dk,entry){
  const idx=loadIdx(); if(!idx.includes(dk)){idx.push(dk);saveIdx(idx);}
  localStorage.setItem(eKey(dk),JSON.stringify(entry));
}
function delEntry(dk){ saveIdx(loadIdx().filter(k=>k!==dk)); localStorage.removeItem(eKey(dk)); }
function loadAll(){ return loadIdx().map(k=>({dateKey:k,...loadEntry(k)})).filter(Boolean).sort((a,b)=>b.dateKey.localeCompare(a.dateKey)); }

// ─── Share helpers ───────────────────────────────────────────────
function encodeShare(entries){
  const data=entries.slice(0,60).map(e=>({
    d:e.dateKey, t:String(e.workoutDay), wn:e.workoutNotes||"",
    ex:Object.entries(e.log||{}).map(([n,sets])=>({n,s:sets.map(s=>({w:s.weight||"",r:s.reps||"",n:s.notes||""}))}))
  }));
  try{ return btoa(encodeURIComponent(JSON.stringify(data))); }catch{ return null; }
}
function decodeShare(enc){try{return JSON.parse(decodeURIComponent(atob(enc)));}catch{return null;}}
function getShareParam(){ const h=window.location.hash; return h.startsWith("#share=")?h.slice(7):null; }

// ─── Misc helpers ────────────────────────────────────────────────
const dKey=d=>d.toISOString().split("T")[0];
const todayStr=()=>dKey(new Date());
const fmtDate=dk=>{const d=new Date(dk+"T00:00:00");return d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"});};
const blankSet=()=>({weight:"",reps:"",notes:""});
function makeBlankLog(day){ if(day==="rest"||day==="custom") return {}; const log={}; WORKOUT_PLAN[day].groups.forEach(g=>g.exercises.forEach(ex=>{log[ex]=[blankSet(),blankSet(),blankSet()];})); return log; }
function getLast30(){ const days=[],t=new Date(); for(let i=29;i>=0;i--){const d=new Date(t);d.setDate(t.getDate()-i);days.push(dKey(d));} return days; }
function getStreak(){ let s=0; const t=new Date(); for(let i=0;i<=999;i++){const d=new Date(t);d.setDate(t.getDate()-i);if(loadEntry(dKey(d)))s++;else break;} return s; }

// ─── Logo ────────────────────────────────────────────────────────
function Logo({size=44}){
  return(<svg width={size} height={size} viewBox="0 0 44 44" fill="none"><defs>
    <linearGradient id="lg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor="#3B82F6"/><stop offset="100%" stopColor="#8B5CF6"/>
    </linearGradient></defs>
    <rect width="44" height="44" rx="12" fill="url(#lg)"/>
    <rect x="11" y="20.5" width="22" height="3" rx="1.5" fill="white" opacity="0.9"/>
    <rect x="8" y="16" width="5" height="12" rx="2.5" fill="white"/>
    <rect x="31" y="16" width="5" height="12" rx="2.5" fill="white"/>
    <rect x="13" y="18.5" width="3" height="7" rx="1" fill="white" opacity="0.7"/>
    <rect x="28" y="18.5" width="3" height="7" rx="1" fill="white" opacity="0.7"/>
  </svg>);
}

// ─── Progress Chart (SVG) ────────────────────────────────────────
function ProgressChart({points,color="#3B82F6"}){
  if(!points||points.length<1) return <div style={{height:140,display:"flex",alignItems:"center",justifyContent:"center",color:"#374151",fontSize:13}}>No data yet</div>;
  if(points.length===1) return <div style={{textAlign:"center",padding:24}}><p style={{color:"#F1F5F9",fontSize:24,fontWeight:900,margin:0}}>{points[0].v} kg</p><p style={{color:"#64748B",fontSize:12,margin:"4px 0 0"}}>Single entry — log more to see trend</p></div>;
  const W=320,H=140,pl=44,pr=16,pt=12,pb=30;
  const vals=points.map(p=>parseFloat(p.v)||0);
  const minV=Math.max(0,Math.min(...vals)*0.92), maxV=Math.max(...vals)*1.08;
  const xS=(i)=>pl+(i/(points.length-1))*(W-pl-pr);
  const yS=(v)=>pt+(H-pt-pb)-(((v-minV)/(maxV-minV||1))*(H-pt-pb));
  const linePts=points.map((p,i)=>`${xS(i)},${yS(parseFloat(p.v)||0)}`).join(" ");
  const areaPath=`M${xS(0)},${yS(parseFloat(points[0].v)||0)} ${points.slice(1).map((p,i)=>`L${xS(i+1)},${yS(parseFloat(p.v)||0)}`).join(" ")} L${xS(points.length-1)},${H-pb} L${xS(0)},${H-pb} Z`;
  const yTicks=[minV,(minV+maxV)/2,maxV].map(v=>Math.round(v));
  return(
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{overflow:"visible"}}>
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0.02"/>
        </linearGradient>
      </defs>
      {/* Grid */}
      {[pt,(H-pb+pt)/2,H-pb].map((y,i)=>(
        <line key={i} x1={pl} y1={y} x2={W-pr} y2={y} stroke="#1E293B" strokeWidth="1"/>
      ))}
      {/* Y labels */}
      {yTicks.map((v,i)=>{
        const y=i===0?H-pb:i===1?(H-pb+pt)/2:pt;
        return <text key={i} x={pl-6} y={y+4} fontSize="9" fill="#475569" textAnchor="end">{v}</text>;
      })}
      {/* X labels (first, middle, last) */}
      {[0,Math.floor((points.length-1)/2),points.length-1].map(i=>(
        <text key={i} x={xS(i)} y={H} fontSize="9" fill="#475569" textAnchor="middle">
          {new Date(points[i].d+"T00:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"})}
        </text>
      ))}
      {/* Area */}
      <path d={areaPath} fill="url(#areaGrad)"/>
      {/* Line */}
      <polyline points={linePts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
      {/* Dots */}
      {points.map((p,i)=>(
        <circle key={i} cx={xS(i)} cy={yS(parseFloat(p.v)||0)} r="3.5" fill={color} stroke="#07090F" strokeWidth="1.5"/>
      ))}
    </svg>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────
export default function App(){
  const shareParam=getShareParam();
  if(shareParam){ const data=decodeShare(shareParam); if(data) return <CoachView data={data}/>; }
  return <OwnerApp/>;
}

// ─── COACH VIEW (read-only, share URL) ──────────────────────────
function CoachView({data}){
  const [sel,setSel]=useState(null);
  const allEx=useMemo(()=>{
    const s=new Set();
    data.forEach(e=>e.ex?.forEach(x=>s.add(x.n)));
    return [...s];
  },[data]);
  const [selEx,setSelEx]=useState(allEx[0]||"");

  const chartPts=useMemo(()=>{
    const pts=[];
    data.filter(e=>e.ex?.some(x=>x.n===selEx)).forEach(e=>{
      const ex=e.ex.find(x=>x.n===selEx);
      const maxW=Math.max(...ex.s.map(s=>parseFloat(s.w)||0));
      if(maxW>0) pts.push({d:e.d,v:String(maxW)});
    });
    return pts.sort((a,b)=>a.d.localeCompare(b.d));
  },[data,selEx]);

  return(
    <div style={{minHeight:"100vh",background:"#07090F",color:"#E2E8F0",fontFamily:"system-ui,sans-serif",paddingBottom:32}}>
      <div style={{background:"linear-gradient(180deg,#0B1628 0%,#07090F 100%)",padding:"20px 16px 16px",borderBottom:"1px solid #1E293B"}}>
        <div style={{maxWidth:640,margin:"0 auto"}}>
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
            <Logo size={40}/>
            <div>
              <h1 style={{margin:0,fontSize:24,fontWeight:900,background:"linear-gradient(135deg,#fff 30%,#93C5FD 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Shabri</h1>
              <p style={{margin:0,fontSize:11,color:"#3B82F6",fontWeight:600,letterSpacing:"0.1em"}}>COACH VIEW · READ ONLY</p>
            </div>
          </div>
          <div style={{background:"#0F1724",border:"1px solid #1E3A5F",borderRadius:10,padding:"10px 14px",display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:16}}>👁️</span>
            <p style={{margin:0,fontSize:12,color:"#93C5FD"}}>This is a shared workout log. You can view but not edit.</p>
          </div>
        </div>
      </div>

      <div style={{maxWidth:640,margin:"0 auto",padding:"20px 16px"}}>
        {/* Stats */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:24}}>
          {[
            {label:"Sessions",value:data.filter(e=>e.t!=="rest").length,color:"#3B82F6"},
            {label:"Rest Days",value:data.filter(e=>e.t==="rest").length,color:"#10B981"},
            {label:"Exercises",value:allEx.length,color:"#8B5CF6"},
          ].map(s=>(
            <div key={s.label} style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:14,padding:"14px 12px",textAlign:"center"}}>
              <p style={{margin:0,fontSize:22,fontWeight:900,color:s.color}}>{s.value}</p>
              <p style={{margin:"2px 0 0",fontSize:11,color:"#64748B"}}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Progress chart */}
        {allEx.length>0&&(
          <div style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:16,padding:"16px",marginBottom:20}}>
            <p style={{margin:"0 0 10px",fontSize:12,color:"#64748B",fontWeight:600}}>PROGRESS CHART</p>
            <select value={selEx} onChange={e=>setSelEx(e.target.value)}
              style={{width:"100%",background:"#1E293B",border:"1px solid #334155",borderRadius:8,padding:"8px 10px",color:"#F1F5F9",fontSize:13,marginBottom:12,outline:"none"}}>
              {allEx.map(ex=><option key={ex} value={ex}>{ex}</option>)}
            </select>
            <ProgressChart points={chartPts} color="#3B82F6"/>
          </div>
        )}

        {/* Workout list */}
        <p style={{fontSize:12,color:"#64748B",marginBottom:10}}>{data.length} workouts shared</p>
        {data.map((entry,idx)=>{
          const isOpen=sel===idx;
          const color=DAY_COLORS[entry.t]||"#374151";
          return(
            <div key={idx} style={{background:"#0F1724",border:`1px solid ${color}30`,borderRadius:14,marginBottom:8,overflow:"hidden"}}>
              <button onClick={()=>setSel(isOpen?null:idx)} style={{width:"100%",background:"transparent",border:"none",padding:"14px 16px",cursor:"pointer",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:20}}>{DAY_ICONS[entry.t]||"💪"}</span>
                  <div>
                    <p style={{margin:0,fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{entry.t==="rest"?"Active Rest Day":entry.t==="custom"?(entry.wn||"Custom Workout"):(WORKOUT_PLAN[parseInt(entry.t)]?.title||`Day ${entry.t}`)}</p>
                    <p style={{margin:"2px 0 0",fontSize:11,color:"#64748B"}}>{fmtDate(entry.d)}</p>
                  </div>
                </div>
                <span style={{color:"#475569",fontSize:18}}>{isOpen?"▲":"▼"}</span>
              </button>
              {isOpen&&(
                <div style={{padding:"0 16px 16px"}}>
                  {entry.wn&&<p style={{margin:"0 0 10px",fontSize:12,color:"#94A3B8",fontStyle:"italic"}}>📝 {entry.wn}</p>}
                  {(entry.ex||[]).map((ex,i)=>(
                    <div key={i} style={{marginBottom:12}}>
                      <p style={{margin:"0 0 6px",fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{ex.n}</p>
                      {ex.s.filter(s=>s.w||s.r).map((s,j)=>(
                        <div key={j} style={{display:"grid",gridTemplateColumns:"24px 1fr 1fr auto",gap:6,marginBottom:4,alignItems:"center"}}>
                          <span style={{fontSize:10,color:"#475569",fontWeight:700,textAlign:"center"}}>{j+1}</span>
                          <div style={{background:"#1E293B",borderRadius:6,padding:"4px 8px",textAlign:"center",fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{s.w||"—"}<span style={{fontSize:10,color:"#64748B"}}> kg</span></div>
                          <div style={{background:"#1E293B",borderRadius:6,padding:"4px 8px",textAlign:"center",fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{s.r||"—"}<span style={{fontSize:10,color:"#64748B"}}> reps</span></div>
                          {s.n&&<span style={{fontSize:10,color:"#94A3B8"}}>📝</span>}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── OWNER APP ───────────────────────────────────────────────────
function OwnerApp(){
  const [tab,setTab]=useState("log");
  const [tick,setTick]=useState(0);
  const refresh=()=>setTick(n=>n+1);
  const [toast,setToast]=useState("");
  const showToast=msg=>{setToast(msg);setTimeout(()=>setToast(""),2400);};

  // Log state
  const [logDate,setLogDate]=useState(todayStr());
  const [dayNum,setDayNum]=useState(null);
  const [exercises,setExercises]=useState([]); // [{name, sets:[{weight,reps,notes}]}]
  const [workoutNotes,setWorkoutNotes]=useState("");
  const [addExInput,setAddExInput]=useState("");
  const [showExPicker,setShowExPicker]=useState(false);

  // History state
  const [histDate,setHistDate]=useState(null);
  const [confirmDel,setConfirmDel]=useState(false);

  // Progress state
  const [selEx,setSelEx]=useState("");
  const [progressView,setProgressView]=useState("chart");

  // Share state
  const [shareUrl,setShareUrl]=useState("");
  const [copied,setCopied]=useState(false);

  // Library state
  const [searchQ,setSearchQ]=useState("");
  const [filterDay,setFilterDay]=useState("all");
  const [libEntry,setLibEntry]=useState(null);

  const allEntries=useMemo(()=>loadAll(),[tick,tab]);
  const allExercises=useMemo(()=>{
    const s=new Set([...ALL_PLAN_EXERCISES]);
    allEntries.forEach(e=>Object.keys(e.log||{}).forEach(k=>s.add(k)));
    return [...s].sort();
  },[allEntries]);

  const totalWorkouts=allEntries.filter(e=>e.workoutDay!=="rest").length;

  function selectDay(d){
    setDayNum(d);
    const existing=loadEntry(logDate);
    if(existing&&existing.workoutDay===d){
      setWorkoutNotes(existing.workoutNotes||"");
      const exArr=Object.entries(existing.log||{}).map(([name,sets])=>({name,sets}));
      setExercises(exArr);
    } else {
      const bl=makeBlankLog(d);
      setWorkoutNotes("");
      setExercises(Object.entries(bl).map(([name,sets])=>({name,sets})));
    }
  }

  function changeDate(newDate){
    setLogDate(newDate);
    setDayNum(null); setExercises([]); setWorkoutNotes("");
    const existing=loadEntry(newDate);
    if(existing){
      setDayNum(existing.workoutDay);
      setWorkoutNotes(existing.workoutNotes||"");
      setExercises(Object.entries(existing.log||{}).map(([name,sets])=>({name,sets})));
    }
  }

  function addExercise(name){
    if(!name.trim()) return;
    setExercises(prev=>[...prev,{name:name.trim(),sets:[blankSet(),blankSet(),blankSet()]}]);
    setAddExInput(""); setShowExPicker(false);
  }
  function removeExercise(i){ setExercises(prev=>prev.filter((_,idx)=>idx!==i)); }
  function updateSet(ei,si,field,val){
    setExercises(prev=>{
      const ex=[...prev]; const sets=[...ex[ei].sets];
      sets[si]={...sets[si],[field]:val}; ex[ei]={...ex[ei],sets}; return ex;
    });
  }
  function addSet(ei){ setExercises(prev=>{const ex=[...prev];ex[ei]={...ex[ei],sets:[...ex[ei].sets,blankSet()]};return ex;}); }
  function removeSet(ei,si){ setExercises(prev=>{const ex=[...prev];const sets=ex[ei].sets.filter((_,i)=>i!==si);ex[ei]={...ex[ei],sets};return ex;}); }

  function saveLog(){
    if(!dayNum) return;
    const log={};
    exercises.forEach(ex=>{log[ex.name]=ex.sets;});
    saveEntry(logDate,{workoutDay:dayNum,workoutNotes,log,savedAt:new Date().toISOString()});
    refresh(); showToast("Workout saved ✓");
  }

  function deleteLog(dk){
    delEntry(dk); setHistDate(null); setLibEntry(null); setConfirmDel(false); refresh(); showToast("Deleted");
  }

  // Progress chart data
  const chartData=useMemo(()=>{
    if(!selEx) return [];
    return allEntries.filter(e=>e.log&&e.log[selEx]).map(e=>{
      const maxW=Math.max(...(e.log[selEx]||[]).map(s=>parseFloat(s.weight)||0));
      return{d:e.dateKey,v:String(maxW)};
    }).filter(p=>parseFloat(p.v)>0).sort((a,b)=>a.d.localeCompare(b.d));
  },[allEntries,selEx]);

  const pr=chartData.length>0?Math.max(...chartData.map(p=>parseFloat(p.v)||0)):0;

  // Share
  function generateShare(){
    const entries=loadAll();
    const enc=encodeShare(entries);
    if(!enc){showToast("Nothing to share yet");return;}
    const url=`${window.location.origin}${window.location.pathname}#share=${enc}`;
    setShareUrl(url);
  }
  function copyShare(){
    navigator.clipboard.writeText(shareUrl).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000);}).catch(()=>showToast("Copy failed"));
  }

  // Library search
  const filteredLib=useMemo(()=>{
    const q=searchQ.toLowerCase().trim();
    return allEntries.filter(e=>{
      if(filterDay!=="all"&&String(e.workoutDay)!==filterDay) return false;
      if(!q) return true;
      if(fmtDate(e.dateKey).toLowerCase().includes(q)) return true;
      if(e.workoutDay!=="rest"&&e.workoutDay!=="custom"){
        const p=WORKOUT_PLAN[e.workoutDay];
        if(p?.title.toLowerCase().includes(q)) return true;
      }
      if(e.workoutNotes?.toLowerCase().includes(q)) return true;
      return Object.keys(e.log||{}).some(k=>k.toLowerCase().includes(q));
    });
  },[allEntries,searchQ,filterDay]);

  const histEntry=histDate?loadEntry(histDate):null;

  return(
    <div style={{minHeight:"100vh",background:"#07090F",color:"#E2E8F0",fontFamily:"system-ui,-apple-system,sans-serif",paddingBottom:72}}>

      {/* HEADER */}
      <div style={{background:"linear-gradient(180deg,#0B1628 0%,#07090F 100%)",padding:"18px 16px 14px",borderBottom:"1px solid #1E293B"}}>
        <div style={{maxWidth:640,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <Logo size={42}/>
            <div>
              <h1 style={{margin:0,fontSize:24,fontWeight:900,background:"linear-gradient(135deg,#fff 30%,#93C5FD 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Shabri</h1>
              <p style={{margin:0,fontSize:10,color:"#3B82F6",fontWeight:600,letterSpacing:"0.1em",textTransform:"uppercase"}}>Training Protocol</p>
            </div>
          </div>
          <div style={{textAlign:"right"}}>
            <p style={{margin:0,fontSize:11,color:"#64748B"}}>All-time</p>
            <p style={{margin:0,fontSize:18,fontWeight:800,color:"#3B82F6"}}>{totalWorkouts} <span style={{fontSize:12,color:"#64748B",fontWeight:400}}>sessions</span></p>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div style={{background:"#07090F",borderBottom:"1px solid #1E293B",position:"sticky",top:0,zIndex:10}}>
        <div style={{maxWidth:640,margin:"0 auto",display:"flex"}}>
          {[{id:"log",l:"Log"},{id:"history",l:"History"},{id:"progress",l:"Progress"},{id:"library",l:"Library"},{id:"share",l:"Share"}].map(t=>(
            <button key={t.id} onClick={()=>{setTab(t.id);setHistDate(null);setLibEntry(null);}}
              style={{flex:1,padding:"11px 0",background:"transparent",border:"none",color:tab===t.id?"#fff":"#475569",fontWeight:tab===t.id?700:400,fontSize:12,cursor:"pointer",borderBottom:tab===t.id?"2px solid #3B82F6":"2px solid transparent"}}>
              {t.l}
            </button>
          ))}
        </div>
      </div>

      <div style={{maxWidth:640,margin:"0 auto",padding:"18px 16px"}}>

        {/* ══ LOG TAB ══ */}
        {tab==="log"&&(
          <>
            {/* Date picker */}
            <div style={{display:"flex",gap:10,marginBottom:16,alignItems:"center"}}>
              <div style={{flex:1}}>
                <p style={{margin:"0 0 5px",fontSize:11,color:"#64748B",fontWeight:600}}>DATE</p>
                <input type="date" value={logDate} max={todayStr()} onChange={e=>changeDate(e.target.value)}
                  style={{width:"100%",boxSizing:"border-box",background:"#0F1724",border:"1px solid #334155",borderRadius:10,padding:"9px 12px",color:"#F1F5F9",fontSize:14,outline:"none"}}/>
              </div>
              {loadEntry(logDate)&&<div style={{marginTop:20,padding:"6px 12px",background:"#14532D30",border:"1px solid #15803D40",borderRadius:8}}><p style={{margin:0,fontSize:11,color:"#4ADE80"}}>✓ Saved</p></div>}
            </div>

            {/* Workout type */}
            {!dayNum?(
              <>
                <p style={{fontSize:13,color:"#94A3B8",marginBottom:10}}>Select workout type</p>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:16}}>
                  {[1,2,3,4,5].map(d=>(
                    <button key={d} onClick={()=>selectDay(d)}
                      style={{background:"#0F1724",border:`1px solid ${DAY_COLORS[String(d)]}40`,borderRadius:12,padding:"12px",cursor:"pointer",textAlign:"left"}}>
                      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                        <span style={{fontSize:16}}>{DAY_ICONS[String(d)]}</span>
                        <span style={{fontSize:11,fontWeight:800,color:DAY_COLORS[String(d)]}}>DAY {d}</span>
                      </div>
                      <p style={{margin:0,fontSize:11,color:"#94A3B8"}}>{WORKOUT_PLAN[d].title}</p>
                    </button>
                  ))}
                  <button onClick={()=>selectDay("rest")} style={{background:"#0F1724",border:"1px solid #37415140",borderRadius:12,padding:"12px",cursor:"pointer",textAlign:"left"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:16}}>🌊</span><span style={{fontSize:11,fontWeight:800,color:"#64748B"}}>REST</span></div>
                    <p style={{margin:0,fontSize:11,color:"#94A3B8"}}>Active Rest Day</p>
                  </button>
                  <button onClick={()=>selectDay("custom")} style={{background:"#0F1724",border:"1px solid #EC489940",borderRadius:12,padding:"12px",cursor:"pointer",textAlign:"left"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:16}}>✏️</span><span style={{fontSize:11,fontWeight:800,color:"#EC4899"}}>CUSTOM</span></div>
                    <p style={{margin:0,fontSize:11,color:"#94A3B8"}}>Free-form workout</p>
                  </button>
                </div>
              </>
            ):(
              <>
                {/* Day header */}
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:22}}>{DAY_ICONS[String(dayNum)]}</span>
                    <div>
                      <p style={{margin:0,fontSize:11,fontWeight:800,color:DAY_COLORS[String(dayNum)]||"#64748B",letterSpacing:"0.08em"}}>
                        {dayNum==="rest"?"REST DAY":dayNum==="custom"?"CUSTOM WORKOUT":`DAY ${dayNum}`}
                      </p>
                      <p style={{margin:0,fontSize:14,fontWeight:700,color:"#fff"}}>
                        {dayNum==="rest"?"Active Rest Day":dayNum==="custom"?"Your Workout":WORKOUT_PLAN[dayNum].title}
                      </p>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:7}}>
                    <button onClick={()=>{setDayNum(null);setExercises([]);setWorkoutNotes("");}}
                      style={{background:"#1E293B",border:"none",borderRadius:8,padding:"6px 11px",color:"#94A3B8",fontSize:12,cursor:"pointer"}}>Change</button>
                    <button onClick={saveLog}
                      style={{background:"linear-gradient(135deg,#1D4ED8,#8B5CF6)",border:"none",borderRadius:8,padding:"6px 14px",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>Save</button>
                  </div>
                </div>

                {dayNum==="rest"?<RestCard/>:(
                  <>
                    {/* Workout notes */}
                    <div style={{marginBottom:16}}>
                      <p style={{margin:"0 0 5px",fontSize:11,color:"#64748B",fontWeight:600}}>WORKOUT NOTES</p>
                      <textarea value={workoutNotes} onChange={e=>setWorkoutNotes(e.target.value)} placeholder="How did the session feel? Any PRs?" rows={2}
                        style={{width:"100%",boxSizing:"border-box",background:"#0F1724",border:"1px solid #1E293B",borderRadius:10,padding:"9px 12px",color:"#F1F5F9",fontSize:13,resize:"none",outline:"none",fontFamily:"inherit"}}/>
                    </div>

                    {/* Exercises */}
                    {exercises.map((ex,ei)=>(
                      <div key={ei} style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:14,padding:"14px",marginBottom:10}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                          <p style={{margin:0,fontSize:14,fontWeight:700,color:"#F1F5F9"}}>{ex.name}</p>
                          <button onClick={()=>removeExercise(ei)} style={{background:"transparent",border:"none",color:"#4B5563",fontSize:14,cursor:"pointer",padding:0}}>✕</button>
                        </div>
                        {/* Set headers */}
                        <div style={{display:"grid",gridTemplateColumns:"22px 1fr 1fr 1fr 22px",gap:5,marginBottom:5}}>
                          {["#","KG","REPS","NOTES",""].map((h,i)=><span key={i} style={{fontSize:9,color:"#475569",fontWeight:700,textAlign:"center"}}>{h}</span>)}
                        </div>
                        {ex.sets.map((set,si)=>(
                          <div key={si} style={{display:"grid",gridTemplateColumns:"22px 1fr 1fr 1fr 22px",gap:5,marginBottom:5,alignItems:"center"}}>
                            <div style={{width:20,height:20,borderRadius:5,background:"#1E293B",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color:"#3B82F6"}}>{si+1}</div>
                            <input type="number" inputMode="decimal" placeholder="0" value={set.weight} onChange={e=>updateSet(ei,si,"weight",e.target.value)}
                              style={{background:"#1E293B",border:"1px solid #334155",borderRadius:7,color:"#F1F5F9",fontSize:14,fontWeight:700,padding:"5px 4px",width:"100%",boxSizing:"border-box",textAlign:"center",outline:"none"}}/>
                            <input type="number" inputMode="numeric" placeholder="0" value={set.reps} onChange={e=>updateSet(ei,si,"reps",e.target.value)}
                              style={{background:"#1E293B",border:"1px solid #334155",borderRadius:7,color:"#F1F5F9",fontSize:14,fontWeight:700,padding:"5px 4px",width:"100%",boxSizing:"border-box",textAlign:"center",outline:"none"}}/>
                            <input type="text" placeholder="note…" value={set.notes||""} onChange={e=>updateSet(ei,si,"notes",e.target.value)}
                              style={{background:"#1E293B",border:"1px solid #334155",borderRadius:7,color:"#94A3B8",fontSize:11,padding:"5px 6px",width:"100%",boxSizing:"border-box",outline:"none"}}/>
                            <button onClick={()=>removeSet(ei,si)} disabled={ex.sets.length<=1}
                              style={{background:"transparent",border:"none",color:ex.sets.length<=1?"#1E293B":"#4B5563",fontSize:13,cursor:ex.sets.length<=1?"default":"pointer",padding:0}}>✕</button>
                          </div>
                        ))}
                        <button onClick={()=>addSet(ei)}
                          style={{background:"transparent",border:"1px dashed #3B82F640",color:"#3B82F6",borderRadius:7,padding:"5px",fontSize:11,fontWeight:700,cursor:"pointer",width:"100%",marginTop:4}}>+ Add Set</button>
                      </div>
                    ))}

                    {/* Add exercise */}
                    <div style={{marginTop:12}}>
                      <div style={{display:"flex",gap:8}}>
                        <input type="text" placeholder="Add exercise…" value={addExInput} onChange={e=>setAddExInput(e.target.value)}
                          onKeyDown={e=>e.key==="Enter"&&addExercise(addExInput)}
                          style={{flex:1,background:"#0F1724",border:"1px solid #334155",borderRadius:10,padding:"9px 12px",color:"#F1F5F9",fontSize:13,outline:"none"}}/>
                        <button onClick={()=>addExercise(addExInput)}
                          style={{background:"#1E293B",border:"none",borderRadius:10,padding:"9px 14px",color:"#fff",fontSize:13,cursor:"pointer"}}>Add</button>
                        <button onClick={()=>setShowExPicker(p=>!p)}
                          style={{background:"#1E293B",border:"none",borderRadius:10,padding:"9px 12px",color:"#94A3B8",fontSize:13,cursor:"pointer"}}>📋</button>
                      </div>
                      {showExPicker&&(
                        <div style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:12,padding:"10px",marginTop:8,maxHeight:200,overflowY:"auto"}}>
                          <p style={{margin:"0 0 8px",fontSize:11,color:"#64748B",fontWeight:600}}>QUICK ADD</p>
                          {allExercises.filter(e=>!exercises.find(ex=>ex.name===e)).map(ex=>(
                            <button key={ex} onClick={()=>addExercise(ex)}
                              style={{display:"block",width:"100%",background:"transparent",border:"none",padding:"7px 8px",color:"#94A3B8",fontSize:13,cursor:"pointer",textAlign:"left",borderRadius:6}}>
                              {ex}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* ══ HISTORY TAB ══ */}
        {tab==="history"&&!histDate&&(
          <>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:20}}>
              {[{l:"Sessions",v:totalWorkouts,c:"#3B82F6"},{l:"Rest Days",v:allEntries.filter(e=>e.workoutDay==="rest").length,c:"#10B981"},{l:"Streak",v:getStreak()+"🔥",c:"#F59E0B"}].map(s=>(
                <div key={s.l} style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:14,padding:"14px 12px",textAlign:"center"}}>
                  <p style={{margin:0,fontSize:20,fontWeight:900,color:s.c}}>{s.v}</p>
                  <p style={{margin:"2px 0 0",fontSize:11,color:"#64748B"}}>{s.l}</p>
                </div>
              ))}
            </div>
            <p style={{fontSize:12,color:"#64748B",marginBottom:10}}>Tap a logged day to view</p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:7}}>
              {getLast30().map(dk=>{
                const e=loadEntry(dk); const isT=dk===todayStr();
                const d=new Date(dk+"T00:00:00");
                const color=e?(DAY_COLORS[String(e.workoutDay)]||"#374151"):null;
                return(
                  <button key={dk} onClick={()=>e&&setHistDate(dk)}
                    style={{background:e?`${color}18`:"#0F1724",border:isT?"2px solid #3B82F6":`1px solid ${e?color+"50":"#1E293B"}`,borderRadius:11,padding:"9px 3px",cursor:e?"pointer":"default",textAlign:"center"}}>
                    <p style={{margin:0,fontSize:9,color:"#475569"}}>{d.toLocaleDateString("en-US",{month:"short"})}</p>
                    <p style={{margin:"1px 0",fontSize:14,fontWeight:800,color:e?color:"#1E293B"}}>{d.getDate()}</p>
                    <div style={{width:5,height:5,borderRadius:"50%",background:e?color:"transparent",margin:"0 auto"}}/>
                    {e&&<p style={{margin:"2px 0 0",fontSize:8,color,fontWeight:700}}>{e.workoutDay==="rest"?"REST":e.workoutDay==="custom"?"CUS":`D${e.workoutDay}`}</p>}
                  </button>
                );
              })}
            </div>
            <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:16}}>
              {["1","2","3","4","5","rest","custom"].map(d=>(
                <div key={d} style={{display:"flex",alignItems:"center",gap:4}}>
                  <div style={{width:7,height:7,borderRadius:"50%",background:DAY_COLORS[d]}}/>
                  <span style={{fontSize:10,color:"#64748B"}}>{d==="rest"?"Rest":d==="custom"?"Custom":`Day ${d}`}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {tab==="history"&&histDate&&histEntry&&(
          <EntryDetail entry={histEntry} dateKey={histDate} onBack={()=>{setHistDate(null);setConfirmDel(false);}} onDelete={()=>deleteLog(histDate)} confirmDel={confirmDel} setConfirmDel={setConfirmDel}/>
        )}

        {/* ══ PROGRESS TAB ══ */}
        {tab==="progress"&&(
          <>
            <div style={{marginBottom:16}}>
              <p style={{margin:"0 0 6px",fontSize:11,color:"#64748B",fontWeight:600}}>SELECT EXERCISE</p>
              <select value={selEx} onChange={e=>setSelEx(e.target.value)}
                style={{width:"100%",background:"#0F1724",border:"1px solid #334155",borderRadius:10,padding:"10px 12px",color:selEx?"#F1F5F9":"#64748B",fontSize:14,outline:"none"}}>
                <option value="">— Choose an exercise —</option>
                {allExercises.map(ex=><option key={ex} value={ex}>{ex}</option>)}
              </select>
            </div>

            {selEx&&(
              <>
                {/* PR badge */}
                {pr>0&&(
                  <div style={{background:"linear-gradient(135deg,#1D4ED820,#8B5CF620)",border:"1px solid #8B5CF640",borderRadius:14,padding:"14px 18px",marginBottom:16,display:"flex",alignItems:"center",gap:14}}>
                    <span style={{fontSize:32}}>🏆</span>
                    <div>
                      <p style={{margin:0,fontSize:11,color:"#A78BFA",fontWeight:700,letterSpacing:"0.08em"}}>PERSONAL RECORD</p>
                      <p style={{margin:"2px 0 0",fontSize:26,fontWeight:900,color:"#fff"}}>{pr} kg</p>
                      <p style={{margin:"2px 0 0",fontSize:11,color:"#64748B"}}>{selEx} · {chartData.length} sessions logged</p>
                    </div>
                  </div>
                )}

                {/* Chart */}
                <div style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:16,padding:"16px",marginBottom:16}}>
                  <p style={{margin:"0 0 12px",fontSize:11,color:"#64748B",fontWeight:600}}>WEIGHT OVER TIME (kg)</p>
                  <ProgressChart points={chartData} color="#3B82F6"/>
                </div>

                {/* Recent entries */}
                <p style={{fontSize:11,color:"#64748B",fontWeight:600,marginBottom:8}}>RECENT ENTRIES</p>
                {[...chartData].reverse().slice(0,10).map((p,i)=>{
                  const entry=loadEntry(p.d);
                  const sets=(entry?.log||{})[selEx]||[];
                  return(
                    <div key={i} style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:12,padding:"12px 14px",marginBottom:8}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                        <p style={{margin:0,fontSize:13,color:"#94A3B8"}}>{fmtDate(p.d)}</p>
                        <p style={{margin:0,fontSize:15,fontWeight:800,color:"#3B82F6"}}>{p.v} kg</p>
                      </div>
                      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                        {sets.filter(s=>s.weight||s.reps).map((s,j)=>(
                          <span key={j} style={{fontSize:11,background:"#1E293B",color:"#94A3B8",padding:"2px 8px",borderRadius:100}}>
                            {s.weight||"—"}kg × {s.reps||"—"}
                            {s.notes&&<span style={{color:"#64748B"}}> · {s.notes}</span>}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {chartData.length===0&&<div style={{textAlign:"center",padding:"30px",color:"#374151"}}><p style={{fontSize:14}}>No data yet for {selEx}</p></div>}
              </>
            )}
            {!selEx&&<div style={{textAlign:"center",padding:"50px 20px",color:"#374151"}}><div style={{fontSize:40,marginBottom:10}}>📈</div><p style={{fontSize:14}}>Select an exercise to see your progress</p></div>}
          </>
        )}

        {/* ══ LIBRARY TAB ══ */}
        {tab==="library"&&!libEntry&&(
          <>
            <div style={{position:"relative",marginBottom:12}}>
              <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",fontSize:15}}>🔍</span>
              <input type="text" placeholder="Search exercise, day, date, notes…" value={searchQ} onChange={e=>setSearchQ(e.target.value)}
                style={{width:"100%",boxSizing:"border-box",background:"#0F1724",border:"1px solid #334155",borderRadius:12,padding:"10px 12px 10px 36px",color:"#F1F5F9",fontSize:13,outline:"none"}}/>
              {searchQ&&<button onClick={()=>setSearchQ("")} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"transparent",border:"none",color:"#64748B",fontSize:16,cursor:"pointer",padding:0}}>✕</button>}
            </div>
            <div style={{display:"flex",gap:6,marginBottom:14,overflowX:"auto"}}>
              {[{id:"all",l:"All"},{id:"1",l:"D1"},{id:"2",l:"D2"},{id:"3",l:"D3"},{id:"4",l:"D4"},{id:"5",l:"D5"},{id:"rest",l:"Rest"},{id:"custom",l:"Custom"}].map(f=>(
                <button key={f.id} onClick={()=>setFilterDay(f.id)}
                  style={{flex:"0 0 auto",padding:"5px 12px",borderRadius:100,border:"none",background:filterDay===f.id?"#1D4ED8":"#1E293B",color:filterDay===f.id?"#fff":"#94A3B8",fontSize:12,fontWeight:600,cursor:"pointer"}}>
                  {f.l}
                </button>
              ))}
            </div>
            <p style={{fontSize:12,color:"#64748B",marginBottom:10}}>{filteredLib.length} of {allEntries.length} workouts</p>
            {filteredLib.map(e=>{
              const color=DAY_COLORS[String(e.workoutDay)]||"#374151";
              const setsN=Object.values(e.log||{}).flatMap(s=>s).filter(s=>s.weight||s.reps).length;
              return(
                <button key={e.dateKey} onClick={()=>setLibEntry(e.dateKey)}
                  style={{width:"100%",background:"#0F1724",border:`1px solid ${color}30`,borderRadius:14,padding:"13px 15px",cursor:"pointer",textAlign:"left",marginBottom:8,display:"block"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:`${color}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0}}>{DAY_ICONS[String(e.workoutDay)]}</div>
                      <div>
                        <p style={{margin:0,fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{e.workoutDay==="rest"?"Active Rest Day":e.workoutDay==="custom"?(e.workoutNotes?.slice(0,30)||"Custom Workout"):(WORKOUT_PLAN[e.workoutDay]?.title||`Day ${e.workoutDay}`)}</p>
                        <p style={{margin:"2px 0 0",fontSize:11,color:"#64748B"}}>{fmtDate(e.dateKey)}</p>
                      </div>
                    </div>
                    <div style={{textAlign:"right"}}>
                      <span style={{fontSize:10,fontWeight:800,color,background:`${color}15`,padding:"2px 7px",borderRadius:5}}>{e.workoutDay==="rest"?"REST":e.workoutDay==="custom"?"CUSTOM":`D${e.workoutDay}`}</span>
                      {setsN>0&&<p style={{margin:"3px 0 0",fontSize:10,color:"#64748B"}}>{setsN} sets</p>}
                    </div>
                  </div>
                </button>
              );
            })}
            {filteredLib.length===0&&<div style={{textAlign:"center",padding:"40px 20px",color:"#374151"}}><div style={{fontSize:40,marginBottom:8}}>📭</div><p style={{fontSize:14}}>{searchQ?"No results found":"No workouts logged yet"}</p></div>}
          </>
        )}
        {tab==="library"&&libEntry&&(()=>{
          const e=loadEntry(libEntry);
          const [cd,setCd]=useState(false);
          return e?<EntryDetail entry={e} dateKey={libEntry} onBack={()=>setLibEntry(null)} onDelete={()=>deleteLog(libEntry)} confirmDel={cd} setConfirmDel={setCd}/>:null;
        })()}

        {/* ══ SHARE TAB ══ */}
        {tab==="share"&&(
          <>
            <div style={{background:"linear-gradient(135deg,#0D1B3E,#1E1040)",border:"1px solid #3B82F630",borderRadius:16,padding:20,marginBottom:20,textAlign:"center"}}>
              <div style={{fontSize:48,marginBottom:10}}>🔗</div>
              <h2 style={{margin:"0 0 6px",fontSize:18,fontWeight:800,color:"#fff"}}>Share with Your Coach</h2>
              <p style={{margin:0,fontSize:13,color:"#94A3B8",lineHeight:1.6}}>Generate a read-only link your coach can open to view your full workout history, progress charts, and notes.</p>
            </div>

            <button onClick={generateShare}
              style={{width:"100%",background:"linear-gradient(135deg,#1D4ED8,#8B5CF6)",border:"none",borderRadius:14,padding:"15px",color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",marginBottom:16}}>
              Generate Share Link ({allEntries.length} workouts)
            </button>

            {shareUrl&&(
              <div style={{marginBottom:20}}>
                <p style={{margin:"0 0 8px",fontSize:11,color:"#64748B",fontWeight:600}}>YOUR SHARE LINK</p>
                <div style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:12,padding:"12px 14px",marginBottom:10,wordBreak:"break-all"}}>
                  <p style={{margin:0,fontSize:11,color:"#94A3B8",lineHeight:1.6,fontFamily:"monospace"}}>{shareUrl.slice(0,120)}{shareUrl.length>120?"…":""}</p>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={copyShare}
                    style={{flex:1,background:copied?"#14532D":"#1E293B",border:"none",borderRadius:10,padding:"10px",color:copied?"#4ADE80":"#fff",fontSize:13,fontWeight:700,cursor:"pointer",transition:"all 0.2s"}}>
                    {copied?"✓ Copied!":"Copy Link"}
                  </button>
                  {navigator.share&&(
                    <button onClick={()=>navigator.share({title:"Shabri Workout Log",url:shareUrl}).catch(()=>{})}
                      style={{flex:1,background:"#1E293B",border:"none",borderRadius:10,padding:"10px",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>
                      Share via…
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Info cards */}
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {[
                {icon:"👁️",title:"View Only",desc:"Coach can view your workouts, progress charts, and notes — but cannot edit anything."},
                {icon:"📸",title:"Snapshot",desc:"The link captures your current progress. Regenerate to share updates."},
                {icon:"🔒",title:"You Stay in Control",desc:"Only you (on this device) can add or edit workouts."},
              ].map(c=>(
                <div key={c.title} style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:12,padding:"14px",display:"flex",gap:12,alignItems:"flex-start"}}>
                  <span style={{fontSize:22,flexShrink:0}}>{c.icon}</span>
                  <div>
                    <p style={{margin:"0 0 3px",fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{c.title}</p>
                    <p style={{margin:0,fontSize:12,color:"#64748B",lineHeight:1.5}}>{c.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

      </div>

      {/* BOTTOM NAV */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,background:"#07090F",borderTop:"1px solid #1E293B",display:"flex",zIndex:20}}>
        {[{id:"log",icon:"⚡",l:"Log"},{id:"history",icon:"📅",l:"History"},{id:"progress",icon:"📈",l:"Progress"},{id:"library",icon:"🔍",l:"Library"},{id:"share",icon:"🔗",l:"Share"}].map(t=>(
          <button key={t.id} onClick={()=>{setTab(t.id);setHistDate(null);setLibEntry(null);}}
            style={{flex:1,padding:"9px 0",background:"transparent",border:"none",color:tab===t.id?"#3B82F6":"#475569",cursor:"pointer",fontSize:9,fontWeight:tab===t.id?700:400,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
            <span style={{fontSize:18}}>{t.icon}</span>{t.l}
          </button>
        ))}
      </div>

      {toast&&<div style={{position:"fixed",bottom:78,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(135deg,#1D4ED8,#8B5CF6)",color:"#fff",padding:"10px 22px",borderRadius:100,fontSize:13,fontWeight:700,zIndex:30,whiteSpace:"nowrap",boxShadow:"0 4px 20px rgba(99,102,241,0.5)"}}>{toast}</div>}
    </div>
  );
}

// ─── Entry Detail (shared between History & Library) ─────────────
function EntryDetail({entry,dateKey,onBack,onDelete,confirmDel,setConfirmDel}){
  const isRest=entry.workoutDay==="rest";
  const color=DAY_COLORS[String(entry.workoutDay)]||"#374151";
  const plan=(!isRest&&entry.workoutDay!=="custom")?WORKOUT_PLAN[entry.workoutDay]:null;
  const exercises=Object.entries(entry.log||{});
  return(
    <>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <button onClick={onBack} style={{background:"#1E293B",border:"none",borderRadius:8,padding:"7px 14px",color:"#94A3B8",fontSize:13,cursor:"pointer"}}>← Back</button>
        {!confirmDel?(
          <button onClick={()=>setConfirmDel(true)} style={{background:"transparent",border:"1px solid #7F1D1D",borderRadius:8,padding:"7px 13px",color:"#F87171",fontSize:12,cursor:"pointer"}}>Delete</button>
        ):(
          <div style={{display:"flex",gap:7}}>
            <button onClick={()=>setConfirmDel(false)} style={{background:"#1E293B",border:"none",borderRadius:8,padding:"7px 11px",color:"#94A3B8",fontSize:12,cursor:"pointer"}}>Cancel</button>
            <button onClick={onDelete} style={{background:"#7F1D1D",border:"none",borderRadius:8,padding:"7px 11px",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>Confirm Delete</button>
          </div>
        )}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
        <span style={{fontSize:28}}>{DAY_ICONS[String(entry.workoutDay)]}</span>
        <div>
          <p style={{margin:0,fontSize:11,fontWeight:800,color,letterSpacing:"0.1em"}}>{isRest?"REST DAY":entry.workoutDay==="custom"?"CUSTOM WORKOUT":`DAY ${entry.workoutDay}`}</p>
          <p style={{margin:"1px 0 0",fontSize:17,fontWeight:700,color:"#fff"}}>{fmtDate(dateKey)}</p>
          {plan&&<p style={{margin:"1px 0 0",fontSize:12,color:"#64748B"}}>{plan.title}</p>}
        </div>
      </div>
      {entry.workoutNotes&&<div style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:10,padding:"10px 14px",marginBottom:14}}><p style={{margin:0,fontSize:12,color:"#94A3B8",fontStyle:"italic"}}>📝 {entry.workoutNotes}</p></div>}
      {isRest?<RestCard/>:exercises.map(([ex,sets])=>{
        const hasData=sets.some(s=>s.weight||s.reps);
        return(
          <div key={ex} style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:13,padding:"12px 14px",marginBottom:8}}>
            <p style={{margin:"0 0 8px",fontSize:14,fontWeight:700,color:"#F1F5F9"}}>{ex}</p>
            {hasData?(
              <>
                <div style={{display:"grid",gridTemplateColumns:"22px 1fr 1fr 1fr",gap:5,marginBottom:4}}>
                  {["#","KG","REPS","NOTES"].map((h,i)=><span key={i} style={{fontSize:9,color:"#475569",fontWeight:700,textAlign:"center"}}>{h}</span>)}
                </div>
                {sets.map((s,i)=>(s.weight||s.reps)&&(
                  <div key={i} style={{display:"grid",gridTemplateColumns:"22px 1fr 1fr 1fr",gap:5,marginBottom:4,alignItems:"center"}}>
                    <div style={{width:20,height:20,borderRadius:5,background:"#1E293B",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color}}>{i+1}</div>
                    <div style={{background:"#1E293B",borderRadius:6,padding:"4px 6px",textAlign:"center",fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{s.weight||"—"}</div>
                    <div style={{background:"#1E293B",borderRadius:6,padding:"4px 6px",textAlign:"center",fontSize:13,fontWeight:700,color:"#F1F5F9"}}>{s.reps||"—"}</div>
                    <div style={{background:"#1E293B",borderRadius:6,padding:"4px 6px",textAlign:"center",fontSize:11,color:"#64748B",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.notes||"—"}</div>
                  </div>
                ))}
              </>
            ):<p style={{margin:0,fontSize:12,color:"#374151"}}>Not logged</p>}
          </div>
        );
      })}
    </>
  );
}

function RestCard(){
  return(
    <div style={{background:"#0F1724",border:"1px solid #1E293B",borderRadius:16,padding:24,textAlign:"center"}}>
      <div style={{fontSize:44,marginBottom:10}}>🌊</div>
      <h3 style={{color:"#60A5FA",margin:"0 0 8px",fontSize:18}}>Active Rest Day</h3>
      <p style={{color:"#64748B",margin:0,lineHeight:1.7,fontSize:13}}>No heavy resistance training.<br/>Light cardio 20–30 min.<br/>Keep protein intake the same.</p>
    </div>
  );
}