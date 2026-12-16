"use client";
import { useEffect, useMemo, useState } from "react";

const rowsAll = [
{exam:"SSC CGL",cat:"SSC",age:"18–32",fee:"UR/OBC/EWS ₹100 · SC/ST/PwBD/Women exempt",qual:"Graduate",url:"https://ssc.gov.in/"},
{exam:"SSC CHSL",cat:"SSC",age:"18–27",fee:"₹100 · exemptions as notified",qual:"12th",url:"https://ssc.gov.in/"},
{exam:"SSC MTS / Havaldar",cat:"SSC",age:"18–25 / 18–27",fee:"₹100 · exemptions as notified",qual:"10th",url:"https://ssc.gov.in/"},
{exam:"SSC GD Constable",cat:"SSC",age:"18–23",fee:"₹100 · exemptions as notified",qual:"10th",url:"https://ssc.gov.in/"},
{exam:"SSC CPO",cat:"SSC",age:"20–25",fee:"₹100 · exemptions as notified",qual:"Graduate",url:"https://ssc.gov.in/"},
{exam:"SSC Stenographer",cat:"SSC",age:"Notice-based",fee:"See notice",qual:"12th + skill test",url:"https://ssc.gov.in/"},
{exam:"RRB NTPC",cat:"Railway",age:"Notice-based",fee:"Category-wise; see notice",qual:"12th / Graduate by post",url:"https://www.rrbapply.gov.in/"},
{exam:"RRB Group D",cat:"Railway",age:"Notice-based",fee:"Category-wise; see notice",qual:"10th / ITI",url:"https://www.rrbapply.gov.in/"},
{exam:"RRB ALP",cat:"Railway",age:"Notice-based",fee:"Category-wise; see notice",qual:"As specified in ALP notification",url:"https://www.rrbapply.gov.in/"},
{exam:"RRB Technician",cat:"Railway",age:"Notice-based",fee:"Category-wise; see notice",qual:"Post/grade-specific; see notification",url:"https://www.rrbapply.gov.in/"},
{exam:"SBI Probationary Officer (PO)",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official PO notification",url:"https://sbi.co.in/web/careers"},
{exam:"SBI Junior Associate (Clerk)",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official Junior Associate notification",url:"https://sbi.co.in/web/careers"},
{exam:"IBPS PO",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official PO notification",url:"https://www.ibps.in/"},
{exam:"IBPS Customer Service Associate (Clerk)",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official CSA notification",url:"https://www.ibps.in/"},
{exam:"RBI Assistant",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official Assistant notification",url:"https://www.rbi.org.in/"},
{exam:"RBI Grade B Officer",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official Grade B notification",url:"https://www.rbi.org.in/"},
{exam:"LIC Assistant Administrative Officer (AAO)",cat:"Insurance",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official AAO notification",url:"https://licindia.in/"},
{exam:"LIC Assistant",cat:"Insurance",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official Assistant notification",url:"https://licindia.in/"},
{exam:"UPPSC PCS",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"Graduate",url:"https://uppsc.up.nic.in/"},
{exam:"UPSSSC PET",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"As notified",url:"https://upsssc.gov.in/"},
{exam:"UPSSSC Lekhpal",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official Lekhpal notification",url:"https://upsssc.gov.in/"},
{exam:"UPSSSC Junior Assistant",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official Junior Assistant notification",url:"https://upsssc.gov.in/"},
{exam:"UP Police Constable",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official Constable notification",url:"https://uppbpb.gov.in/"},
{exam:"UP Police Sub-Inspector (SI)",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"See official SI notification",url:"https://uppbpb.gov.in/"},
{exam:"CTET",cat:"Teaching",age:"Verify notice",fee:"Category-wise; see notice",qual:"Teacher qualification",url:"https://ctet.nic.in/"},
{exam:"SuperTET / UPESSC Assistant Teacher (Urban)",cat:"Teaching",age:"Notice-based",fee:"Category-wise; see official notice",qual:"As notified in recruitment advertisement",url:"https://upessc.up.gov.in/"},
{exam:"UPESSC TGT Recruitment 2026 (Advt. 07/2026)",cat:"Teaching",age:"See official notification",fee:"See official notification",qual:"Subject-wise eligibility; verify notice",notificationStatus:"Released · verify PDF link",citySlipStatus:"Released · 12 Dec 2026",citySlipUrl:"https://upessc.up.gov.in/",admit:"Awaited",admitStatus:"Awaited",examDate:"23–24 Dec 2026",result:"Not announced",sourceUrl:"https://upessc.up.gov.in/",url:"https://upessc.up.gov.in/"},
{exam:"UPESSC PGT Recruitment 2026 (Advt. 06/2026)",cat:"Teaching",age:"See official notification",fee:"See official notification",qual:"Postgraduate subject-wise eligibility; verify notice",notificationStatus:"Released",citySlipStatus:"Released · 3 Dec 2026",admit:"Released · 12 Dec 2026",admitStatus:"Released",admitCardUrl:"https://apply.upessc.org/",examDate:"15–16 Dec 2026",result:"Awaited",sourceUrl:"https://upessc.up.gov.in/",url:"https://upessc.up.gov.in/"},
{exam:"UPTET / State TET",cat:"Teaching",age:"Notice-based",fee:"Category-wise; see notice",qual:"D.El.Ed / B.Ed etc.",url:"https://updeled.gov.in/"},
{exam:"PRT Teacher Recruitment",cat:"Teaching",age:"Recruitment-specific",fee:"Category-wise; see notice",qual:"Relevant degree + teacher qualification; see notice",url:"https://www.cbse.gov.in/"},
{exam:"TGT Teacher Recruitment",cat:"Teaching",age:"Recruitment-specific",fee:"Category-wise; see notice",qual:"Relevant degree + teacher qualification; see notice",url:"https://www.cbse.gov.in/"},
{exam:"PGT Teacher Recruitment",cat:"Teaching",age:"Recruitment-specific",fee:"Category-wise; see notice",qual:"Relevant postgraduate degree + teacher qualification; see notice",url:"https://www.cbse.gov.in/"},
{exam:"Army Agniveer Recruitment",cat:"Defence",age:"Entry-specific",fee:"See notice",qual:"Entry-specific; see official notification",url:"https://joinindianarmy.nic.in/"},
{exam:"Indian Army TES Entry",cat:"Defence",age:"Entry-specific",fee:"See notice",qual:"10+2 PCM and other criteria; see official notification",url:"https://joinindianarmy.nic.in/"},
{exam:"Navy / Agniveer",cat:"Defence",age:"Entry-specific",fee:"See notice",qual:"Entry-specific",url:"https://joinindiannavy.gov.in/"},
{exam:"Air Force / Agniveer Vayu",cat:"Defence",age:"Entry-specific",fee:"See notice",qual:"Entry-specific",url:"https://agnipathvayu.cdac.in/"},
{exam:"UPSC NDA / NA",cat:"Defence",age:"Entry-specific",fee:"Exemptions as notified",qual:"See official NDA/NA notification",url:"https://upsc.gov.in/"},
{exam:"UPSC CDS",cat:"Defence",age:"Entry-specific",fee:"Exemptions as notified",qual:"See official CDS notification",url:"https://upsc.gov.in/"},
{exam:"NEET (UG)",cat:"Entrance",age:"Exam-specific",fee:"Category-wise; see notice",qual:"See official NEET information bulletin",url:"https://nta.ac.in/"},
{exam:"JEE (Main)",cat:"Entrance",age:"Exam-specific",fee:"Category-wise; see notice",qual:"See official JEE Main information bulletin",url:"https://nta.ac.in/"},
{exam:"CUET (UG)",cat:"Entrance",age:"Exam-specific",fee:"Category-wise; see notice",qual:"See official CUET information bulletin",url:"https://nta.ac.in/"},
{exam:"NVS Recruitment",cat:"Entrance",age:"Post-specific",fee:"See official recruitment notice",qual:"Post-specific; see notification",url:"https://navodaya.gov.in/"},
{exam:"JNVST Admission",cat:"Entrance",age:"Class-specific",fee:"See admission prospectus",qual:"Class-specific; see prospectus",url:"https://navodaya.gov.in/"},
{exam:"UP Board Exams",cat:"School",age:"Student-specific",fee:"Board-specific",qual:"Class-specific",url:"https://upmsp.edu.in/"},
{exam:"CBSE Board Exams",cat:"School",age:"Student-specific",fee:"Board-specific",qual:"Class-specific",url:"https://www.cbse.gov.in/"},
{exam:"ICSE Board Examination",cat:"School",age:"Student-specific",fee:"CISCE-specific",qual:"Class 10; see official regulations",url:"https://cisce.org/"},
{exam:"ISC Board Examination",cat:"School",age:"Student-specific",fee:"CISCE-specific",qual:"Class 12; see official regulations",url:"https://cisce.org/"},
{exam:"NIELIT CCC",cat:"Computer",age:"Exam-specific",fee:"See official CCC notice",qual:"See official CCC syllabus/notice",url:"https://www.nielit.gov.in/"},
{exam:"MP CPCT",cat:"Computer",age:"Exam-specific",fee:"See official CPCT notice",qual:"See official CPCT notice",url:"https://cpct.mp.gov.in/"},
{exam:"RSCIT",cat:"Computer",age:"Exam-specific",fee:"See official RSCIT notice",qual:"See official RSCIT notice",url:"https://rkcl.in/"},
{exam:"Allahabad High Court Recruitment",cat:"Courts",age:"Post-specific",fee:"Category-wise; see notice",qual:"Post-specific; see advertisement",url:"https://www.allahabadhighcourt.in/"},
{exam:"District Court Recruitment",cat:"Courts",age:"District/post-specific",fee:"Category-wise; see notice",qual:"Post-specific; see advertisement",url:"https://ecourts.gov.in/"},
];
const rowsOld = [
{exam:"SSC CGL — Previous cycles",cat:"SSC",age:"Cycle-specific",fee:"Historical notice",qual:"Graduate",url:"https://ssc.gov.in/"},
{exam:"SSC CHSL — Previous cycles",cat:"SSC",age:"Cycle-specific",fee:"Historical notice",qual:"12th",url:"https://ssc.gov.in/"},
{exam:"SSC MTS — Previous cycles",cat:"SSC",age:"Cycle-specific",fee:"Historical notice",qual:"10th",url:"https://ssc.gov.in/"},
{exam:"RRB NTPC — Previous cycles",cat:"Railway",age:"Cycle-specific",fee:"Historical notice",qual:"12th / Graduate",url:"https://www.rrbapply.gov.in/"},
{exam:"UP Police — Previous recruitment",cat:"UP",age:"Cycle-specific",fee:"Historical notice",qual:"Post-specific",url:"https://uppbpb.gov.in/"},
{exam:"UPSSSC — Previous recruitments",cat:"UP",age:"Cycle-specific",fee:"Historical notice",qual:"Post-specific",url:"https://upsssc.gov.in/"},
{exam:"CTET — Previous sessions",cat:"Teaching",age:"Session-specific",fee:"Historical notice",qual:"Teacher qualification",url:"https://ctet.nic.in/"},
{exam:"UPTET — Previous sessions",cat:"Teaching",age:"Session-specific",fee:"Historical notice",qual:"Teacher qualification",url:"https://updeled.gov.in/"},
];
const cats=["All Categories","SSC","Railway","Banking","Insurance","UP","Teaching","Defence","Entrance","School","Computer","Courts"];
const EXAM_KEY_BY_NAME = {
 "SSC CGL":"ssc-cgl","SSC CHSL":"ssc-chsl","SSC MTS / Havaldar":"ssc-mts","SSC GD Constable":"ssc-gd","SSC CPO":"ssc-cpo","SSC Stenographer":"ssc-steno",
 "RRB NTPC":"rrb-ntpc","RRB Group D":"rrb-group-d","RRB ALP":"rrb-alp","RRB Technician":"rrb-technician",
 "SBI Probationary Officer (PO)":"sbi-po","SBI Junior Associate (Clerk)":"sbi-clerk","IBPS PO":"ibps-po","IBPS Customer Service Associate (Clerk)":"ibps-csa",
 "RBI Assistant":"rbi-assistant","RBI Grade B Officer":"rbi-grade-b","LIC Assistant Administrative Officer (AAO)":"lic-aao","LIC Assistant":"lic-assistant",
 "UPPSC PCS":"uppsc-pcs","UPSSSC PET":"upsssc-pet","UPSSSC Lekhpal":"upsssc-lekhpal","UPSSSC Junior Assistant":"upsssc-junior-assistant",
 "UP Police Constable":"up-police-constable","UP Police Sub-Inspector (SI)":"up-police-si","CTET":"ctet",
 "SuperTET / UPESSC Assistant Teacher (Urban)":"super-tet-upessc-assistant-teacher","UPESSC TGT Recruitment 2026 (Advt. 07/2026)":"upessc-tgt-07-2026",
 "UPTET / State TET":"uptet","PRT Teacher Recruitment":"teacher-prt","TGT Teacher Recruitment":"teacher-tgt","PGT Teacher Recruitment":"teacher-pgt","Army Agniveer Recruitment":"army-agniveer","Indian Army TES Entry":"army-tes",
 "Navy / Agniveer":"navy-agniveer","Air Force / Agniveer Vayu":"airforce-agniveer","UPSC NDA / NA":"upsc-nda","UPSC CDS":"upsc-cds",
 "NEET (UG)":"neet-ug","JEE (Main)":"jee-main","CUET (UG)":"cuet-ug","NVS Recruitment":"nvs-recruitment","JNVST Admission":"jnvst",
 "UP Board Exams":"up-board","CBSE Board Exams":"cbse-board","ICSE Board Examination":"icse","ISC Board Examination":"isc",
 "NIELIT CCC":"nielit-ccc","MP CPCT":"mp-cpct","RSCIT":"rscit","Allahabad High Court Recruitment":"allahabad-high-court","District Court Recruitment":"district-court"
};
const blank="—";

export default function JobsExamDashboard(){
 const [section,setSection]=useState("All"),[sectionFilters,setSectionFilters]=useState({All:{category:"All Categories",search:""},Old:{category:"All Categories",search:""}}),[selected,setSelected]=useState("");
 const [columnFilters,setColumnFilters]=useState({});
 const [sortBy,setSortBy]=useState("");
 const [sortDirection,setSortDirection]=useState("asc");
 const [pageSize,setPageSize]=useState("10");
 const [currentPage,setCurrentPage]=useState(1);
 const setColumnFilter=(key,value)=>{setColumnFilters(previous=>({...previous,[section]:{...(previous[section]||{}),[key]:value}}));setCurrentPage(1);};
 const activeColumnFilters=columnFilters[section]||{};
 const fieldValue=(row,key)=>String(row[key]??"").trim();
 const semanticOptions = {
   start:["Announced","Not Announced","Not verified"],
   last:["Announced","Not Announced","Not verified"],
   correction:["Announced","Not Announced","Not verified"],
   examDate:["Announced","Not Announced","Not verified"],
   admitStatus:["Announced","Awaited","Not Announced","Not verified"],
   result:["Announced","Awaited","Not Announced","Not verified"],
   notificationStatus:["Released","Awaited","Not Announced","Not verified"],
   citySlipStatus:["Released","Awaited","Not Announced","Not verified"],
 };
 const filterOptions=(key)=>[...new Set([...(semanticOptions[key]||[]),...base.map(row=>fieldValue(row,key)).filter(Boolean)])].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const matchesColumnFilter=(row,key,value)=>{
   if(!value) return true;
   const raw=fieldValue(row,key);
   const dateKeys=["start","last","correction","examDate"];
   if(value==="Announced") return dateKeys.includes(key) ? Boolean(raw && !/not announced|not verified/i.test(raw)) : /released|announced|declared/i.test(raw) || Boolean(key==="admitStatus" && row.admit) || Boolean(key==="result" && row.resultDate);
   if(value==="Not Announced") return /not announced/i.test(raw);
   if(value==="Not verified") return !raw || /not verified/i.test(raw);
   if(value==="Awaited") return /awaited|pending/i.test(raw);
   if(value==="Released") return /released/i.test(raw);
   return raw===value;
 };
 const currentFilter=sectionFilters[section]||{category:"All Categories",search:""};
 const updateSectionFilter=(key,value)=>{setSectionFilters(previous=>({...previous,[section]:{...previous[section], [key]:value}}));setCurrentPage(1);};
 const [verifiedDates,setVerifiedDates]=useState({});
 const [refreshNonce,setRefreshNonce]=useState(0);
 const [feedState,setFeedState]=useState({loading:false,updatedAt:null,status:"",error:""});
 useEffect(()=>{
   let active=true;
   const loadVerifiedDates=async()=>{
     if(active) setFeedState(previous=>({...previous,loading:true,error:""}));
     try{
       const response=await fetch("/api/recruitment/verified-dates",{cache:"no-store"});
       if(!response.ok) throw new Error("Feed request failed ("+response.status+")");
       const payload=await response.json();
       if(!active || !Array.isArray(payload.records)) throw new Error("Feed response did not contain records.");
       const next={};
       for(const record of payload.records){
         if(!record || typeof record.exam!=="string" || !record.fields || typeof record.fields!=="object") continue;
         if(typeof record.examKey==="string" && record.examKey) next[record.examKey]=record.fields;
         next[record.exam]=record.fields;
       }
       setVerifiedDates(next);
       setFeedState({loading:false,updatedAt:payload.updatedAt||new Date().toISOString(),status:payload.status||"ok",error:""});
     }catch(error){
       if(active) setFeedState(previous=>({...previous,loading:false,error:error instanceof Error?error.message:"Unable to refresh verified dates."}));
     }
   };
   loadVerifiedDates();
   const timer=setInterval(loadVerifiedDates,24*60*60*1000);
   return ()=>{active=false;clearInterval(timer);};
 },[refreshNonce]);
 const base=section==="Old"?rowsOld:rowsAll;
 const filtered=useMemo(()=>{
   const records=base.map(r=>({...r,examKey:EXAM_KEY_BY_NAME[r.exam]||null,...(verifiedDates[EXAM_KEY_BY_NAME[r.exam]]||verifiedDates[r.exam]||{})})).filter(r=>(currentFilter.category==="All Categories"||r.cat===currentFilter.category)&&(!currentFilter.search.trim()||(r.exam+" "+r.cat+" "+r.qual).toLowerCase().includes(currentFilter.search.trim().toLowerCase()))&&Object.entries(activeColumnFilters).every(([key,value])=>matchesColumnFilter(r,key,value)));
   if(sortBy) records.sort((a,b)=>fieldValue(a,sortBy).localeCompare(fieldValue(b,sortBy),undefined,{numeric:true,sensitivity:"base"})*(sortDirection==="asc"?1:-1));
   return records;
 },[base,currentFilter.category,currentFilter.search,verifiedDates,activeColumnFilters,sortBy,sortDirection]);
 const totalPages=pageSize==="All"?1:Math.max(1,Math.ceil(filtered.length/Number(pageSize)));
 const safePage=Math.min(currentPage,totalPages);
 const pageRows=pageSize==="All"?filtered:filtered.slice((safePage-1)*Number(pageSize),safePage*Number(pageSize));
 const firstEntry=filtered.length===0?0:pageSize==="All"?1:(safePage-1)*Number(pageSize)+1;
 const lastEntry=pageSize==="All"?filtered.length:Math.min(safePage*Number(pageSize),filtered.length);
 const pageNumbers=Array.from({length:totalPages},(_,i)=>i+1);
 const item=filtered.find(r=>r.exam===selected);
 return <main className="exam-register"><style>{`
 .exam-register{min-height:100vh;background:linear-gradient(135deg,#101827,#1d3048);padding:clamp(12px,2.5vw,30px);font-family:var(--font-devanagari),var(--font-outfit),system-ui,sans-serif;color:#14233b}.wrap{max-width:1600px;margin:auto}.head{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap;color:#f8fafc;margin-bottom:18px}.brand{font-size:13px;font-weight:900;letter-spacing:.14em;color:#cbd5e1}.brand small{display:block;font-size:11px;letter-spacing:.05em;font-weight:500;color:#94a3b8;margin-top:5px}.title{font-size:clamp(25px,3vw,36px);font-weight:900;letter-spacing:-.04em;margin:5px 0}.subtitle{color:#aebed2;font-size:13px}.refresh-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}.refresh-btn{border:1px solid #8fb5e4;border-radius:9px;background:#e7f0ff;color:#17365f;padding:9px 14px;font-size:12px;font-weight:900;cursor:pointer}.refresh-btn:disabled{opacity:.6;cursor:wait}.refresh-status{font-size:11px;color:#cbd5e1}.card{background:#f8fafc;border:1px solid #d9e2ed;border-radius:16px;overflow:hidden;box-shadow:0 18px 50px #0002}.toolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:16px;border-bottom:1px solid #dce4ee;background:white}.table-toolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;background:#f8fafc;border-bottom:1px solid #dce4ee}.tabs{display:flex;padding:4px;background:#edf2f7;border-radius:10px;gap:4px}.tabs button{border:0;border-radius:8px;padding:9px 18px;font-weight:800;color:#52657d;background:transparent;cursor:pointer}.tabs button.active{background:#17365f;color:white}.search{flex:1;min-width:180px;border:1px solid #d5deea;border-radius:9px;padding:10px 12px;font-size:14px}.select{border:1px solid #d5deea;border-radius:9px;padding:10px 12px;background:white;color:#1e344f;font-size:13px}.count{font-size:12px;font-weight:800;color:#64748b;margin-left:auto;white-space:nowrap}.pagination{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 16px;background:#fff;border-top:1px solid #e6ebf2}.page-controls{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.page-btn{border:1px solid #d5deea;background:#fff;color:#23415f;border-radius:7px;padding:7px 10px;font-size:12px;font-weight:800;cursor:pointer}.page-btn.active{background:#17365f;color:#fff;border-color:#17365f}.page-btn:disabled{opacity:.4;cursor:not-allowed}.page-size{border:1px solid #d5deea;border-radius:7px;background:#fff;padding:7px 9px;color:#23415f;font-size:12px}.scroll{overflow:auto;max-height:calc(100vh - 255px);min-height:350px}.table{border-collapse:separate;border-spacing:0;width:100%;min-width:1740px;font-size:13px;background:white}.table th{position:sticky;top:0;z-index:2;background:#17365f;color:white;text-align:left;padding:8px 10px;font-size:12px;white-space:nowrap}.th-label{display:flex;align-items:center;gap:5px}.th-sort{border:0;background:transparent;color:inherit;font:inherit;font-weight:800;padding:3px 0;cursor:pointer}.th-filter{display:block;width:100%;max-width:155px;margin-top:6px;border:1px solid #9fb3ca;border-radius:6px;padding:5px;background:#fff;color:#1e344f;font-size:11px}.table td{padding:12px;border-bottom:1px solid #e8edf3;vertical-align:top;color:#33465f;line-height:1.45}.table tbody tr:nth-child(even){background:#f7f9fc}.table tbody tr:hover,.table tbody tr.selected{background:#edf5ff}.name{border:0;background:none;padding:0;color:#164a91;font-weight:900;font-size:14px;text-align:left;cursor:pointer}.name.active-notice{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px}.status-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:#94a3b8}.status-dot.green{background:#16a34a}.status-dot.yellow{background:#eab308}.status-dot.grey{background:#94a3b8}.status-link{display:inline-block;margin-top:5px;color:#1452a1;font-weight:800;text-decoration:underline}.status-stack{min-width:145px}.sub{font-size:10px;color:#8090a5;margin-top:4px}.fee{min-width:220px;max-width:270px}.pill{display:inline-block;border-radius:999px;padding:5px 8px;font-size:10px;font-weight:800;background:#edf1f6;color:#66758a;white-space:nowrap}.link{display:inline-block;background:#e7f0ff;color:#1452a1;border:1px solid #cbdfff;padding:7px 9px;border-radius:7px;text-decoration:none;font-weight:800;white-space:nowrap}.empty{text-align:center!important;padding:45px!important;color:#718096!important}.detail{padding:16px;background:#eef5ff;border-top:1px solid #d7e5f8;display:flex;gap:18px;justify-content:space-between;align-items:center;flex-wrap:wrap}.detail strong{display:block;color:#183c69;margin-bottom:5px}.detail p{margin:0;color:#5c6f87;font-size:12px;line-height:1.5}.note{padding:12px 16px;color:#738298;font-size:11px;background:#f8fafc;border-top:1px solid #e6ebf2}@media(max-width:650px){.toolbar{align-items:stretch}.tabs{width:100%}.tabs button{flex:1}.search,.select{width:100%}.count{margin-left:0}.scroll{max-height:70vh}}`}</style>
 <div className="wrap"><header className="head"><div><div className="brand">CSC SKB ONLINE <small>CAREER DESK · JOBS & EXAMS</small></div><h1 className="title">Exam Register</h1><div className="subtitle">भर्ती और परीक्षाओं की साफ़ spreadsheet-style सूची</div><div className="refresh-tools"><button className="refresh-btn" type="button" onClick={()=>setRefreshNonce(value=>value+1)} disabled={feedState.loading}>{feedState.loading?"Refreshing…":"↻ Refresh data"}</button><span className="refresh-status">{feedState.error?"Feed error: "+feedState.error:feedState.updatedAt?"Last checked: "+new Date(feedState.updatedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):"Waiting for first data check"}{feedState.status==="database_not_configured"?" · Database not configured":""}</span></div></div></header>
 <section className="card">
 <div className="toolbar"><div className="tabs" role="tablist">{["All","Old"].map(t=><button key={t} role="tab" aria-selected={section===t} className={section===t?"active":""} onClick={()=>{setSection(t);setSelected("");setCurrentPage(1);}}>{t}</button>)}</div></div>
 <div className="table-toolbar" aria-label={`${section} section filters`}><input className="search" value={currentFilter.search} onChange={e=>updateSectionFilter("search",e.target.value)} placeholder={`Search ${section==="Old"?"archived":"current"} exams…`} aria-label={`${section} section search`}/><select className="select" value={currentFilter.category} onChange={e=>updateSectionFilter("category",e.target.value)} aria-label={`${section} section category filter`}>{cats.map(c=><option key={c}>{c}</option>)}</select><button className="select" type="button" onClick={()=>{setColumnFilters(previous=>({...previous,[section]:{}}));setSortBy("");setSortDirection("asc");setSectionFilters(previous=>({...previous,[section]:{category:"All Categories",search:""}}));setCurrentPage(1);}}>Reset filters</button><label className="count">Show <select className="page-size" value={pageSize} onChange={e=>{setPageSize(e.target.value);setCurrentPage(1);}}><option value="10">10</option><option value="All">All</option></select> entries</label><span className="count">{filtered.length} entries</span></div>
 <div className="scroll"><table className="table"><thead><tr><th style={{minWidth:58}}>Sr. No.</th>{[["exam","Exam / Recruitment"],["notificationStatus","Notification"],["age","Age"],["fee","Category-wise Fees"],["qual","Qualification"],["start","Form Start"],["last","Last Date"],["correction","Correction"],["examDate","Exam Date"],["citySlipStatus","City Intimation"],["admitStatus","Admit Card"],["result","Result"],["url","Official Portal"]].map(([key,label])=><th key={key}><div className="th-label"><button className="th-sort" type="button" onClick={()=>{setSortDirection(sortBy===key&&sortDirection==="asc"?"desc":"asc");setSortBy(key);setCurrentPage(1);}}>{label} {sortBy===key?(sortDirection==="asc"?"↑":"↓"):"↕"}</button></div><select className="th-filter" aria-label={`${label} filter`} value={activeColumnFilters[key]||""} onChange={e=>setColumnFilter(key,e.target.value)}><option value="">All</option>{filterOptions(key).map(option=><option key={option} value={option}>{option}</option>)}</select></th>)}</tr></thead><tbody>{pageRows.map((r,index)=><tr key={r.exam} className={selected===r.exam?"selected":""}><td>{pageSize==="All"?index+1:(safePage-1)*Number(pageSize)+index+1}</td><td>{r.notificationUrl?<a className={`name active-notice`} href={r.notificationUrl} target="_blank" rel="noopener noreferrer" download>{r.exam}<span className="status-dot green" aria-label="Official notification available"/></a>:<button className="name" onClick={()=>setSelected(selected===r.exam?"":r.exam)}>{r.exam}</button>}<div className="sub">{r.cat}</div></td><td className="status-stack"><span className={`status-dot ${r.notificationStatus==="Released"?"green":r.notificationStatus?.startsWith("Pending")?"yellow":r.notificationStatus?.startsWith("Released")?"green":"grey"}`}/>{r.notificationStatus||"Not verified"}</td><td>{r.age||blank}</td><td className="fee">{r.fee||blank}</td><td>{r.qual||blank}</td><td>{r.start||"Not verified"}</td><td>{r.last||"Not verified"}</td><td>{r.correction||"Not verified"}</td><td>{r.examDate||"Not verified"}</td><td className="status-stack"><span className={`status-dot ${r.citySlipStatus?.startsWith("Released")?"green":r.citySlipStatus?.startsWith("Reported")?"yellow":"grey"}`}/>{r.citySlipStatus||"Not verified"}</td><td className="status-stack"><span className={`status-dot ${r.admitStatus==="Released"?"green":r.admitStatus==="Awaited"?"yellow":"grey"}`}/>{r.admitStatus||r.admit||"Not verified"}{r.admitCardUrl&&<div><a className="status-link" href={r.admitCardUrl} target="_blank" rel="noopener noreferrer">Admit Card ↗</a></div>}</td><td><span className="pill">{r.result||"Not verified"}</span></td><td><a className="link" href={r.url} target="_blank" rel="noopener noreferrer">{section==="Old"?"Archive / Official":"Official portal"} ↗</a></td></tr>)}{!filtered.length&&<tr><td colSpan="14" className="empty">इस category में कोई entry नहीं मिली।</td></tr>}</tbody></table></div>
 <div className="pagination"><span className="count">Showing {firstEntry}–{lastEntry} of {filtered.length}</span><div className="page-controls"><button className="page-btn" disabled={safePage===1} onClick={()=>setCurrentPage(1)}>First</button><button className="page-btn" disabled={safePage===1} onClick={()=>setCurrentPage(p=>Math.max(1,p-1))}>Prev</button>{pageNumbers.map(number=><button key={number} className={`page-btn ${safePage===number?"active":""}`} aria-current={safePage===number?"page":undefined} onClick={()=>setCurrentPage(number)}>{number}</button>)}<button className="page-btn" disabled={safePage===totalPages} onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))}>Next</button><button className="page-btn" disabled={safePage===totalPages} onClick={()=>setCurrentPage(totalPages)}>Last</button></div></div>
 {item&&<div className="detail"><div><strong>{item.exam}</strong><p>Category: {item.cat} · Qualification: {item.qual} · Age: {item.age}. Dates/status केवल official notice verify होने पर अपडेट होंगे।</p></div><a className="link" href={item.url} target="_blank" rel="noopener noreferrer">Official source ↗</a></div>}
 <div className="note">Status legend: हरा = notification/link उपलब्ध; पीला = जारी होने की प्रतीक्षा; grey = अभी सत्यापित नहीं। City Intimation Slip और Admit Card अलग दस्तावेज़ हैं। हर भर्ती के dates/status केवल matching official source से verify होने पर ही भरें।</div></section></div></main>;
}
