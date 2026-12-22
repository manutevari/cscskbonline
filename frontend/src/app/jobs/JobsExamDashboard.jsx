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
{exam:"RRB ALP / Technician",cat:"Railway",age:"Notice-based",fee:"Category-wise; see notice",qual:"ITI / Diploma",url:"https://www.rrbapply.gov.in/"},
{exam:"SBI PO / Clerk",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"Graduate",url:"https://sbi.co.in/web/careers"},
{exam:"IBPS PO / Clerk",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"Graduate",url:"https://www.ibps.in/"},
{exam:"RBI Assistant / Grade B",cat:"Banking",age:"Notice-based",fee:"Category-wise; see notice",qual:"Post-specific",url:"https://www.rbi.org.in/"},
{exam:"LIC AAO / Assistant",cat:"Insurance",age:"Notice-based",fee:"Category-wise; see notice",qual:"Post-specific",url:"https://licindia.in/"},
{exam:"UPPSC PCS",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"Graduate",url:"https://uppsc.up.nic.in/"},
{exam:"UPSSSC PET",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"As notified",url:"https://upsssc.gov.in/"},
{exam:"UPSSSC Lekhpal / Junior Assistant",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"Post-specific",url:"https://upsssc.gov.in/"},
{exam:"UP Police Constable / SI",cat:"UP",age:"Notice-based",fee:"Category-wise; see notice",qual:"12th / Graduate by post",url:"https://uppbpb.gov.in/"},
{exam:"CTET",cat:"Teaching",age:"Verify notice",fee:"Category-wise; see notice",qual:"Teacher qualification",url:"https://ctet.nic.in/"},
{exam:"SuperTET / UPESSC Assistant Teacher (Urban)",cat:"Teaching",age:"Notice-based",fee:"Category-wise; see official notice",qual:"As notified in recruitment advertisement",url:"https://upessc.up.gov.in/"},
{exam:"UPTET / State TET",cat:"Teaching",age:"Notice-based",fee:"Category-wise; see notice",qual:"D.El.Ed / B.Ed etc.",url:"https://updeled.gov.in/"},
{exam:"PRT / TGT / PGT Recruitment",cat:"Teaching",age:"Recruitment-specific",fee:"Category-wise; see notice",qual:"Relevant degree + teacher qualification",url:"https://www.cbse.gov.in/"},
{exam:"Army Agniveer / TES",cat:"Defence",age:"Entry-specific",fee:"See notice",qual:"10th / 12th / PCM by entry",url:"https://joinindianarmy.nic.in/"},
{exam:"Navy / Agniveer",cat:"Defence",age:"Entry-specific",fee:"See notice",qual:"Entry-specific",url:"https://joinindiannavy.gov.in/"},
{exam:"Air Force / Agniveer Vayu",cat:"Defence",age:"Entry-specific",fee:"See notice",qual:"Entry-specific",url:"https://agnipathvayu.cdac.in/"},
{exam:"NDA / CDS",cat:"Defence",age:"Entry-specific",fee:"Exemptions as notified",qual:"12th / Graduate by entry",url:"https://upsc.gov.in/"},
{exam:"NEET / JEE / CUET",cat:"Entrance",age:"Exam-specific",fee:"Category-wise; see notice",qual:"12th / subject-specific",url:"https://nta.ac.in/"},
{exam:"NVS / JNVST",cat:"Entrance",age:"Class-specific",fee:"See notice",qual:"Class-specific",url:"https://navodaya.gov.in/"},
{exam:"UP Board / CBSE / ICSE",cat:"School",age:"Student-specific",fee:"Board-specific",qual:"Class 9–12",url:"https://upmsp.edu.in/"},
{exam:"CCC / CPCT / RSCIT",cat:"Computer",age:"Exam-specific",fee:"Exam-specific",qual:"Exam-specific",url:"https://www.nielit.gov.in/"},
{exam:"High Court / District Court",cat:"Courts",age:"Post-specific",fee:"Category-wise; see notice",qual:"Post-specific",url:"https://www.sci.gov.in/"},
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
const cats=["All Categories","SSC","Railway","Banking","Insurance","UP","Teaching","Defence","Entrance","School","Computer","Courts","Recruitment"];
const PAGE_SIZE=100;
const blank="—";

