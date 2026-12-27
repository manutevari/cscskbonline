"use client";

import MarketingDashboard from "./marketing/page";
import React, { useState, useEffect, useRef } from "react";

const UPDATES = [];

const SERVICES = [
  { icon: "📋", color: "#ff8a00", bg: "rgba(255,138,0,0.15)", title: "Government Forms", desc: "Explore CSC government services, documents, and application assistance", href: "#government-service-details" },
  { icon: "🏛️", color: "#a78bfa", bg: "rgba(167,139,250,0.15)", title: "प्रमुख डिजिटल एवं सरकारी सेवाएं — शिकोहाबाद", desc: "आधार, प्रमाणपत्र, कल्याणकारी योजनाएं, बीमा और अन्य CSC सेवाओं की सूची व अपॉइंटमेंट जानकारी देखें", href: "#government-service-details" },
  { icon: "🤖", color: "#0b72e7", bg: "rgba(11,114,231,0.15)", title: "AI Knowledge Assistant", desc: "Get instant answers to your CSC queries" },
  { icon: "📜", color: "#78d64b", bg: "rgba(120,214,75,0.15)", title: "Certificates Services", desc: "All certificate types made easy" },
  { icon: "💳", color: "#ff8a00", bg: "rgba(255,138,0,0.12)", title: "Digital Payments", desc: "Safe, secure and instant payments" },
  { icon: "🏛️", color: "#a78bfa", bg: "rgba(167,139,250,0.15)", title: "Schemes & Benefits", desc: "Government welfare scheme info" },
  { icon: "📍", color: "#34d399", bg: "rgba(52,211,153,0.15)", title: "Maps & Location", desc: "Find us and get directions" },
];

const QUICK_QUERIES = [
  "PAN card ke documents?",
  "Ayushman card kaise bane?",
  "PM Kisan eligibility?",
  "Voter ID apply kaise kare?",
  "Income certificate ke liye?",
  "CSC Shikohabad kahan hai?",
  "Aadhaar update kaise kare?",
  "Passport apply process?",
];

const GOOGLE_REVIEWS_URL = "https://goo.gl/maps/fZLAF6D1YU73jQDi8?g_st=ac";

const STATS = [
  { icon: "📋", value: "CSC", label: "Service Guidance" },
  { icon: "🗣️", value: "Hindi / English", label: "Languages" },
  { icon: "🕘", value: "सुबह 9 बजे – शाम 7 बजे", label: "केंद्र का समय" },
  { icon: "📍", value: "Shikohabad", label: "Local Center" },
];

const MAP_QUERY = "Purana+Bijli+Office,+Agra+Road,+near+Roadways+Bus+Stand,+Shikohabad,+Uttar+Pradesh+283135";

