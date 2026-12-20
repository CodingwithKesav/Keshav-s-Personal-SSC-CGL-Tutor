import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  onAuthStateChanged, signInWithPopup, signOut
} from "firebase/auth";
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc,
  query, orderBy, limit, serverTimestamp
} from "firebase/firestore";
import { auth, db, googleProvider, firebaseConfigured } from "./firebase";
import { subjects, questionBank, initialPlan } from "./data";
import {
  LayoutDashboard, BookOpen, Brain, ClipboardList, ChartNoAxesCombined,
  CalendarDays, NotebookPen, Languages, Newspaper, Keyboard, Settings,
  Sun, Moon, LogOut, LockKeyhole, Sparkles, Target, Flame, Trophy,
  ChevronRight, Clock3, CheckCircle2, Circle, ArrowLeft, Send, Plus,
  Download, RotateCcw, ShieldCheck, Menu, X, AlertTriangle, GraduationCap
} from "lucide-react";
import "./style.css";

const OWNER_EMAIL = "codingwithkesav@gmail.com";
const todayKey = () => new Date().toISOString().slice(0,10);
const fmt = n => `${Math.round(n || 0)}%`;
const safe = v => typeof v === "number" ? v : 0;

function App() {
  const [user,setUser] = useState(null);
  const [authLoading,setAuthLoading] = useState(true);
  const [authError,setAuthError] = useState("");
  const [section,setSection] = useState("Dashboard");
  const [dark,setDark] = useState(localStorage.getItem("ssc-theme") !== "light");
  const [profile,setProfile] = useState({});
  const [attempts,setAttempts] = useState([]);
  const [notes,setNotes] = useState([]);
  const [plan,setPlan] = useState(initialPlan);
  const [chat,setChat] = useState([]);
  const [chatInput,setChatInput] = useState("");
  const [chatBusy,setChatBusy] = useState(false);
  const [test,setTest] = useState(null);
  const [testAnswers,setTestAnswers] = useState({});
  const [testIndex,setTestIndex] = useState(0);
  const [testStarted,setTestStarted] = useState(0);
  const [testSeconds,setTestSeconds] = useState(0);
  const [testResult,setTestResult] = useState(null);
  const [filterSubject,setFilterSubject] = useState(subjects[0].name);
  const [filterTopic,setFilterTopic] = useState("Percentage");
  const [filterLevel,setFilterLevel] = useState("All");
  const [noteText,setNoteText] = useState("");
  const [noteType,setNoteType] = useState("Formula");
  const [typingText,setTypingText] = useState("Success comes from consistent practice, clear concepts and regular revision.");
  const [typed,setTyped] = useState("");
  const [currentAffairs,setCurrentAffairs] = useState("");
  const [plannerDraft,setPlannerDraft] = useState("");
  const [mobileNav,setMobileNav] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("ssc-theme", dark ? "dark" : "light");
  },[dark]);

  useEffect(() => {
    if (!auth) { setAuthLoading(false); return; }
    return onAuthStateChanged(auth, async u => {
      if (!u) { setUser(null); setAuthLoading(false); return; }
      if (!u.emailVerified || u.email?.toLowerCase() !== OWNER_EMAIL.toLowerCase()) {
        await signOut(auth);
        setAuthError("This Google account is not on the private owner allowlist. Use the configured owner Google account.");
        setAuthLoading(false);
        return;
      }
      setUser(u);
      setAuthLoading(false);
      await loadData(u.uid);
    });
  },[]);

  async function loadData(uid) {
    try {
      const base = `users/${uid}`;
      const [prof,att,nt,pl,ch] = await Promise.all([
        getDoc(doc(db,base,"profile","main")),
        getDocs(query(collection(db,base,"attempts"),orderBy("createdAt","desc"),limit(500))),
        getDocs(query(collection(db,base,"notes"),orderBy("createdAt","desc"),limit(300))),
        getDoc(doc(db,base,"planner",todayKey())),
        getDoc(doc(db,base,"chat","history"))
      ]);
      setProfile(prof.exists()?prof.data():{createdAt:serverTimestamp()});
      setAttempts(att.docs.map(d=>({id:d.id,...d.data()})));
      setNotes(nt.docs.map(d=>({id:d.id,...d.data()})));
      if(pl.exists()) setPlan(pl.data().items || initialPlan);
      if(ch.exists()) setChat(ch.data().messages || []);
      else setChat([{role:"assistant",content:"Hi! I'm your personal SSC CGL tutor. Tell me what you want to learn. I'll start from the basics and adapt to your performance."}]);
    } catch(e) { console.error(e); setAuthError("Could not load your cloud data. Check Firestore setup and indexes."); }
  }

  async function saveProfile(patch) {
    const next={...profile,...patch}; setProfile(next);
    if(user) await setDoc(doc(db,`users/${user.uid}/profile/main`),next,{merge:true});
  }
  async function persistPlan(next) {
    setPlan(next);
    if(user) await setDoc(doc(db,`users/${user.uid}/planner/${todayKey()}`),{items:next,updatedAt:serverTimestamp()});
  }
  async function saveAttempt(record) {
    if(!user) return;
    const payload={...record,createdAt:serverTimestamp(),date:todayKey()};
    await addDoc(collection(db,`users/${user.uid}/attempts`),payload);
    setAttempts(prev=>[{...payload,id:`local-${Date.now()}`},...prev]);
  }
  async function saveNote() {
    if(!noteText.trim()) return;
    const item={type:noteType,text:noteText.trim(),createdAt:serverTimestamp(),date:todayKey()};
    const ref=await addDoc(collection(db,`users/${user.uid}/notes`),item);
    setNotes(prev=>[{...item,id:ref.id},...prev]); setNoteText("");
  }
  async function deleteNote(id) {
    const {deleteDoc}=await import("firebase/firestore");
    await deleteDoc(doc(db,`users/${user.uid}/notes/${id}`));
    setNotes(v=>v.filter(n=>n.id!==id));
  }
  async function login() {
    setAuthError("");
    try { await signInWithPopup(auth,googleProvider); }
    catch(e) { setAuthError(e.message || "Google sign-in failed."); }
  }

  const stats = useMemo(()=>{
    const total=attempts.reduce((s,a)=>s+safe(a.total),0);
    const correct=attempts.reduce((s,a)=>s+safe(a.correct),0);
    const attempted=attempts.reduce((s,a)=>s+safe(a.attempted),0);
    const accuracy=attempted?correct/attempted*100:0;
    const bySubject={};
    attempts.forEach(a=>{
      bySubject[a.subject]=bySubject[a.subject]||{total:0,correct:0,attempted:0};
      bySubject[a.subject].total+=safe(a.total);
      bySubject[a.subject].correct+=safe(a.correct);
      bySubject[a.subject].attempted+=safe(a.attempted);
    });
    const today=attempts.filter(a=>a.date===todayKey());
    const todayQuestions=today.reduce((s,a)=>s+safe(a.attempted),0);
    return {total,correct,attempted,accuracy,bySubject,todayQuestions,tests:attempts.length};
  },[attempts]);

  const topicProgress = useMemo(()=>{
    const map={};
    attempts.forEach(a=>{
      const key=`${a.subject}|${a.topic||"Mixed"}`;
      map[key]=map[key]||{attempted:0,correct:0};
      map[key].attempted+=safe(a.attempted); map[key].correct+=safe(a.correct);
    });
    return map;
  },[attempts]);

  useEffect(()=>{
    if(!test) return;
    const id=setInterval(()=>setTestSeconds(Math.floor((Date.now()-testStarted)/1000)),1000);
    return ()=>clearInterval(id);
  },[test,testStarted]);

  async function startTest(kind, level="All", subject=null, topic=null) {
    let pool=questionBank.filter(q=>(!subject||q.subject===subject)&&(!topic||q.topic===topic)&&(level==="All"||q.level===level));
    if(!pool.length) pool=questionBank.filter(q=>(!subject||q.subject===subject)&&(!topic||q.topic===topic));
    if(kind==="Mock") pool=questionBank;
    const selected=[...pool].sort(()=>Math.random()-.5).slice(0,Math.min(kind==="Mock"?pool.length:10,pool.length));
    if(!selected.length) { alert("No questions available for this selection yet."); return; }
    setTest({kind,questions:selected,subject:subject||"Mixed",topic:topic||"Mixed",level});
    setTestAnswers({}); setTestIndex(0); setTestStarted(Date.now()); setTestSeconds(0); setTestResult(null); setSection("Test");
  }
  async function submitTest() {
    if(!test) return;
    const attempted=Object.keys(testAnswers).length;
    const correct=test.questions.filter((q,i)=>testAnswers[i]===q.answer).length;
    const wrong=attempted-correct;
    const total=test.questions.length;
    const marks=correct-wrong*0.5;
    const result={kind:test.kind,subject:test.subject,topic:test.topic,level:test.level,total,attempted,correct,wrong,unattempted:total-attempted,marks,accuracy:attempted?correct/attempted*100:0,durationSeconds:testSeconds};
    setTestResult(result);
    await saveAttempt(result);
    setTest(null);
    setSection("Results");
  }
  function startTopicTest() { startTest("Topic Test",filterLevel,filterSubject,filterTopic); }

  async function sendChat(e) {
    e?.preventDefault();
    const message=chatInput.trim(); if(!message||chatBusy) return;
    const next=[...chat,{role:"user",content:message}];
    setChat(next); setChatInput(""); setChatBusy(true);
    try {
      const token=await user.getIdToken();
      const url=import.meta.env.VITE_AI_FUNCTION_URL;
      if(!url) throw new Error("Add VITE_AI_FUNCTION_URL after deploying the Firebase AI function.");
      const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${token}`},body:JSON.stringify({message,context:{profile,stats,weakTopics:Object.entries(topicProgress).sort((a,b)=>(a[1].correct/Math.max(1,a[1].attempted))-(b[1].correct/Math.max(1,b[1].attempted))).slice(0,8),recentAttempts:attempts.slice(0,15),notes:notes.slice(0,30)}})});
      const data=await r.json(); if(!r.ok) throw new Error(data.error||"AI request failed");
      const updated=[...next,{role:"assistant",content:data.answer}];
      setChat(updated); await setDoc(doc(db,`users/${user.uid}/chat/history`),{messages:updated.slice(-80),updatedAt:serverTimestamp()});
    } catch(err) {
      setChat(v=>[...v,{role:"assistant",content:`I couldn't connect right now: ${err.message}`}]);
    } finally { setChatBusy(false); }
  }

  function exportReport() {
    const report={generatedAt:new Date().toISOString(),profile,summary:stats,attempts:attempts.map(a=>({...a,createdAt:undefined})),notes:notes.map(n=>({...n,createdAt:undefined})),topicProgress};
    const blob=new Blob([JSON.stringify(report,null,2)],{type:"application/json"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`ssc-cgl-report-${todayKey()}.json`; a.click(); URL.revokeObjectURL(a.href);
  }
  function exportCSV() {
    const rows=[["Date","Test","Subject","Topic","Level","Attempted","Correct","Wrong","Marks","Accuracy"],...attempts.map(a=>[a.date,a.kind,a.subject,a.topic,a.level,a.attempted,a.correct,a.wrong,a.marks,a.accuracy])];
    const csv=rows.map(r=>r.map(x=>`"${String(x??"").replaceAll('"','""')}"`).join(",")).join("\n");
    const blob=new Blob([csv],{type:"text/csv"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="ssc-cgl-performance.csv"; a.click(); URL.revokeObjectURL(a.href);
  }

  const nav=[
    ["Dashboard",LayoutDashboard],["Learn",BookOpen],["Practice & Tests",ClipboardList],
    ["AI Tutor",Brain],["Study Planner",CalendarDays],["Notebook",NotebookPen],
    ["Current Affairs",Newspaper],["Typing Practice",Keyboard],["Reports",ChartNoAxesCombined]
  ];
  const completed=plan.filter(p=>p.done).length;
  const weak=Object.entries(topicProgress).filter(([,v])=>v.attempted>=3).sort((a,b)=>(a[1].correct/a[1].attempted)-(b[1].correct/b[1].attempted)).slice(0,4);

  if(!firebaseConfigured) return <SetupScreen />;
  if(authLoading) return <div className="loading-screen"><div className="loader"/><p>Preparing your study space…</p></div>;
  if(!user) return <LoginScreen onLogin={login} error={authError}/>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"show":""}`}>
      <div className="brand"><div className="brand-mark"><GraduationCap size={23}/></div><div><b>My Personal</b><span>SSC CGL TUTOR</span></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="profile-mini"><div className="avatar">{user.displayName?.[0]||"K"}</div><div><b>{user.displayName||"Learner"}</b><span>Personal workspace</span></div><ShieldCheck size={16} className="verified"/></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([name,Icon])=><button key={name} className={`nav-item ${section===name?"active":""}`} onClick={()=>{setSection(name);setMobileNav(false);}}><Icon size={18}/><span>{name}</span>{name==="AI Tutor"&&<span className="nav-new">AI</span>}</button>)}
      <div className="sidebar-bottom"><div className="streak-card"><Flame size={18}/><div><b>{profile.streak||0} day streak</b><span>Keep showing up.</span></div></div><button className="nav-item" onClick={()=>setSection("Settings")}><Settings size={18}/>Settings</button><button className="nav-item" onClick={()=>signOut(auth)}><LogOut size={18}/>Sign out</button></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobileNav(true)}><Menu/></button><div className="crumb">Workspace <ChevronRight size={14}/><b>{section}</b></div><div className="top-actions"><span className="today-label">{new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</span><button className="icon-btn" onClick={()=>setDark(!dark)} title="Toggle theme">{dark?<Sun size={18}/>:<Moon size={18}/>}</button><div className="avatar small">{user.displayName?.[0]||"K"}</div></div></header>
      <div className="content">
        {section==="Dashboard"&&<Dashboard stats={stats} plan={plan} completed={completed} weak={weak} onNavigate={setSection} onStart={()=>startTest("Quick Practice","All")} profile={profile}/>}
        {section==="Learn"&&<Learn onStart={(s,t)=>startTest("Topic Test","All",s,t)} progress={topicProgress} onAI={()=>setSection("AI Tutor")}/>}
        {section==="Practice & Tests"&&<Practice onStart={startTest} filterSubject={filterSubject} setFilterSubject={setFilterSubject} filterTopic={filterTopic} setFilterTopic={setFilterTopic} filterLevel={filterLevel} setFilterLevel={setFilterLevel} onTopic={startTopicTest}/>}
        {section==="AI Tutor"&&<AITutor chat={chat} input={chatInput} setInput={setChatInput} send={sendChat} busy={chatBusy}/>}
        {section==="Study Planner"&&<Planner plan={plan} setPlan={persistPlan} draft={plannerDraft} setDraft={setPlannerDraft}/>}
        {section==="Notebook"&&<Notebook notes={notes} text={noteText} setText={setNoteText} type={noteType} setType={setNoteType} save={saveNote} remove={deleteNote}/>}
        {section==="Current Affairs"&&<CurrentAffairs text={currentAffairs} setText={setCurrentAffairs} save={()=>{setNoteText(currentAffairs);setNoteType("Current Affairs");setSection("Notebook");}}/>}
        {section==="Typing Practice"&&<TypingPractice sample={typingText} setSample={setTypingText} typed={typed} setTyped={setTyped}/>}
        {section==="Reports"&&<Reports stats={stats} attempts={attempts} weak={weak} exportReport={exportReport} exportCSV={exportCSV}/>}
        {section==="Test"&&test&&<TestRunner test={test} answers={testAnswers} setAnswers={setTestAnswers} index={testIndex} setIndex={setTestIndex} seconds={testSeconds} submit={submitTest}/>}
        {section==="Results"&&testResult&&<Results result={testResult} onAgain={()=>startTest("Quick Practice","All")} onReports={()=>setSection("Reports")}/>}
        {section==="Settings"&&<SettingsPage user={user} profile={profile} save={saveProfile}/>}
      </div>
    </main>
  </div>;
}

function SetupScreen(){return <div className="center-page"><div className="login-card"><div className="brand-mark large"><GraduationCap/></div><h1>Connect your Firebase project</h1><p>Copy <code>.env.example</code> to <code>.env.local</code>, add your Firebase web app configuration, set your owner email in the app and Firestore rules, then restart the dev server.</p><ol><li>Create a Firebase project.</li><li>Enable Google sign-in and Firestore.</li><li>Fill in the environment variables.</li><li>Deploy the Firestore rules before using the app.</li></ol><a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" className="primary-btn">Open Firebase Console <ChevronRight size={16}/></a></div></div>}
function LoginScreen({onLogin,error}){return <div className="center-page"><div className="login-card"><div className="brand-mark large"><GraduationCap/></div><div className="eyebrow">YOUR PRIVATE STUDY SPACE</div><h1>My Personal<br/><span>SSC CGL Tutor</span></h1><p>A focused learning system built around your progress, your weak areas and your target.</p><button className="google-btn" onClick={onLogin}><span className="google-g">G</span>Continue with Google</button>{error&&<div className="error-box"><AlertTriangle size={16}/>{error}</div>}<div className="secure-note"><LockKeyhole size={14}/> Private access • Google authentication</div></div></div>}
function PageTitle({eyebrow,title,sub,children}){return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{sub}</p></div>{children}</div>}
function StatCard({label,value,sub,icon:Icon,tone="violet"}){return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div></div>}
function Dashboard({stats,plan,completed,weak,onNavigate,onStart,profile}) {
  const pct=plan.length?completed/plan.length*100:0;
  return <><PageTitle eyebrow="YOUR PREPARATION OVERVIEW" title="Good to see you. 👋" sub="Small, consistent steps today will build your exam readiness." ><button className="primary-btn" onClick={onStart}><Sparkles size={16}/> Start practice</button></PageTitle>
    <div className="hero-card"><div className="hero-copy"><div className="hero-pill"><Target size={13}/> YOUR TARGET</div><h2>From beginner to<br/><span>SSC CGL ready.</span></h2><p>Learn the concept. Practise it. Review your mistakes. Repeat.</p><button className="hero-link" onClick={()=>onNavigate("Learn")}>Continue learning <ChevronRight size={16}/></button></div><div className="hero-orbit"><div className="orbit-ring ring-one"/><div className="orbit-ring ring-two"/><div className="orbit-core"><GraduationCap size={42}/><span>LEVEL {profile.level||1}</span></div><div className="orbit-dot dot-one"/><div className="orbit-dot dot-two"/></div></div>
    <div className="stats-grid"><StatCard label="Questions attempted" value={stats.attempted} sub="Across all saved tests" icon={ClipboardList}/><StatCard label="Overall accuracy" value={fmt(stats.accuracy)} sub={`${stats.correct} correct answers`} icon={Target} tone="green"/><StatCard label="Tests completed" value={stats.tests} sub="Topic, sectional & mock" icon={Trophy} tone="amber"/><StatCard label="Today's questions" value={stats.todayQuestions} sub="Keep your momentum" icon={Flame} tone="pink"/></div>
    <div className="dashboard-grid"><div className="panel"><div className="panel-head"><div><h3>Today's study plan</h3><p>Your daily actions</p></div><button className="text-btn" onClick={()=>onNavigate("Study Planner")}>View plan <ChevronRight size={14}/></button></div><div className="progress-line"><span style={{width:`${pct}%`}}/></div><div className="plan-count">{completed} of {plan.length} tasks completed</div>{plan.slice(0,4).map(p=><div className="plan-row" key={p.id}><span className={p.done?"check done":"check"}>{p.done?<CheckCircle2 size={18}/>:<Circle size={18}/>}</span><div><b>{p.title}</b><small>{p.subject} • {p.minutes} min</small></div></div>)}</div>
      <div className="panel"><div className="panel-head"><div><h3>Focus areas</h3><p>Topics that need attention</p></div><Brain size={18} className="muted"/></div>{weak.length?weak.map(([k,v])=><div className="weak-row" key={k}><div><b>{k.split("|")[1]}</b><small>{k.split("|")[0]}</small></div><strong>{fmt(v.correct/v.attempted*100)}</strong></div>):<div className="empty-state"><Target size={24}/><b>Your weak areas will appear here</b><span>Complete a few topic tests to get personalised insights.</span></div>}<button className="outline-btn full" onClick={()=>onNavigate("Practice & Tests")}>Find your weak topics</button></div></div>
    <div className="subject-grid">{subjects.map(s=><button className="subject-tile" key={s.short} onClick={()=>onNavigate("Learn")}><div className={`subject-icon ${s.color}`}>{s.icon}</div><div><b>{s.short}</b><span>{s.topics.length} learning topics</span></div><ChevronRight size={17}/></button>)}</div>
  </>;
}
function Learn({onStart,progress,onAI}){return <><PageTitle eyebrow="LEARN FROM THE BASICS" title="Your learning library" sub="Start at zero, understand the concept, then build speed and accuracy."/><div className="learning-banner"><div className="banner-icon"><BookOpen/></div><div><b>Learn → Understand → Practise → Master</b><span>Each topic has a simple explanation path. Your topic tests record performance.</span></div><button className="outline-btn" onClick={onAI}>Ask AI tutor</button></div><div className="learn-subjects">{subjects.map(s=><div className="panel subject-panel" key={s.name}><div className="subject-heading"><div className={`subject-icon ${s.color}`}>{s.icon}</div><div><h3>{s.name}</h3><p>{s.topics.length} topics • Beginner to advanced</p></div></div>{s.topics.map((t,i)=>{const v=progress[`${s.name}|${t}`];const pct=v?.attempted?Math.round(v.correct/v.attempted*100):0;return <div className="topic-row" key={t}><div className="topic-number">{String(i+1).padStart(2,"0")}</div><div className="topic-info"><b>{t}</b><span>{v?`${v.attempted} questions attempted • ${pct}% accuracy`:"Not tested yet"}</span></div><button className="mini-btn" onClick={()=>onStart(s.name,t)}>Take test <ChevronRight size={14}/></button></div>})}</div>)}</div></>}
function Practice({onStart,filterSubject,setFilterSubject,filterTopic,setFilterTopic,filterLevel,setFilterLevel,onTopic}){const current=subjects.find(s=>s.name===filterSubject)||subjects[0];return <><PageTitle eyebrow="PRACTICE ARENA" title="Train like it's exam day" sub="Build confidence with topic tests, sectional tests and full-length simulations."/><div className="test-level-grid">{["Easy","Medium","Hard","Super Hard","Ultra Super Hard"].map((l,i)=><button className={`level-card level-${i}`} key={l} onClick={()=>onStart("Level Practice",l)}><span>LEVEL 0{i+1}</span><b>{l}</b><small>{["Build foundations","Strengthen concepts","Exam standard","Advanced challenge","Elite challenge"][i]}</small><ChevronRight size={16}/></button>)}</div><div className="panel topic-builder"><div className="panel-head"><div><h3>Topic-wise performance test</h3><p>Choose exactly what you want to measure.</p></div><Target size={20} className="muted"/></div><div className="form-grid"><label>Subject<select value={filterSubject} onChange={e=>{setFilterSubject(e.target.value);setFilterTopic(subjects.find(s=>s.name===e.target.value).topics[0]);}}>{subjects.map(s=><option key={s.name}>{s.name}</option>)}</select></label><label>Topic<select value={filterTopic} onChange={e=>setFilterTopic(e.target.value)}>{current.topics.map(t=><option key={t}>{t}</option>)}</select></label><label>Difficulty<select value={filterLevel} onChange={e=>setFilterLevel(e.target.value)}>{["All","Easy","Medium","Hard","Super Hard","Ultra Super Hard"].map(x=><option>{x}</option>)}</select></label></div><button className="primary-btn" onClick={onTopic}>Start topic test <ChevronRight size={16}/></button><p className="helper-text">The included starter question bank is small. Add verified PYQs and more questions to expand coverage.</p></div><div className="exam-grid"><div className="exam-card"><div className="exam-art purple"><ClipboardList size={26}/></div><div><span className="eyebrow">TIER I</span><h3>Full mock test</h3><p>100 questions • 60 minutes • 200 marks</p><button className="outline-btn" onClick={()=>onStart("Mock","All")}>Start Tier I mock</button></div></div><div className="exam-card"><div className="exam-art blue"><GraduationCap size={26}/></div><div><span className="eyebrow">TIER II</span><h3>Tier II practice</h3><p>Build a paper-specific practice session.</p><button className="outline-btn" onClick={()=>onStart("Tier II Practice","All")}>Start Tier II practice</button></div></div><div className="exam-card"><div className="exam-art amber"><Brain size={26}/></div><div><span className="eyebrow">SECTIONAL</span><h3>Subject-wise test</h3><p>Focus on one complete subject.</p><button className="outline-btn" onClick={()=>onStart("Sectional Test","All",filterSubject)}>Start sectional test</button></div></div></div></>}
function AITutor({chat,input,setInput,send,busy}){return <><PageTitle eyebrow="YOUR PERSONAL AI COACH" title="Ask your tutor anything" sub="The tutor receives your saved performance summary and recent learning records when you send a message."/><div className="chat-layout"><div className="chat-side"><div className="ai-orb"><Sparkles size={30}/></div><h3>Your study companion</h3><p>Explains from absolute zero, spots patterns in mistakes and helps plan the next step.</p><div className="suggestion-list">{["Teach me percentages from absolute zero.","Analyse my weak topics and make a 7-day plan.","Give me 5 SSC CGL-level questions on ratio.","Explain a shortcut for average problems."].map(x=><button onClick={()=>setInput(x)}>{x}<ChevronRight size={14}/></button>)}</div></div><div className="chat-panel"><div className="chat-header"><div className="online-dot"/><div><b>SSC CGL AI Tutor</b><span>Private learning assistant</span></div><Sparkles size={18}/></div><div className="chat-messages">{chat.map((m,i)=><div className={`message ${m.role}`} key={i}><div className="message-avatar">{m.role==="assistant"?<Brain size={16}/>:<GraduationCap size={16}/>}</div><div className="bubble">{m.content}</div></div>)}{busy&&<div className="message assistant"><div className="message-avatar"><Brain size={16}/></div><div className="bubble typing-dots">Thinking…</div></div>}</div><form className="chat-compose" onSubmit={send}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask your SSC CGL tutor…" disabled={busy}/><button className="primary-btn" disabled={busy||!input.trim()}><Send size={17}/></button></form></div></div></>}
function Planner({plan,setPlan,draft,setDraft}){const toggle=async id=>setPlan(plan.map(p=>p.id===id?{...p,done:!p.done}:p));const add=()=>{if(!draft.trim())return;setPlan([...plan,{id:`p-${Date.now()}`,title:draft.trim(),subject:"Personal goal",minutes:30,done:false}]);setDraft("");};return <><PageTitle eyebrow="DAILY ROUTINE" title="Your study planner" sub="Create a realistic plan and tick off each task as you complete it."/><div className="panel"><div className="panel-head"><div><h3>Today's tasks</h3><p>{plan.filter(p=>p.done).length}/{plan.length} completed</p></div><CalendarDays/></div>{plan.map(p=><button className={`planner-task ${p.done?"is-done":""}`} key={p.id} onClick={()=>toggle(p.id)}>{p.done?<CheckCircle2/>:<Circle/>}<div><b>{p.title}</b><span>{p.subject} • {p.minutes} minutes</span></div><span className="task-status">{p.done?"Done":"Mark done"}</span></button>)}<div className="add-task"><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} placeholder="Add a study task…"/><button className="primary-btn" onClick={add}><Plus size={16}/> Add task</button></div></div></>}
function Notebook({notes,text,setText,type,setType,save,remove}){return <><PageTitle eyebrow="YOUR PERSONAL KNOWLEDGE BASE" title="Formula & vocabulary notebook" sub="Save formulas, vocabulary, shortcuts, current affairs and revision notes."/><div className="notebook-layout"><div className="panel"><h3>Add a note</h3><label>Category<select value={type} onChange={e=>setType(e.target.value)}>{["Formula","Vocabulary","Shortcut","Current Affairs","Concept","Other"].map(x=><option>{x}</option>)}</select></label><textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Write a formula, word, meaning, example or revision note…"/><button className="primary-btn" onClick={save} disabled={!text.trim()}><Plus size={16}/> Save to notebook</button></div><div className="notes-list">{notes.length?notes.map(n=><div className="note-card" key={n.id}><div><span className="note-tag">{n.type}</span><button className="delete-btn" onClick={()=>remove(n.id)}>Delete</button></div><p>{n.text}</p><small>{n.date||"Saved note"}</small></div>):<div className="empty-state"><NotebookPen/><b>Your notebook is ready</b><span>Saved notes will appear here.</span></div>}</div></div></>}
function CurrentAffairs({text,setText,save}){return <><PageTitle eyebrow="GENERAL AWARENESS" title="Current affairs desk" sub="Keep concise exam-focused notes. Verify facts and dates with reliable sources before memorising."/><div className="learning-banner"><Newspaper/><div><b>Make revision-friendly notes</b><span>Use date, event, person/place and why it matters for exams.</span></div></div><div className="panel"><h3>Today's current affairs notes</h3><textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Date — Event — Key facts — Why important…"/><button className="primary-btn" onClick={save} disabled={!text.trim()}>Save to notebook <ChevronRight size={16}/></button></div><div className="helper-text">Live news feed is not connected in this starter build. Add a trusted current-affairs API or manually paste verified updates.</div></>}
function TypingPractice({sample,setSample,typed,setTyped}){const correct=typed.split("").filter((c,i)=>c===sample[i]).length;const accuracy=typed.length?correct/typed.length*100:100;const minutes=Math.max(1,typed.length/5)/60;const wpm=Math.round((typed.length/5)/minutes);return <><PageTitle eyebrow="TIER II SKILL BUILDER" title="Typing practice" sub="Practise accuracy first, then build speed for the DEST module."/><div className="panel typing-panel"><div className="typing-stats"><div><span>Speed</span><b>{typed.length?wpm:0} WPM</b></div><div><span>Accuracy</span><b>{fmt(accuracy)}</b></div><div><span>Characters</span><b>{typed.length}</b></div></div><div className="typing-prompt">{sample}</div><textarea value={typed} onChange={e=>setTyped(e.target.value)} placeholder="Start typing the passage above…" autoFocus/><div className="typing-actions"><button className="outline-btn" onClick={()=>setTyped("")}><RotateCcw size={15}/> Reset attempt</button><span className="helper-text">WPM is an estimate based on elapsed typing time; start timing when you begin.</span></div></div></>}
function Reports({stats,attempts,weak,exportReport,exportCSV}){return <><PageTitle eyebrow="MEASURE YOUR PROGRESS" title="Performance centre" sub="Your reports are calculated from saved test attempts." ><button className="outline-btn" onClick={exportReport}><Download size={15}/> JSON report</button></PageTitle><div className="stats-grid"><StatCard label="Questions attempted" value={stats.attempted} sub="Lifetime saved attempts" icon={ClipboardList}/><StatCard label="Correct answers" value={stats.correct} sub="Across all attempts" icon={CheckCircle2} tone="green"/><StatCard label="Accuracy" value={fmt(stats.accuracy)} sub="Correct ÷ attempted" icon={Target} tone="amber"/><StatCard label="Tests completed" value={stats.tests} sub="Saved sessions" icon={Trophy} tone="pink"/></div><div className="report-grid"><div className="panel"><div className="panel-head"><div><h3>Weak topic analysis</h3><p>Based on at least three attempts</p></div><Brain/></div>{weak.length?weak.map(([k,v])=><div className="weak-row"><div><b>{k.split("|")[1]}</b><small>{k.split("|")[0]} • {v.attempted} attempts</small></div><strong>{fmt(v.correct/v.attempted*100)}</strong></div>):<div className="empty-state">Complete more topic tests to unlock analysis.</div>}</div><div className="panel"><h3>Download your data</h3><p className="muted-text">Keep an offline copy of your learning history.</p><button className="outline-btn full" onClick={exportCSV}><Download size={15}/> Download attempts CSV</button><button className="outline-btn full" onClick={exportReport}><Download size={15}/> Download complete JSON</button><div className="helper-text">Reports are stored in Firestore; downloads are extra backups.</div></div></div><div className="panel"><div className="panel-head"><div><h3>Recent test history</h3><p>Latest saved attempts</p></div></div>{attempts.slice(0,20).map(a=><div className="history-row"><div><b>{a.kind} • {a.topic||a.subject}</b><small>{a.date} • {a.attempted}/{a.total} attempted</small></div><strong>{a.marks} marks</strong><span>{fmt(a.accuracy)}</span></div>)}{!attempts.length&&<div className="empty-state">No tests completed yet.</div>}</div></>}
function TestRunner({test,answers,setAnswers,index,setIndex,seconds,submit}){const q=test.questions[index];const mm=String(Math.floor(seconds/60)).padStart(2,"0"),ss=String(seconds%60).padStart(2,"0");return <div className="test-screen"><div className="test-top"><div><span className="eyebrow">{test.kind} • {test.level}</span><h2>{test.topic==="Mixed"?"Mixed practice":test.topic}</h2></div><div className="timer"><Clock3 size={17}/>{mm}:{ss}</div></div><div className="test-progress"><span style={{width:`${(index+1)/test.questions.length*100}%`}}/></div><div className="test-layout"><div className="question-panel"><div className="question-meta"><span>QUESTION {index+1} OF {test.questions.length}</span><span>{q.subject} • {q.topic}</span></div><h3>{q.question}</h3><div className="options">{q.options.map((o,i)=><button className={`option ${answers[index]===i?"selected":""}`} onClick={()=>setAnswers({...answers,[index]:i})}><span>{String.fromCharCode(65+i)}</span>{o}</button>)}</div><div className="question-actions"><button className="outline-btn" onClick={()=>setAnswers({...answers,[index]:undefined})}>Clear response</button><div><button className="outline-btn" disabled={index===0} onClick={()=>setIndex(index-1)}>Previous</button><button className="primary-btn" onClick={()=>index===test.questions.length-1?submit():setIndex(index+1)}>{index===test.questions.length-1?"Submit test":"Save & next"}</button></div></div></div><div className="question-palette"><b>Question palette</b><div className="palette-grid">{test.questions.map((_,i)=><button className={`${i===index?"current":""} ${answers[i]!==undefined?"answered":""}`} onClick={()=>setIndex(i)}>{i+1}</button>)}</div><div className="palette-legend"><span>Answered</span><span>Not answered</span></div><button className="submit-btn" onClick={submit}>Submit examination</button><small>+2 correct • −0.5 incorrect • 0 unattempted (starter scoring profile; configure to match the current official notice).</small></div></div></div>}
function Results({result,onAgain,onReports}){return <><PageTitle eyebrow="TEST COMPLETED" title="Your result is ready" sub="Review your performance and turn every mistake into a learning opportunity."/><div className="result-hero"><div><span className="eyebrow">YOUR SCORE</span><strong>{result.marks}</strong><span>out of {result.total*2} marks (starter scoring)</span></div><div className="result-ring"><b>{fmt(result.accuracy)}</b><span>Accuracy</span></div></div><div className="stats-grid"><StatCard label="Correct" value={result.correct} sub="Right answers" icon={CheckCircle2} tone="green"/><StatCard label="Incorrect" value={result.wrong} sub="Added to mistake review" icon={AlertTriangle} tone="pink"/><StatCard label="Unattempted" value={result.unattempted} sub="Questions left blank" icon={Circle}/><StatCard label="Time used" value={`${Math.floor(result.durationSeconds/60)}m ${result.durationSeconds%60}s`} sub="Session duration" icon={Clock3} tone="amber"/></div><div className="panel"><h3>What next?</h3><p className="muted-text">Your result is saved. Review incorrect answers in your Mistake Book as that feature is expanded with the question review module.</p><div className="button-row"><button className="primary-btn" onClick={onAgain}>Practise again</button><button className="outline-btn" onClick={onReports}>View reports</button></div></div></>}
function SettingsPage({user,profile,save}){const [goal,setGoal]=useState(profile.dailyGoal||60);const [target,setTarget]=useState(profile.targetPost||"ASO – CSS / MEA");return <><PageTitle eyebrow="PERSONALISE YOUR WORKSPACE" title="Settings & goals" sub="Your account is restricted to the authorised Google email configured by you."/><div className="panel settings-panel"><div className="settings-row"><div><b>Signed-in account</b><span>{user.email}</span></div><ShieldCheck className="success"/></div><div className="settings-row"><div><b>Daily study target</b><span>Minutes of focused preparation</span></div><input type="number" min="15" max="600" value={goal} onChange={e=>setGoal(Number(e.target.value))}/></div><div className="settings-row"><div><b>Target post</b><span>Your preparation goal</span></div><select value={target} onChange={e=>setTarget(e.target.value)}><option>ASO – CSS / MEA</option><option>Other SSC CGL post</option><option>Explore all posts</option></select></div><button className="primary-btn" onClick={()=>save({dailyGoal:goal,targetPost:target})}>Save preferences</button><div className="warning-note"><AlertTriangle size={17}/><span>Never publish your OpenAI API key or Firebase service-account credentials. Do not remove Firestore owner-only rules.</span></div></div></>}
createRoot(document.getElementById("root")).render(<App/>);