"use client";

import React, { useState, useEffect, useRef } from "react";

const UPDATES = [];

const SERVICES = [
  { icon: "📋", color: "#ff8a00", bg: "rgba(255,138,0,0.15)", title: "Government Forms", desc: "Explore CSC government services, documents, and application assistance", href: "#government-service-details" },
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

const GOOGLE_REVIEW_LINKS = [
  "https://goo.gl/maps/fZLAF6D1YU73jQDi8?g_st=ac",
  "https://goo.gl/maps/CLd6mv4RWdHCNJ617",
  "https://goo.gl/maps/awXLDkE8c6J2THnh7?g_st=ac",
  "https://goo.gl/maps/UDq8h9C64CSBzkXaA?g_st=ac",
  "https://goo.gl/maps/pAEaUpdM3umPcq8a6?g_st=ac",
  "https://goo.gl/maps/YfbiCDVz5Fmp9DW26?g_st=ac",
  "https://goo.gl/maps/r2D3m7TmiPEHRmfaA?g_st=ac",
  "https://goo.gl/maps/XKqSTNqW6cbMdx1X9?g_st=ac",
  "https://goo.gl/maps/ZNyS6TroLy9YdsHA7?g_st=ac",
  "https://goo.gl/maps/JGjK3jVzB1ZPU8DP9?g_st=ac",
];

const STATS = [
  { icon: "📋", value: "CSC", label: "Service Guidance" },
  { icon: "🗣️", value: "Hindi / English", label: "Languages" },
  { icon: "🕘", value: "9 AM – 7 PM", label: "Listed Center Hours" },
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
  const [messages, setMessages] = useState<{ type: "user" | "bot"; text: string }[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [schemeUpdates, setSchemeUpdates] = useState<Array<{ title: string; url?: string; date?: string }>>([]);
  const [googleReviews, setGoogleReviews] = useState<{ configured: boolean; placeName?: string; rating?: number | null; reviewCount?: number | null; reviews: Array<{ name: string; photoUri?: string | null; uri?: string | null; rating?: number | null; text: string; relativeTime?: string; publishTime?: string | null }> }>({ configured: false, reviews: [] });
  const audioRef = useRef<HTMLAudioElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/google-reviews", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Google reviews unavailable")))
      .then((data) => { if (!cancelled && Array.isArray(data.reviews)) setGoogleReviews(data); })
      .catch(() => { if (!cancelled) setGoogleReviews({ configured: false, reviews: [] }); });
    return () => { cancelled = true; };
  }, []);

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

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
    else { audioRef.current.play(); setIsPlaying(true); }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const userMsg = query.trim();
    setMessages(prev => [
      ...prev,
      { type: "user", text: userMsg },
      { type: "bot", text: getServiceAnswer(userMsg) },
    ]);
    setQuery("");
  };

  const handleQuick = (q: string) => {
    setQuery(q);
    const userMsg = q;
    setMessages(prev => [
      ...prev,
      { type: "user", text: userMsg },
      { type: "bot", text: getServiceAnswer(userMsg) },
    ]);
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
      </nav>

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

      <main id="main-content" tabIndex={-1}>
      <div className="container">

        {/* HERO */}
        <section className="hero-section">
          <div className="panel">
            <div>
              <p className="hero-welcome">Welcome to</p>
              <h1 className="hero-csc">CSC</h1>
              <h2 className="hero-center-name">Ankit Tiwari CSC Center</h2>
              <p className="hero-tagline">
                Local CSC service assistance and information about Digital India services, government schemes, and online solutions. Official government services are provided through their respective portals.
              </p>
              <div className="hero-badges">
                <div className="hero-badge">
                  <span>🛡️</span>
                  <div><b>Local</b><span>CSC Center</span></div>
                </div>
                <div className="hero-badge">
                  <span>📋</span>
                  <div><b>CSC</b><span>Service Guidance</span></div>
                </div>
                <div className="hero-badge">
                  <span>⚡</span>
                  <div><b>Online</b><span>Service Information</span></div>
                </div>
                <div className="hero-badge">
                  <span>🔒</span>
                  <div><b>Privacy</b><span>Information</span></div>
                </div>
              </div>
            </div>
            <div className="cta-group">
              <a href="#services" className="btn btn-primary">🗂️ Explore Services</a>
              <a href="https://maps.app.goo.gl/WNidZh1cEukiXna88" target="_blank" rel="noopener noreferrer" className="btn btn-secondary">📍 Get Directions</a>
              <a href="#ai-assistant" className="btn btn-secondary">🤖 Ask AI Assistant</a>
            </div>
          </div>

          <aside className="panel local-center-card">
            <div>
              <span className="center-badge">✦ Your Local CSC Center</span>
              <div className="center-header">
                <img src="/photo.jpg" alt="Ankit Tiwari" className="center-photo" />
                <div>
                  <div className="center-name">
                    Ankit Tiwari CSC Center
                    
                  </div>
                  <p className="center-sub">Digital India • Power To Empower</p>
                </div>
              </div>
              <ul className="center-features">
                {[
                  { icon: "📋", color: "#ff8a00", bg: "rgba(255,138,0,0.15)", text: "Government Forms & Certificates" },
                  { icon: "🎓", color: "#0b72e7", bg: "rgba(11,114,231,0.15)", text: "Scheme & Document Guidance" },
                  { icon: "💳", color: "#78d64b", bg: "rgba(120,214,75,0.15)", text: "Online Payment & Applications" },
                  { icon: "🗣️", color: "#a78bfa", bg: "rgba(167,139,250,0.15)", text: "Support in Hindi & English" },
                  { icon: "⚡", color: "#ffc107", bg: "rgba(255,193,7,0.15)", text: "Quick, Transparent & Reliable" },
                ].map((f) => (
                  <li key={f.text}>
                    <span className="feature-icon" aria-hidden="true" style={{ background: f.bg, color: f.color }}>{f.icon}</span>
                    {f.text}
                  </li>
                ))}
              </ul>
            </div>
            <img src="/storefront.png" alt="CSC Shikohabad Center" className="storefront-img" fetchPriority="high" decoding="async" />
          </aside>
        </section>

        {/* SERVICES */}
        <section id="services">
          <div className="section-header">
            <h2>Our Key Services</h2>
            <p>Local CSC assistance for services offered through official government portals</p>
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
            <h2>Government Services at CSC</h2>
            <p>Services available through the appointment selection. Availability depends on portal access, authorization, and the relevant department.</p>
          </div>
          <div className="services-grid">
            {[
              { icon: "🪪", title: "Aadhaar & Identity", items: ["Aadhaar mobile number update", "Aadhaar email ID update", "Aadhaar address / pincode update", "PAN Card", "Voter ID"] },
              { icon: "📄", title: "Certificates & Citizen Services", items: ["Income Certificate", "Caste Certificate", "Residence / Domicile Certificate", "EWS Certificate", "Jeevan Pramaan (Digital Life Certificate)", "मुख्यमंत्री कन्या सुमंगला योजना"] },
              { icon: "🌱", title: "Welfare & Registration", items: ["Ayushman Card", "e-Shram Registration", "PM-KISAN", "FSSAI Registration / License", "GST Registration", "Udyam / MSME Registration"] },
              { icon: "🛡️", title: "Insurance Services", items: ["Insurance policy / premium payment", "Insurance renewal", "Life Insurance", "General Insurance", "Health Insurance", "Motor Insurance"] },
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
            CSC appointment options include these services and “Other CSC Service.” Specific service access, eligibility, fees, documents, and processing times must be confirmed with the official service portal or at the center. Reference: <a href="https://jaankari.csccloud.in/" target="_blank" rel="noopener noreferrer">CSC Jaankari Portal</a>.
          </p>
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

        {/* LIVE GOOGLE REVIEWS */}
        <section className="reviews-stats" aria-labelledby="google-reviews-heading">
          <div>
            <h2 id="google-reviews-heading" className="reviews-heading"><span aria-hidden="true">💬</span> Google Reviews</h2>
            {googleReviews.configured && googleReviews.rating != null && (
              <p className="reviews-summary" aria-label="Google rating summary">
                <strong>{googleReviews.rating.toFixed(1)} ★</strong>
                {googleReviews.reviewCount != null ? ` · ${googleReviews.reviewCount} Google reviews` : ""}
                {googleReviews.placeName ? ` · ${googleReviews.placeName}` : ""}
              </p>
            )}
            {googleReviews.reviews.length > 0 ? (
              <div className="reviews-grid">
                {googleReviews.reviews.map((review, index) => (
                  <article className="review-card" key={review.publishTime || `${review.name}-${index}`}>
                    <div className="reviewer-avatar" aria-hidden="true">{review.name.slice(0, 1).toUpperCase()}</div>
                    <div className="reviewer-name">{review.name}</div>
                    {review.rating != null && <div className="review-rating" aria-label={`${review.rating} out of 5 stars`}>{review.rating} ★</div>}
                    {review.text && <p className="review-text">{review.text}</p>}
                    {review.relativeTime && <div className="reviewer-location">{review.relativeTime}</div>}
                    {review.uri && <a href={review.uri} target="_blank" rel="noopener noreferrer">View reviewer on Google</a>}
                  </article>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--muted)", margin: "0 0 1rem", lineHeight: 1.6 }}>
                {googleReviews.configured ? "No reviews were returned by Google at this time." : "Live Google reviews are not configured yet. Please read or write a review on Google Maps."}
              </p>
            )}
            <p className="google-attribution" style={{ fontSize: "0.85rem", color: "var(--muted)", marginTop: "0.75rem" }}>Reviews provided by Google Maps.</p>
            <a href="https://g.page/r/CeLm6K0yGQAjEBE/review" target="_blank" rel="noopener noreferrer" className="btn btn-secondary" aria-label="Read or write a review on Google Maps">Read or write a Google review ↗</a>
          </div>
          <div className="stats-panel">
            {STATS.map((s) => (
              <div key={s.label} className="stat-item">
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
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
          <p>We provide local assistance with Common Service Centre (CSC) services, government forms, certificates, digital payments, welfare scheme information, and online applications. Ankit Tiwari CSC Center is a local assistance center, not a government department; final eligibility, approvals, and service availability are determined by the relevant official portal or authority.</p>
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
                  { icon: "💬", bg: "#25d366", href: "#" },
                  { icon: "▶️", bg: "#ff0000", href: "#" },
                  { icon: "📸", bg: "#e1306c", href: "#" },
                ].map((s, i) => (
                  <a key={i} href={s.href} className="social-btn" style={{ background: s.bg + "22" }}>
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