function getServiceAnswer(q: string): string {
  const lower = q.toLowerCase();
  if (lower.includes("pan")) {
    if (lower.includes("doc") || lower.includes("paper") || lower.includes("kya") || lower.includes("lagega") || lower.includes("chahiye")) {
      return "### PAN Card — Required Documents\n\n1. Aadhaar Card (Identity Proof)\n2. Passport Size Photo\n3. Signature (on white paper)\n4. Date of Birth Proof (if DOB not in Aadhaar)\n5. Address Proof (if not available in Aadhaar)\n\nNote: Documents may vary based on applicant type.\n\nSource: NSDL / UTITSL Official Guidelines";
    }
    if (lower.includes("fee") || lower.includes("kitni") || lower.includes("charge")) {
      return "PAN Card Fee: ₹107 (Indian address delivery) or ₹1,017 (Foreign address). e-PAN is ₹66. CSC service charges may apply additionally.";
    }
  }
  if (lower.includes("ayushman") || lower.includes("pmjay")) {
    return "### Ayushman Card Process\n\n1. Check eligibility via pmjay.gov.in\n2. Visit CSC with Aadhaar & mobile\n3. e-KYC via OTP or Fingerprint\n4. Card generated instantly\n\nDocuments: Aadhaar Card + Mobile Number + Ration Card (if available)";
  }
  if (lower.includes("pm kisan") || lower.includes("kisan")) {
    return "### PM-KISAN Eligibility\n\nLandholding farmer families with cultivable land. Annual benefit: ₹6,000 in 3 installments.\n\nDocuments: Aadhaar + Bank Passbook + Khatauni (Land Record)\n\nSource: pmkisan.gov.in";
  }
  if (lower.includes("income") || lower.includes("aay")) {
    return "### Income Certificate — Required Documents\n\n1. Aadhaar Card\n2. Passport-size photo\n3. Self-declaration form\n4. Previous income proof or Ration card\n\nFee: ₹30–50 + CSC service charge\nTime: 7–15 working days";
  }
  if (lower.includes("kaha") || lower.includes("location") || lower.includes("address") || lower.includes("where")) {
    return "### CSC — Shikohabad\n\nPurana Bijli Office, Agra Road, near Roadways Bus Stand, Shikohabad, Uttar Pradesh 283135\n\n📞 +91-8937887070\n🕐 Mon–Sun: 9:00 AM – 7:00 PM";
  }
  if (lower.includes("voter") || lower.includes("pehchan")) {
    return "### Voter ID Application\n\nDocuments: Aadhaar, Photo, Age Proof\nProcess: Apply on voters.eci.gov.in or at CSC\nTime: 15–30 days after verification";
  }
  return "Please visit CSC center with your Aadhaar and relevant documents for exact service requirements. Our staff will guide you step by step. You can also call: +91-8937887070.";
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [adminDashboardOpen, setAdminDashboardOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminId, setAdminId] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoginBusy, setAdminLoginBusy] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState("");
  const [messages, setMessages] = useState<{ type: "user" | "bot"; text: string }[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [schemeUpdates, setSchemeUpdates] = useState<Array<{ title: string; url?: string; date?: string }>>([]);
  const [googleReviews, setGoogleReviews] = useState<{ rating?: number; totalRatings?: number; mapsUrl?: string; reviews: Array<{ author: string; authorUrl?: string; photoUrl?: string; rating: number; text: string; published: string; mapsUrl?: string }> } | null>(null);
  const [reviewsError, setReviewsError] = useState("");
  const reviewsCarouselRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/scheme-updates", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Scheme updates request failed");
        return response.json();
      })
      .then((data) => {
        if (!cancelled && Array.isArray(data.updates)) setSchemeUpdates(data.updates);
      })
      .catch(() => {
        // Keep the existing CSC updates visible if the official feed is unavailable.
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/google-reviews", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Google Reviews could not be loaded.");
        return response.json();
      })
      .then((data) => {
        if (!cancelled && Array.isArray(data.reviews)) {
          setGoogleReviews(data);
          setReviewsError(data.reviews.length ? "" : "No review entries are currently available.");
        }
      })
      .catch(() => {
        if (!cancelled) setReviewsError("Live Google reviews are temporarily unavailable. Please view them on Google Maps.");
      });
    return () => { cancelled = true; };
  }, []);

  const scrollReviews = (direction: "previous" | "next") => {
    const viewport = reviewsCarouselRef.current;
    if (!viewport) return;
    const distance = Math.max(viewport.clientWidth * 0.85, 240);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewport.scrollBy({ left: direction === "next" ? distance : -distance, behavior: reduceMotion ? "auto" : "smooth" });
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Background audio is opt-in. Browsers block autoplay and visitors should
  // remain in control of sound, especially on mobile devices.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
  }, []);

  if (adminDashboardOpen) return <MarketingDashboard />;

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
    else { audioRef.current.play(); setIsPlaying(true); }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const userMsg = query.trim();
    setMessages(prev => [...prev, { type: "user", text: userMsg }]);
    setQuery("");
    setTimeout(() => {
      setMessages(prev => [...prev, { type: "bot", text: getServiceAnswer(userMsg) }]);
    }, 600);
  };

  const handleQuick = (q: string) => {
    setQuery(q);
    const userMsg = q;
    setMessages(prev => [...prev, { type: "user", text: userMsg }]);
    setTimeout(() => {
      setMessages(prev => [...prev, { type: "bot", text: getServiceAnswer(userMsg) }]);
    }, 600);
  };

  return (
    <div>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {/* Hidden Audio */}
      <audio ref={audioRef} loop preload="none">
        <source src="/audio/TIWARIJIKCSCENTER.mp3" type="audio/mpeg" />
        <source src="/audio/TIWARIJIKCSCCENTER.mp3" type="audio/mpeg" />
      </audio>

      {/* NAVBAR */}
      <nav className="navbar" aria-label="Primary navigation">
        <div className="navbar-logo">
          <div>
            <div className="logo-csc">CSC</div>
            <div className="logo-tagline">Ankit Tiwari CSC Center</div>
          </div>
          <div className="logo-divider" />
        </div>

        <div className="navbar-links">
          {[
            { icon: "🌐", label: "Official CSC Portal", href: "https://csc.gov.in/" },
            { icon: "🗂️", label: "CSC Services", href: "#services" },
            { icon: "💼", label: "Jobs & Exams", href: "/jobs-exams" },
            { icon: "💧", label: "Tata Water", href: "/tata-water" },
            { icon: "📞", label: "Contact Us", href: "#footer" },
          ].map((link) => (
            <a key={link.label} href={link.href} className="nav-link" target={link.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
              <span aria-hidden="true">{link.icon}</span>
              <span>{link.label}</span>
            </a>
          ))}
        </div>

        <div className="navbar-music">
          <div>
            <div className="music-label">🎵 Background Music</div>
            <div className="music-status">{isPlaying ? "Playing..." : "Paused"}</div>
          </div>
          <button type="button" className="music-btn" onClick={toggleMusic} aria-label={isPlaying ? "Pause background music" : "Play background music"} title="Toggle music">
            {isPlaying ? "⏸" : "▶️"}
          </button>
        </div>
        <button type="button" onClick={() => { setAdminLoginError(""); setAdminLoginOpen(true); }} aria-label="Admin login" title="Admin login" style={{position:"absolute",top:"50%",right:10,transform:"translateY(-50%)",zIndex:1200,flexShrink:0,width:42,height:42,borderRadius:"50%",border:"2px solid #ff9a22",background:"#102344",color:"white",fontSize:20,cursor:"pointer",display:"grid",placeItems:"center",boxShadow:"0 3px 12px rgba(0,0,0,.35)"}}>🔐</button>
      </nav>
      {adminLoginOpen && <div role="presentation" onClick={(e) => { if(e.target===e.currentTarget)setAdminLoginOpen(false); }} style={{position:"fixed",inset:0,zIndex:10000,background:"rgba(3,10,25,.78)",backdropFilter:"blur(5px)",display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
        <section role="dialog" aria-modal="true" aria-labelledby="cscskb-admin-login-title" style={{width:"100%",maxWidth:420,background:"#102344",color:"#f7faff",border:"1px solid rgba(255,255,255,.18)",borderRadius:18,padding:24,boxShadow:"0 20px 70px rgba(0,0,0,.45)"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><h2 id="cscskb-admin-login-title" style={{margin:"0 0 8px"}}>Admin Login</h2><button type="button" onClick={()=>setAdminLoginOpen(false)} aria-label="Close admin login" style={{background:"transparent",border:0,color:"white",fontSize:26,cursor:"pointer"}}>×</button></div>
          <p style={{color:"#b6c8e0",marginTop:4}}>Sign in with the administrator credentials.</p>
          <form onSubmit={async(e)=>{e.preventDefault();setAdminLoginBusy(true);setAdminLoginError("");try{const response=await fetch("/api/marketing/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({adminId,password:adminPassword})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Login failed");setAdminPassword("");setAdminLoginOpen(false);setAdminDashboardOpen(true);}catch(error){setAdminLoginError(error instanceof Error?error.message:"Unable to sign in");}finally{setAdminLoginBusy(false);}}}>
            <label htmlFor="home-admin-id" style={{display:"block",fontWeight:700,fontSize:13,marginBottom:6}}>Admin username</label><input id="home-admin-id" autoComplete="username" value={adminId} onChange={e=>setAdminId(e.target.value)} required style={{width:"100%",boxSizing:"border-box",padding:12,borderRadius:10,border:"1px solid rgba(255,255,255,.2)",background:"#071a35",color:"white",marginBottom:12}}/>
            <label htmlFor="home-admin-password" style={{display:"block",fontWeight:700,fontSize:13,marginBottom:6}}>Password</label><input id="home-admin-password" type="password" autoComplete="current-password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} required style={{width:"100%",boxSizing:"border-box",padding:12,borderRadius:10,border:"1px solid rgba(255,255,255,.2)",background:"#071a35",color:"white"}}/>
            {adminLoginError&&<p role="alert" style={{color:"#ffb1a8",fontSize:13}}>{adminLoginError}</p>}
            <button type="submit" disabled={adminLoginBusy||!adminId||!adminPassword} style={{width:"100%",marginTop:16,padding:12,border:0,borderRadius:10,background:"#ff9a22",color:"#1a1208",fontWeight:800,cursor:"pointer"}}>{adminLoginBusy?"Signing in…":"Sign in"}</button>
          </form>
        </section>
      </div>}

      {/* CSC CENTER CLOSURE NOTICE */}
      <div role="status" className="updates-bar updates-bar-live updates-bar-notice" style={{ background: "#fff3cd", color: "#664d03", border: "1px solid #ffecb5" }}>
        <div className="updates-label"><span className="updates-dot" style={{ background: "#dc3545" }} />Notice:</div>
        <div className="updates-track">
          <span className="update-item" style={{ color: "#664d03", fontWeight: 700 }}>केवल हमारा CSC केंद्र 27 एवं 28 दिसंबर 2026 को उपलब्धता के अभाव में बंद रहेगा। अन्य CSC केंद्रों के संचालन पर यह सूचना लागू नहीं है।</span>
        </div>
      </div>

      {/* UPDATES BAR */}
      <div className="updates-bar updates-bar-live">
        <div className="updates-label">
          <span className="updates-dot" style={{ background: "#ff8a00" }} />
          Scheme Information:
        </div>
        <div className="updates-track">
          {schemeUpdates.length > 0
            ? [...schemeUpdates, ...schemeUpdates].map((u, i) => (
                <a key={i} href={u.url || "https://pib.gov.in/"} target="_blank" rel="noopener noreferrer" className="update-item">
                  <span className="update-dot" style={{ background: "#78d64b" }} />
                  {u.title}{u.date ? ` · ${new Date(u.date).toLocaleDateString("en-IN")}` : ""}
                </a>
              ))
            : <span className="update-item">Scheme availability, eligibility, and dates can change. Please verify current details on the relevant official portal.</span>}
        </div>
        <a href={schemeUpdates.length > 0 ? "https://pib.gov.in/" : "https://csc.gov.in/"} target="_blank" rel="noopener noreferrer" className="btn-view-all">
          View All →
        </a>
      </div>

      <main id="main-content" tabIndex={-1}><div className="container">

        {/* HERO */}
        <section className="hero-section">
          <div className="panel">
            <div>
              <p className="hero-welcome">आपका स्वागत है</p>
              <h1 className="hero-csc">CSC</h1>
              <h2 className="hero-center-name">Ankit Tiwari CSC Center</h2>
              <p className="hero-tagline">
                शिकोहाबाद में डिजिटल इंडिया सेवाओं, सरकारी योजनाओं, ऑनलाइन आवेदन और AI आधारित जानकारी के लिए आपका विश्वसनीय CSC सेवा केंद्र।
              </p>
              <div className="hero-badges">
                <div className="hero-badge">
                  <span>🛡️</span>
                  <div><b>स्थानीय</b><span>CSC सेवा केंद्र</span></div>
                </div>
                <div className="hero-badge">
                  <span>📋</span>
                  <div><b>CSC</b><span>सेवा मार्गदर्शन</span></div>
                </div>
                <div className="hero-badge">
                  <span>⚡</span>
                  <div><b>ऑनलाइन</b><span>सेवा जानकारी</span></div>
                </div>
                <div className="hero-badge">
                  <span>🔒</span>
                  <div><b>गोपनीयता</b><span>सुरक्षित जानकारी</span></div>
                </div>
              </div>
            </div>
            <div className="cta-group">
              <a href="#services" className="btn btn-primary">🗂️ सेवाएँ देखें</a>
              <a href="https://maps.app.goo.gl/WNidZh1cEukiXna88" target="_blank" rel="noopener noreferrer" className="btn btn-secondary">📍 रास्ता देखें</a>
              <a href="#ai-assistant" className="btn btn-secondary">🤖 AI सहायक से पूछें</a>
            </div>
          </div>

          <aside className="panel local-center-card">
            <div>
              <span className="center-badge">✦ आपका स्थानीय CSC केंद्र</span>
              <div className="center-header">
                <img src="/photo.jpg" alt="Ankit Tiwari" className="center-photo" />
                <div>
                  <div className="center-name">
                    Ankit Tiwari CSC Center
                    
                  </div>
                  <p className="center-sub">डिजिटल इंडिया • सशक्तिकरण की ओर</p>
                </div>
              </div>
              <ul className="center-features">
                {[
                  { icon: "📋", color: "#ff8a00", bg: "rgba(255,138,0,0.15)", text: "सरकारी फॉर्म और प्रमाण पत्र" },
                  { icon: "🎓", color: "#0b72e7", bg: "rgba(11,114,231,0.15)", text: "योजना एवं दस्तावेज़ मार्गदर्शन" },
                  { icon: "💳", color: "#78d64b", bg: "rgba(120,214,75,0.15)", text: "ऑनलाइन भुगतान और आवेदन" },
                  { icon: "🗣️", color: "#a78bfa", bg: "rgba(167,139,250,0.15)", text: "हिंदी और अंग्रेज़ी में सहायता" },
                  { icon: "⚡", color: "#ffc107", bg: "rgba(255,193,7,0.15)", text: "त्वरित, पारदर्शी और विश्वसनीय सेवा" },
                ].map((f) => (
                  <li key={f.text}>
                    <span className="feature-icon" aria-hidden="true" style={{ background: f.bg, color: f.color }}>{f.icon}</span>
                    {f.text}
                  </li>
                ))}
              </ul>
            </div>
            <img src="/storefront.png" alt="CSC Shikohabad Center" className="storefront-img" />
          </aside>
        </section>

        {/* SERVICES */}
        <section id="services">
          <div className="section-header">
            <h2>प्रमुख डिजिटल एवं सरकारी सेवाएं — शिकोहाबाद</h2>
            <p>अंकित तिवारी CSC सेंटर, शिकोहाबाद में उपलब्ध सरकारी एवं डिजिटल सेवाओं और ऑनलाइन अपॉइंटमेंट सहायता की जानकारी।</p>
          </div>
          <div className="services-grid">
            {SERVICES.map((s) => (
              <a href={s.href || "#ai-assistant"} key={s.title} className="service-card">
                <div className="service-icon" style={{ background: s.bg, color: s.color }}>
                  {s.icon}
                </div>
                <h3 style={{ color: s.color }}>{s.title}</h3>
                <p>{s.desc}</p>
              </a>
            ))}
          </div>
        </section>

        {/* GOVERNMENT SERVICES DETAILS */}
        <section id="government-service-details" style={{ margin: "2.5rem 0" }}>
          <div className="section-header">
            <h2>प्रमुख डिजिटल एवं सरकारी सेवाएं — शिकोहाबाद</h2>
            <p style={{ lineHeight: 1.8, textAlign: "left" }}>डिजिटल इंडिया की पहल को आम नागरिकों तक सरल, पारदर्शी और भरोसेमंद तरीके से पहुंचाने के उद्देश्य से <strong>अंकित तिवारी CSC सेंटर, शिकोहाबाद</strong> नागरिकों के लिए सरकारी एवं डिजिटल सेवाओं की ऑनलाइन अपॉइंटमेंट सुविधा और आवेदन मार्गदर्शन उपलब्ध कराता है। केंद्र पुराना बिजली ऑफिस, आगरा रोड, रोडवेज बस स्टैंड के पास, शिकोहाबाद, उत्तर प्रदेश में स्थित है। यहां हिंदी और अंग्रेज़ी दोनों भाषाओं में सहायता उपलब्ध है। नीचे अपॉइंटमेंट चयन के अंतर्गत प्रमुख सेवाओं की श्रेणियां दी गई हैं।</p>
          </div>
          <div className="services-grid">
            {[
              { icon: "🪪", title: "Aadhaar & Identity", items: ["Aadhaar mobile number update", "Aadhaar email ID update", "Aadhaar address / pincode update", "PAN Card", "Voter ID"] },
              { icon: "📄", title: "Certificates & Citizen Services", items: ["Income Certificate", "Caste Certificate", "Residence / Domicile Certificate", "EWS Certificate", "Jeevan Pramaan (Digital Life Certificate)", "मुख्यमंत्री कन्या सुमंगला योजना"] },
              { icon: "🌱", title: "Welfare & Registration", items: ["Ayushman Card", "e-Shram Registration", "PM-KISAN", "FSSAI Registration / License", "GST Registration", "Udyam / MSME Registration"] },
              { icon: "🛡️", title: "Insurance Services / बीमा सेवाएं", items: ["Insurance policy / premium payment", "Insurance renewal", "Life Insurance", "General Insurance", "Health Insurance", "Motor Insurance"] },
              { icon: "🧾", title: "Other CSC Services / अन्य CSC सेवाएं", items: ["Various government forms", "Digital payments", "Online portal assistance", "Other CSC services (subject to availability)"] },
            ].map((group) => (
              <article key={group.title} className="service-card" style={{ cursor: "default" }}>
                <div className="service-icon">{group.icon}</div>
                <h3>{group.title}</h3>
                <ul style={{ textAlign: "left", paddingLeft: "1.25rem", marginTop: "0.75rem" }}>
                  {group.items.map((item) => <li key={item} style={{ marginBottom: "0.35rem" }}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div>
          <p style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
            CSC अपॉइंटमेंट चयन में “Other CSC Service” सहित सेवाएं उपलब्ध हो सकती हैं। सेवा की उपलब्धता, पात्रता, शुल्क, आवश्यक दस्तावेज़ और प्रोसेसिंग समय संबंधित आधिकारिक पोर्टल या केंद्र पर पहले से पुष्टि करें। संदर्भ: <a href="https://jaankari.csccloud.in/" target="_blank" rel="noopener noreferrer">CSC Jaankari Portal</a>.
          </p>
          <div className="about-us-card" style={{ marginTop: "1.25rem" }}>
            <h3>केंद्र का पता, समय और संपर्क</h3>
            <p><strong>पता:</strong> पुराना बिजली ऑफिस, आगरा रोड, रोडवेज बस स्टैंड के पास, शिकोहाबाद, उत्तर प्रदेश — 283135</p>
            <p><strong>समय:</strong> सोमवार से रविवार, सुबह 9:00 बजे से शाम 7:00 बजे तक</p>
            <p><strong>फोन:</strong> <a href="tel:+918937887070">+91-8937887070</a></p>
            <p><strong>ईमेल:</strong> <a href="mailto:support@cscskb.online">support@cscskb.online</a></p>
            <p><strong>वेबसाइट:</strong> <a href="https://www.cscskb.online/">www.cscskb.online</a></p>
          </div>
        </section>

        {/* AI ASSISTANT + MAP */}
        <section id="ai-assistant" className="assistant-section">

          {/* Quick Queries */}
          <div className="quick-panel">
            <h3>Quick Queries</h3>
            <ul className="quick-list">
              {QUICK_QUERIES.map((q) => (
                <li key={q}>
                  <button type="button" className="quick-item" onClick={() => handleQuick(q)}>
                    <span>{q}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" focusable="false"><path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                </li>
              ))}
            </ul>
            <a href="#ai-assistant" className="btn-more-queries">More Queries ↓</a>
          </div>

          {/* Chat Panel */}
          <div className="chat-panel">
            <div className="chat-header">
              <div className="chat-avatar">🤖</div>
              <div className="chat-header-text">
                <h3>AI Knowledge Assistant</h3>
                <p>Ask anything about CSC services, documents, schemes, and more...</p>
              </div>
            </div>

            <div className="chat-messages" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Chat conversation">
              {messages.length === 0 && (
                <div className="msg-bubble msg-user">
                  PAN card ke liye kya documents lagenge?
                </div>
              )}
              {messages.length === 0 && (
                <div className="msg-bubble msg-bot">
                  <div className="msg-bot-header">✦ CSC Assistant</div>
                  {`PAN Card — Required Documents\n\n1. Aadhaar Card (Identity Proof)\n2. Passport Size Photo\n3. Signature (on white paper)\n4. Date of Birth Proof\n5. Address Proof\n\nNote: Documents may vary based on the applicant type. For exact requirements, please verify on the official portal or confirm at CSC center.`}
                  <div className="msg-source">Source: NSDL / UTITSL Official Guidelines</div>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`msg-bubble ${m.type === "user" ? "msg-user" : "msg-bot"}`}>
                  {m.type === "bot" && <div className="msg-bot-header">✦ CSC Assistant</div>}
                  <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSubmit} className="chat-input-row">
              <input
                type="text"
                className="chat-input"
                placeholder="Type your question in Hindi or English..."
                aria-label="Ask the CSC assistant a question"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="chat-send-btn" aria-label="Send question">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>
          </div>

          {/* Map Panel */}
          <div className="map-panel">
            <h3><span className="location-pin">📍</span> Our Location</h3>
            <div className="map-address">
              <h4>CSC, Shikohabad</h4>
              <p>Purana Bijli Office, Agra Road, near Roadways Bus Stand, Shikohabad, Uttar Pradesh 283135</p>
            </div>
            <div className="map-iframe-wrap">
              <iframe
                title="CSC Shikohabad Location"
                src={`https://www.google.com/maps?q=${MAP_QUERY}&output=embed`}
                allowFullScreen={false}
                loading="lazy"
              />
            </div>
            <div className="map-actions">
              <a href={`https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`} target="_blank" rel="noopener noreferrer" className="btn-map btn-map-primary">
                📍 Open in Google Maps
              </a>
              <a href="https://maps.app.goo.gl/WNidZh1cEukiXna88" target="_blank" rel="noopener noreferrer" className="btn-map btn-map-secondary">
                🔵 Get Directions
              </a>
            </div>
          </div>
        </section>

        {/* ORIGINAL GOOGLE REVIEWS + STATS */}
        <section className="reviews-stats" aria-labelledby="google-reviews-heading">
          <div>
            <h2 id="google-reviews-heading" className="reviews-heading"><span aria-hidden="true">💬</span> Google Reviews</h2>
            <p style={{ color: "var(--muted)", margin: "0 0 1rem", lineHeight: 1.6 }}>
              {googleReviews?.rating ? <>Google rating: <strong>{googleReviews.rating.toFixed(1)} / 5</strong> · {googleReviews.totalRatings ?? 0} ratings. Reviews are shown by relevance as provided by Google.</> : "Customer reviews fetched live from Google Maps."}
            </p>
            <div className="reviews-carousel-shell">
              <button type="button" className="reviews-carousel-control" onClick={() => scrollReviews("previous")} aria-label="Previous Google reviews">‹</button>
              <div className="reviews-carousel" ref={reviewsCarouselRef} role="region" aria-label="Google customer reviews" tabIndex={0}>
                {googleReviews?.reviews?.length ? googleReviews.reviews.map((review, index) => (
                  <article key={review.author + "-" + review.published + "-" + index} className="review-card reviews-carousel-card">
                    <div className="reviewer-avatar">{review.photoUrl ? <img src={review.photoUrl} alt="" width="40" height="40" style={{ borderRadius: "50%" }} /> : review.author.slice(0,1)}</div>
                    <div className="review-stars" role="img" aria-label={review.rating + " out of 5 stars"}>{ "★".repeat(Math.max(0, Math.min(5, Math.round(review.rating))))}{ "☆".repeat(5-Math.max(0, Math.min(5, Math.round(review.rating))))}</div>
                    <p className="review-text">{review.text || "Rating submitted without review text."}</p>
                    <div className="review-author-row">
                      <div>
                        <div className="reviewer-name">{review.authorUrl ? <a href={review.authorUrl} target="_blank" rel="noopener noreferrer">{review.author}</a> : review.author}</div>
                        <div className="reviewer-location">{review.published}</div>
                      </div>
                    </div>
                    <a className="review-google-link" href={review.mapsUrl || googleReviews.mapsUrl || GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer">View on Google ↗</a>
                  </article>
                )) : <div className="review-card reviews-carousel-card"><div className="reviewer-name">Google Reviews</div><p className="review-text">{reviewsError || "Loading live reviews…"}</p><a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer">View reviews on Google Maps ↗</a></div>}
              </div>
              <button type="button" className="reviews-carousel-control" onClick={() => scrollReviews("next")} aria-label="Next Google reviews">›</button>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.75rem", marginTop: "0.8rem" }}>Reviews and ratings are provided by Google Maps. Google review policy applies. <a href={googleReviews?.mapsUrl || GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer">View on Google Maps ↗</a></p>
          </div>
          <div className="stats-panel">
            {STATS.map((s) => (<div key={s.label} className={`stat-item ${s.label === "केंद्र का समय" ? "stat-hours" : ""}`}><div className="stat-icon">{s.icon}</div><div className="stat-value">{s.value}</div><div className="stat-label">{s.label}</div></div>))}
          </div>
        </section>
      </div>

      {/* ABOUT US */}
      <section id="about-us" className="about-us-section">
        <div className="section-header">
          <h2>About Us</h2>
          <p>Ankit Tiwari CSC Center — your local partner for Digital India services in Shikohabad.</p>
        </div>
        <div className="about-us-card">
          <h3>Ankit Tiwari CSC Center</h3>
          <p>We help citizens access Common Service Centre (CSC) services, government forms, certificates, digital payments, welfare scheme information, and online assistance.</p>
          <p><strong>Visit us:</strong> Purana Bijli Office, Agra Road, near Roadways Bus Stand, Shikohabad, Uttar Pradesh 283135</p>
          <p><strong>Phone:</strong> +91-8937887070 · <strong>Email:</strong> support@cscskb.online</p>
        </div>
      </section>
      </main>

      {/* FOOTER */}
      <footer id="footer">
        <div className="footer-inner">
          <div className="footer-grid">
            <div className="footer-col">
              <h4>Important Links</h4>
              <ul className="footer-links">
                {[
                  { label: "Official CSC Portal", href: "https://csc.gov.in/" },
                  { label: "PM Kisan Portal", href: "https://pmkisan.gov.in/" },
                  { label: "UIDAI (Aadhaar)", href: "https://uidai.gov.in/" },
                  { label: "Ayushman Bharat", href: "https://pmjay.gov.in/" },
                  { label: "More Links →", href: "#" },
                ].map((l) => (
                  <li key={l.label}><a href={l.href} target="_blank" rel="noopener noreferrer">🔗 {l.label}</a></li>
                ))}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Contact Us</h4>
              <div className="footer-contact-item">
                <span className="contact-icon">📍</span>
                <span>Purana Bijli Office, Agra Road, near Roadways Bus Stand, Shikohabad, Uttar Pradesh 283135</span>
              </div>
              <div className="footer-contact-item">
                <span className="contact-icon">📞</span>
                <span>+91-8937887070</span>
              </div>
              <div className="footer-contact-item">
                <span className="contact-icon">✉️</span>
                <span>support@cscskb.online</span>
              </div>
              <div className="footer-contact-item">
                <span className="contact-icon">✉️</span>
                <span>tiwarijicscs@gmail.com</span>
              </div>
              <div className="footer-contact-item">
                <span className="contact-icon">🕐</span>
                <span>Mon – Sun: 9:00 AM – 7:00 PM</span>
              </div>
            </div>

            <div className="footer-col">
              <h4>Follow Us</h4>
              <div className="social-links">
                {[
                  { icon: <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.2v3h2.8v8h3.5Z"/></svg>, bg: "#1877f2", href: "https://www.facebook.com/profile.php?id=61581329466166" },
                  { icon: "𝕏", bg: "#000000", href: "https://x.com/ankittiwari13" },
                  {
                    icon: <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M20.52 3.48A11.82 11.82 0 0 0 12.07 0C5.5 0 .15 5.35.15 11.92c0 2.1.55 4.15 1.6 5.96L0 24l6.28-1.65a11.9 11.9 0 0 0 5.78 1.48h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.43ZM12.07 21.8a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.73.98.99-3.64-.24-.37a9.88 9.88 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9a9.84 9.84 0 0 1 7 2.9 9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.41c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.31 1.27.5 1.7.64.71.23 1.36.2 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/></svg>,
                    bg: "#25d366",
                    href: "https://wa.me/918937887070",
                    label: "WhatsApp",
                  },
                  { icon: "▶️", bg: "#ff0000", href: "#" },
                  { icon: "📸", bg: "#e1306c", href: "#" },
                ].map((s, i) => (
                  <a
                    key={i}
                    href={s.href}
                    className="social-btn"
                    style={{ background: s.bg + "22" }}
                    aria-label={s.label || (i === 0 ? "Facebook" : i === 1 ? "X" : "Social media")}
                    title={s.label || undefined}
                    target={s.label === "WhatsApp" ? "_blank" : undefined}
                    rel={s.label === "WhatsApp" ? "noopener noreferrer" : undefined}
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>

            <div className="footer-col">
              <h4>Scan & Connect</h4>
              <a href="https://g.page/r/CeLm6K0yGQAjEBE/review" target="_blank" rel="noopener noreferrer" aria-label="Write a Google review for CSC">
                <div className="qr-box qr-box-review">
                  <img
                    src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=https%3A%2F%2Fg.page%2Fr%2FCeLm6K0yGQAjEBE%2Freview"
                    alt="QR code to leave a Google review for CSC"
                    width="220"
                    height="220"
                  />
                </div>
              </a>
              <p style={{ fontSize: "0.75rem", color: "var(--muted)" }}>Scan to leave a Google review</p>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Ankit Tiwari CSC Center. All rights reserved.</span>
            <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
              <a href="/about">About Us</a>
              <a href="/contact">Contact</a>
              <a href="/privacy">Privacy Policy</a>
              <a href="/disclaimer">Disclaimer</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}