export default function JobsExamDashboard(){
 const [section,setSection]=useState("All"),[sectionFilters,setSectionFilters]=useState({All:{category:"All Categories",search:"",dateStatus:"all",sort:"recent"},Old:{category:"All Categories",search:"",dateStatus:"all",sort:"recent"}}),[selected,setSelected]=useState("");
 const currentFilter=sectionFilters[section]||{category:"All Categories",search:"",dateStatus:"all",sort:"recent"};
 const updateSectionFilter=(key,value)=>{setPage(1);setSectionFilters(previous=>({...previous,[section]:{...previous[section], [key]:value}}));};
 const [verifiedDates,setVerifiedDates]=useState({});
 const [page,setPage]=useState(1);
 const [refreshing,setRefreshing]=useState(false),[lastRefresh,setLastRefresh]=useState(null),[refreshError,setRefreshError]=useState("");
 const loadVerifiedDates=async()=>{
   setRefreshing(true);
   try{
     const response=await fetch("/api/recruitment/verified-dates",{cache:"no-store"});
     if(!response.ok) throw new Error("Refresh failed");
     const payload=await response.json();
     if(!Array.isArray(payload.records)) throw new Error("Invalid response");
     const next={};
     for(const record of payload.records){
       if(!record || typeof record.exam!=="string" || !record.fields || typeof record.fields!=="object") continue;
       next[record.exam]={...record.fields,_dateStatuses:record.dateStatuses||{},_verificationStatus:record.verificationStatus||"verified",_sourceUrl:record.sourceUrl||""};
     }
     setVerifiedDates(next);
     setLastRefresh(new Date());
     setRefreshError("");
   }catch{setRefreshError("Refresh नहीं हो पाया; पिछली उपलब्ध जानकारी दिखाई जा रही है।")}
   finally{setRefreshing(false);}
 };
 useEffect(()=>{
   loadVerifiedDates();
   const timer=setInterval(loadVerifiedDates,5*60*1000);
   return ()=>clearInterval(timer);
 },[]);
 const base=section==="Old"?rowsOld:[...rowsAll,...Object.entries(verifiedDates).filter(([exam])=>!rowsAll.some(r=>r.exam===exam)).map(([exam,dates])=>({exam,cat:"Recruitment",age:"Notice-based",fee:"See official notice",qual:"As notified",url:dates._sourceUrl||"https://www.nielit.gov.in/",...dates}))];
 const filtered=useMemo(()=>{ const dateKeys=["start","last","correction","examDate","admit","result"]; const merged=base.map(r=>({...r,...(verifiedDates[r.exam]||{})})); const hasAnyDate=r=>dateKeys.some(k=>r[k]&&r[k]!=="Not Announced"&&r[k]!=="—"); const filteredRows=merged.filter(r=>(currentFilter.category==="All Categories"||r.cat===currentFilter.category)&&(!currentFilter.search.trim()||(r.exam+" "+r.cat+" "+r.qual).toLowerCase().includes(currentFilter.search.trim().toLowerCase()))&&(currentFilter.dateStatus==="all"||(currentFilter.dateStatus==="announced"?hasAnyDate(r):!hasAnyDate(r)))); if(currentFilter.sort==="recent") filteredRows.sort((a,b)=>{const dateOf=r=>{const raw=r.announcementDate||r.noticeDate||r.publishedAt||r.start||r.last||"";const parsed=Date.parse(String(raw).replace("Expected (Tentative): ",""));return Number.isFinite(parsed)?parsed:0;};return dateOf(b)-dateOf(a);}); else if(currentFilter.sort==="name") filteredRows.sort((a,b)=>a.exam.localeCompare(b.exam)); else if(currentFilter.sort==="category") filteredRows.sort((a,b)=>a.cat.localeCompare(b.cat)||a.exam.localeCompare(b.exam)); return filteredRows; },[base,currentFilter.category,currentFilter.search,currentFilter.dateStatus,currentFilter.sort,verifiedDates]);
 const pageCount=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
 const currentPage=Math.min(page,pageCount);
 const pageRows=filtered.slice((currentPage-1)*PAGE_SIZE,currentPage*PAGE_SIZE);
 const item=filtered.find(r=>r.exam===selected);
 const dateCell=(r,field)=>{const value=r[field];if(!value||value==="Not Announced"||value==="—")return "Not Announced";const status=r._dateStatuses?.[field]||(r._verificationStatus==="unverified"?"unverified":"verified");return <span>{value}<span className={`date-badge ${status}`}>{status==="unverified"?"🟡 UNVERIFIED":"🟢 VERIFIED"}</span></span>;};
 return <main className="exam-register"><style>{`
 .exam-register{min-height:100vh;background:linear-gradient(135deg,#101827,#1d3048);padding:clamp(12px,2.5vw,30px);font-family:Arial,'Noto Sans Devanagari',sans-serif;color:#14233b}.wrap{max-width:1600px;margin:auto}.head{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap;color:#f8fafc;margin-bottom:18px}.brand{font-size:13px;font-weight:900;letter-spacing:.14em;color:#cbd5e1}.brand small{display:block;font-size:11px;letter-spacing:.05em;font-weight:500;color:#94a3b8;margin-top:5px}.title{font-size:clamp(25px,3vw,36px);font-weight:900;letter-spacing:-.04em;margin:5px 0}.subtitle{color:#aebed2;font-size:13px}.card{background:#f8fafc;border:1px solid #d9e2ed;border-radius:16px;overflow:hidden;box-shadow:0 18px 50px #0002}.toolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:16px;border-bottom:1px solid #dce4ee;background:white}.table-toolbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;background:#f8fafc;border-bottom:1px solid #dce4ee}.refreshbtn{border:1px solid #bfd3ee;border-radius:9px;padding:10px 13px;background:#e7f0ff;color:#164a91;font-size:12px;font-weight:900;cursor:pointer;white-space:nowrap}.refreshbtn:disabled{opacity:.6;cursor:wait}.refreshmeta{font-size:11px;color:#718096}.tabs{display:flex;padding:4px;background:#edf2f7;border-radius:10px;gap:4px}.tabs button{border:0;border-radius:8px;padding:9px 18px;font-weight:800;color:#52657d;background:transparent;cursor:pointer}.tabs button.active{background:#17365f;color:white}.search{flex:1;min-width:180px;border:1px solid #d5deea;border-radius:9px;padding:10px 12px;font-size:14px}.select{border:1px solid #d5deea;border-radius:9px;padding:10px 12px;background:white;color:#1e344f;font-size:13px}.count{font-size:12px;font-weight:800;color:#64748b;margin-left:auto;white-space:nowrap}.scroll{overflow:auto;max-height:calc(100vh - 255px);min-height:350px}.table{border-collapse:separate;border-spacing:0;width:100%;min-width:1500px;font-size:12px;background:white}.table th{position:sticky;top:0;z-index:2;background:#17365f;color:white;text-align:left;padding:13px 12px;font-size:11px;white-space:nowrap}.table td{padding:12px;border-bottom:1px solid #e8edf3;vertical-align:top;color:#33465f;line-height:1.45}.table tbody tr:nth-child(even){background:#f7f9fc}.table tbody tr:hover,.table tbody tr.selected{background:#edf5ff}.name{border:0;background:none;padding:0;color:#164a91;font-weight:900;font-size:13px;text-align:left;cursor:pointer}.sub{font-size:10px;color:#8090a5;margin-top:4px}.fee{min-width:220px;max-width:270px}.date-badge{display:inline-block;border-radius:999px;padding:3px 6px;font-size:9px;font-weight:900;white-space:nowrap;margin-left:5px}.date-badge.unverified{background:#fef3c7;color:#92400e;border:1px solid #fcd34d}.date-badge.verified{background:#dcfce7;color:#166534;border:1px solid #86efac}.pill{display:inline-block;border-radius:999px;padding:5px 8px;font-size:10px;font-weight:800;background:#edf1f6;color:#66758a;white-space:nowrap}.link{display:inline-block;background:#e7f0ff;color:#1452a1;border:1px solid #cbdfff;padding:7px 9px;border-radius:7px;text-decoration:none;font-weight:800;white-space:nowrap}.empty{text-align:center!important;padding:45px!important;color:#718096!important}.detail{padding:16px;background:#eef5ff;border-top:1px solid #d7e5f8;display:flex;gap:18px;justify-content:space-between;align-items:center;flex-wrap:wrap}.detail strong{display:block;color:#183c69;margin-bottom:5px}.detail p{margin:0;color:#5c6f87;font-size:12px;line-height:1.5}.note{padding:12px 16px;color:#738298;font-size:11px;background:#f8fafc;border-top:1px solid #e6ebf2}.guide{background:#f8fafc;border:1px solid #d9e2ed;border-radius:16px;padding:clamp(16px,2.5vw,26px);margin:0 0 18px;color:#233750;line-height:1.65}.guide h2{font-size:clamp(20px,2.5vw,27px);margin:0 0 10px;color:#17365f}.guide>p{font-size:14px;margin:8px 0 14px}.guide-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.guide-grid article{background:white;border:1px solid #e1e8f0;border-radius:12px;padding:14px}.guide-grid h3{font-size:15px;color:#164a91;margin:0 0 7px}.guide-grid p{font-size:13px;margin:0;color:#52657d}.guide .guide-note{background:#edf5ff;border-left:3px solid #2b67ad;padding:12px;border-radius:6px;font-size:12px;margin:14px 0 0}@media(max-width:650px){.guide-grid{grid-template-columns:1fr}}@media(max-width:650px){.toolbar{align-items:stretch}.tabs{width:100%}.tabs button{flex:1}.search,.select{width:100%}.count{margin-left:0}.scroll{max-height:70vh}}`}</style>
 <div className="wrap"><header className="head"><div><div className="brand">CSC SKB ONLINE <small>CAREER DESK · JOBS & EXAMS</small></div><h1 className="title">Exam Register</h1><div className="subtitle">भर्ती और परीक्षाओं की साफ़ spreadsheet-style सूची</div></div></header>
 <section className="guide" aria-labelledby="career-guide-title">
  <h2 id="career-guide-title">सरकारी नौकरी और परीक्षा की जानकारी कैसे खोजें?</h2>
  <p>यह Career Desk SSC, Railway, Banking, Uttar Pradesh भर्ती, Teaching, Defence और प्रवेश परीक्षाओं की reference directory है। नीचे खोजें या category चुनें, फिर संबंधित परीक्षा के official portal पर जाकर वर्तमान भर्ती अधिसूचना पढ़ें।</p>
  <div className="guide-grid">
   <article><h3>1. योग्यता (Eligibility) जाँचें</h3><p>शैक्षणिक योग्यता, विषय, अनुभव और आवश्यक प्रमाणपत्र हर पद के अनुसार अलग हो सकते हैं। सूची में दी गई qualification केवल सामान्य संकेत है; अंतिम पात्रता official notification से तय करें।</p></article>
   <article><h3>2. आयु सीमा और छूट</h3><p>आयु की गणना किस तारीख को होगी और SC, ST, OBC, EWS, PwBD या अन्य श्रेणियों को छूट मिलेगी या नहीं—यह भर्ती के नियमों पर निर्भर है। आवेदन से पहले notification की age-limit table देखें।</p></article>
   <article><h3>3. शुल्क और आवेदन तिथियाँ</h3><p>फीस, आवेदन शुरू होने की तारीख, अंतिम तारीख और correction window को official notice से verify करें। सत्यापित तारीख पर 🟢 VERIFIED और संभावित/समीक्षाधीन तारीख पर 🟡 UNVERIFIED स्पष्ट रूप से दिखेगा।</p></article>
   <article><h3>4. आवेदन करने से पहले</h3><p>आधिकारिक विज्ञापन पढ़ें, फोटो/हस्ताक्षर और प्रमाणपत्र तैयार रखें, फॉर्म की जानकारी सावधानी से भरें, payment receipt और final submitted form सुरक्षित रखें। किसी अनधिकृत एजेंट को OTP या password न दें।</p></article>
  </div>
  <p className="guide-note"><strong>महत्वपूर्ण:</strong> यह directory मार्गदर्शन के लिए है, भर्ती का official notice नहीं। भर्ती की स्थिति और नियम बदल सकते हैं। अंतिम व अद्यतन जानकारी संबंधित सरकारी/आधिकारिक वेबसाइट पर ही मान्य होगी।</p>
 </section>
 <section className="card">
 <div className="toolbar"><div className="tabs" role="tablist">{["All","Old"].map(t=><button key={t} role="tab" aria-selected={section===t} className={section===t?"active":""} onClick={()=>{setSection(t);setSelected("");setPage(1);}}>{t}</button>)}</div></div>
 <div className="table-toolbar" aria-label={`${section} section filters`}><input className="search" value={currentFilter.search} onChange={e=>updateSectionFilter("search",e.target.value)} placeholder={`Search ${section==="Old"?"archived":"current"} exams…`} aria-label={`${section} section search`}/><select className="select" value={currentFilter.category} onChange={e=>updateSectionFilter("category",e.target.value)} aria-label={`${section} section category filter`}>{cats.map(c=><option key={c}>{c}</option>)}</select><select className="select" value={currentFilter.dateStatus} onChange={e=>updateSectionFilter("dateStatus",e.target.value)} aria-label="Recruitment date status filter"><option value="all">All date statuses</option><option value="announced">Dates announced / available</option><option value="not-announced">No dates announced</option></select><select className="select" value={currentFilter.sort} onChange={e=>updateSectionFilter("sort",e.target.value)} aria-label="Sort recruitments"><option value="recent">Sort: latest date first</option><option value="name">Sort: name A–Z</option><option value="category">Sort: category</option></select><span className="count">{filtered.length} entries · Page {currentPage} of {pageCount} · {PAGE_SIZE} per page</span><button className="refreshbtn" type="button" onClick={loadVerifiedDates} disabled={refreshing}>{refreshing?"Refreshing…":"↻ Refresh Now"}</button><span className="refreshmeta" aria-live="polite">{lastRefresh?("Updated: "+lastRefresh.toLocaleTimeString()):"Auto refresh: every 5 min"}{refreshError?" · "+refreshError:""}</span></div>
 <div className="scroll"><table className="table"><thead><tr><th>Exam / Recruitment</th><th>Age</th><th>Category-wise Fees</th><th>Qualification</th><th>Form Start</th><th>Last Date</th><th>Correction</th><th>Exam Date</th><th>Admit Card</th><th>Result</th><th>Action</th></tr></thead><tbody>{pageRows.map(r=><tr key={r.exam} className={selected===r.exam?"selected":""}><td><button className="name" onClick={()=>setSelected(selected===r.exam?"":r.exam)}>{r.exam}</button><div className="sub">{r.cat}</div></td><td>{r.age||blank}</td><td className="fee">{r.fee||blank}</td><td>{r.qual||blank}</td><td>{dateCell(r,"start")}</td><td>{dateCell(r,"last")}</td><td>{dateCell(r,"correction")}</td><td>{dateCell(r,"examDate")}</td><td>{r.admit&&r.admit!=="Not Announced"?dateCell(r,"admit"):<a className="link" href={r.url} target="_blank" rel="noopener noreferrer">Admit card portal ↗</a>}</td><td>{r.result&&r.result!=="Not Announced"?dateCell(r,"result"):<a className="link" href={r.url} target="_blank" rel="noopener noreferrer">Result portal ↗</a>}</td><td><a className="link" href={r.url} target="_blank" rel="noopener noreferrer">{section==="Old"?"Archive / Official":"Apply / Notice ↗"}</a></td></tr>)}{!filtered.length&&<tr><td colSpan="11" className="empty">इस category में कोई entry नहीं मिली।</td></tr>}</tbody></table></div>
 <nav className="table-toolbar" aria-label="Recruitment pagination" style={{justifyContent:"center",flexWrap:"wrap"}}><button className="refreshbtn" type="button" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={currentPage===1}>← Previous</button>{Array.from({length:pageCount},(_,i)=>i+1).filter(n=>n===1||n===pageCount||Math.abs(n-currentPage)<=2).map(n=><button key={n} className="refreshbtn" type="button" aria-current={n===currentPage?"page":undefined} onClick={()=>setPage(n)} style={n===currentPage?{background:"#17365f",color:"white",borderColor:"#17365f"}:{}}>{n}</button>)}<button className="refreshbtn" type="button" onClick={()=>setPage(p=>Math.min(pageCount,p+1))} disabled={currentPage===pageCount}>Next →</button></nav>
 {item&&<div className="detail"><div><strong>{item.exam} — जानकारी</strong><p><b>Category:</b> {item.cat} · <b>सामान्य योग्यता:</b> {item.qual} · <b>सूची में age reference:</b> {item.age}</p><p style={{marginTop:"8px"}}><b>आवेदन शुल्क:</b> {item.fee||"Official notice देखें"}<br/><b>तिथियाँ:</b> Form start: {item.start||"Not Announced"} · Last date: {item.last||"Not Announced"} · Exam date: {item.examDate||"Not Announced"}<br/><b>अगला कदम:</b> आधिकारिक portal पर नवीनतम विज्ञापन/notification खोलें और post-specific eligibility, age cut-off, fee exemptions, selection stages, documents तथा dates की पुष्टि करें।</p></div><a className="link" href={item.url} target="_blank" rel="noopener noreferrer">Official source ↗</a></div>}
 <div className="note">यह directory/reference list है। Admit Card और Result के links संबंधित संस्था के official portal पर ले जाते हैं; तारीखों के साथ 🟡 UNVERIFIED या 🟢 VERIFIED status दिखेगा; आवेदन से पहले official notice देखें। Old में previous-cycle references हैं; cycle-wise archive data बाद में सत्यापित entries से भरेगा।</div></section></div></main>;
}
