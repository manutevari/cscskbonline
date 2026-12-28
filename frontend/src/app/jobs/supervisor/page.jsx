"use client";

import { useCallback, useEffect, useState } from "react";

const nodes = [
  ["Source Discovery", "source_discovery", "Official source monitoring"],
  ["Document Ingestion", "document_ingestion", "Download and fingerprint notices"],
  ["RAG Date Extraction", "rag_extraction", "Extract dates, eligibility, fees, URLs"],
  ["Evidence & URL Validation", "verification", "Validate official source and evidence"],
  ["Revision & Status Engine", "revision", "Detect changed, postponed, cancelled dates"],
  ["Durable Persistence", "database_persistence", "Controlled writes with history"],
];
const palette = { bg:"#f4f7fb", navy:"#17365f", ink:"#1d2d44", muted:"#718096", line:"#dbe4ef", green:"#16865b", amber:"#b7791f", red:"#b42318" };

export default function RecruitmentSupervisorPage() {
  const [health,setHealth] = useState(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [lastSync,setLastSync] = useState(null);
  const [history,setHistory] = useState([]);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/recruitment/supervisor/health",{cache:"no-store"});
      const payload = await response.json();
      setHealth(payload);
      setLastSync(new Date());
      if (!response.ok) setError(payload.errorDetail || payload.message || `Supervisor probe failed (HTTP ${response.status}).`);
      setHistory(prev => [{at:new Date().toISOString(),status:response.ok && payload.healthy ? "healthy" : "needs_intervention",kind:payload.kind||"unknown",detail:payload.errorDetail||payload.message||"Read-only health probe completed."},...prev].slice(0,8));
    } catch(e) {
      const msg=e instanceof Error?e.message:"Unable to reach supervisor endpoint.";
      setError(msg); setHealth({healthy:false,state:"unreachable",kind:"transient",recommendedAction:"Check that the Next.js server is running and the API route is reachable."});
      setHistory(prev=>[{at:new Date().toISOString(),status:"unreachable",kind:"transient",detail:msg},...prev].slice(0,8));
    } finally { setLoading(false); }
  },[]);

  useEffect(()=>{refresh();const timer=setInterval(refresh,5*60*1000);return ()=>clearInterval(timer);},[refresh]);

  const healthy=health?.healthy===true;
  const status=healthy?"Healthy":health?.state==="retry_exhausted"?"Retry exhausted":health?.state==="unreachable"?"Unreachable":"Needs intervention";
  const badgeColor=healthy?palette.green:health?.kind==="transient"?palette.amber:palette.red;
  const cards=[
    ["Agent Health",healthy?"1 / 1 healthy":"0 / 1 healthy",healthy?"Read-only Supabase probe succeeded":"Recovery diagnosis needed"],
    ["Workflow Nodes", "6 stages defined", "Node-level execution telemetry not connected yet"],
    ["Pending Review", "Live count unavailable", "No fabricated or hardcoded record counts"],
    ["Revision Alerts", "Live count unavailable", "History source not wired into this panel"],
  ];
  return <main style={{minHeight:"100vh",background:palette.bg,color:palette.ink,fontFamily:"Inter,system-ui,Arial,sans-serif",padding:"clamp(12px,2.5vw,30px)"}}>
    <div style={{maxWidth:1500,margin:"0 auto"}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap",background:"#24364b",color:"white",borderRadius:"14px 14px 0 0",padding:"18px 22px"}}>
        <div><div style={{fontWeight:850,fontSize:20}}>CSCSKB Online · Recruitment Analyst</div><div style={{fontSize:12,color:"#c4d2e3",marginTop:5}}>LangGraph Supervisor & Recovery Console</div></div>
        <button onClick={refresh} disabled={loading} style={{border:0,borderRadius:9,padding:"11px 15px",fontWeight:800,color:palette.navy,background:"#e5efff",cursor:loading?"wait":"pointer"}}>{loading?"Checking…":"↻ Refresh Now"}</button>
      </header>
      <nav style={{display:"flex",gap:18,flexWrap:"wrap",alignItems:"center",background:"white",border:"1px solid "+palette.line,padding:"12px 18px",fontSize:12,fontWeight:750}}>
        <a href="/jobs" style={{color:palette.navy,textDecoration:"none"}}>▦ Dashboard</a><span style={{color:palette.navy,borderBottom:"2px solid #2563eb",paddingBottom:8}}>◎ LangGraph Supervisor</span><span>▣ Source Monitor</span><span>▤ Evidence Review</span><span>◷ Revision History</span>
        <span style={{marginLeft:"auto",color:badgeColor}}>● Health Status ({status} · 5m Poll)</span>
        <span style={{color:palette.muted}}>Last synced: {lastSync?lastSync.toLocaleString():"—"}</span>
      </nav>
      <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,margin:"16px 0"}}>
        {cards.map(([title,value,detail])=><article key={title} style={{background:"white",border:"1px solid "+palette.line,borderRadius:12,padding:16,boxShadow:"0 2px 8px #10233b08"}}><div style={{fontSize:12,color:palette.muted,fontWeight:800}}>{title}</div><div style={{fontSize:19,fontWeight:900,margin:"7px 0",color:title==="Agent Health"?badgeColor:palette.ink}}>{value}</div><div style={{fontSize:11,color:palette.muted}}>{detail}</div></article>)}
      </section>
      <section style={{background:"white",border:"1px solid "+palette.line,borderRadius:14,overflow:"hidden",marginBottom:16}}>
        <div style={{padding:"18px 20px",borderBottom:"1px solid "+palette.line}}><div style={{fontSize:10,color:palette.muted,fontWeight:900,letterSpacing:".08em"}}>WORKFLOW ORCHESTRATION VIEW</div><h2 style={{margin:"5px 0 0",fontSize:19}}>LangGraph Orchestrator & Supervisor</h2></div>
        <div style={{padding:18,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10}}>
          {nodes.map(([name,key,desc],i)=><div key={key} style={{border:"1px solid "+palette.line,borderRadius:10,padding:13,position:"relative",background:i===5?"#f1f6ff":"#fbfdff"}}>
            <div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{color:healthy?palette.green:palette.amber,fontSize:18}}>●</span><strong style={{fontSize:12}}>{name}</strong></div>
            <div style={{fontSize:10,color:palette.muted,marginTop:8}}>{desc}</div>
            <div style={{fontSize:10,fontWeight:850,color:i===5?palette.navy:palette.muted,marginTop:9}}>{i===5?(healthy?"Probe active":"Needs intervention"):"Defined · telemetry pending"}</div>
          </div>)}
        </div>
        <div style={{margin:"0 18px 18px",padding:12,background:"#f7f9fc",border:"1px solid "+palette.line,borderRadius:8,fontSize:11,color:palette.muted}}><strong>Supervisor decision:</strong> {health?.langGraphDiagnosis||health?.message||"Waiting for health probe."} <br/><strong>Recovery policy:</strong> {health?.retryPolicy||"—"} · <strong>Writes allowed:</strong> {health?.writesAllowed===true?"Yes":"No"} · <strong>HTTP:</strong> {health?.httpStatus??(healthy?200:"—")}</div>
      </section>
      <section style={{background:"white",border:"1px solid "+palette.line,borderRadius:14,overflow:"hidden",marginBottom:16}}>
        <div style={{padding:18,borderBottom:"1px solid "+palette.line}}><h2 style={{margin:0,fontSize:18}}>Recovery & Intervention</h2><p style={{fontSize:12,color:palette.muted,margin:"6px 0 0"}}>Read-only diagnostics; schema changes and access-control changes remain approval-gated.</p></div>
        {error?<div role="alert" style={{margin:16,padding:14,border:"1px solid #fecaca",borderRadius:9,background:"#fff1f2",color:"#991b1b",fontSize:12,overflowWrap:"anywhere"}}><strong>{status} · {health?.kind||"unknown"}</strong><p>{error}</p><strong>Recommended action:</strong> {health?.recommendedAction||"Inspect the API response and logs; no automatic database modification was performed."}</div>:<div style={{margin:16,padding:14,border:"1px solid #bbf7d0",borderRadius:9,background:"#f0fdf4",color:"#166534",fontSize:12}}>{health?.message||"Health check is running."}</div>}
        <div style={{padding:"0 16px 16px",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:10}}>
          {[["HTTP 400 / schema mismatch","No retry on deterministic bad query. Inspect requested projections and live schema; migration needs human approval."],["HTTP 401 / 403","Check server credential, grants, and RLS. The supervisor will not disable access controls."],["Transient network / 5xx","Bounded retries only; report retry exhaustion and preserve the failure detail."],["Malformed API payload","Validate endpoint contract; reject malformed results rather than synthesizing recruitment entries."]].map(([title,detail])=><div key={title} style={{background:"#f8fafc",border:"1px solid "+palette.line,borderRadius:8,padding:12}}><strong style={{fontSize:12}}>{title}</strong><div style={{fontSize:11,color:palette.muted,marginTop:6,lineHeight:1.5}}>{detail}</div></div>)}
        </div>
      </section>
      <section style={{background:"white",border:"1px solid "+palette.line,borderRadius:14,overflow:"hidden"}}>
        <div style={{padding:18,borderBottom:"1px solid "+palette.line}}><h2 style={{margin:0,fontSize:18}}>Agent Activity Log</h2><div style={{fontSize:12,color:palette.muted,marginTop:5}}>Recent browser-session health probes. Durable audit logging is not yet connected.</div></div>
        <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12,minWidth:540}}><thead><tr style={{background:palette.navy,color:"white"}}>{["Time","Status","Failure kind","Finding"].map(h=><th key={h} style={{padding:11,textAlign:"left"}}>{h}</th>)}</tr></thead><tbody>{history.map((item,i)=><tr key={item.at+i} style={{borderBottom:"1px solid "+palette.line}}><td style={{padding:11,whiteSpace:"nowrap"}}>{new Date(item.at).toLocaleTimeString()}</td><td style={{padding:11,color:item.status==="healthy"?palette.green:palette.red,fontWeight:800}}>{item.status}</td><td style={{padding:11}}>{item.kind}</td><td style={{padding:11}}>{item.detail}</td></tr>)}{history.length===0&&<tr><td colSpan={4} style={{padding:20,color:palette.muted}}>No health probe results yet.</td></tr>}</tbody></table></div>
      </section>
      <footer style={{fontSize:11,color:palette.muted,padding:14,textAlign:"center"}}>Local dashboard · 5-minute polling · No production deployment · No fabricated recruitment records</footer>
    </div>
  </main>;
}
