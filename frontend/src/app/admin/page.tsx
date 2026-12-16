"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Appointment = {
  id: string; name: string; mobile: string; service: string; date: string; time: string;
  remarks?: string; status: "BOOKED" | "CONFIRMED" | "COMPLETED" | "CANCELLED"; created_at: string;
};
const STATUSES = ["ALL", "BOOKED", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;

export default function AppointmentAdminPage() {
  const [password, setPassword] = useState("");
  const [setupKey, setSetupKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [mode, setMode] = useState<"login" | "setup" | "forgot">("login");
  const [firstRecoveryCode, setFirstRecoveryCode] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [status, setStatus] = useState("ALL");
  const [date, setDate] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const query = new URLSearchParams();
      if (date) query.set("date", date);
      if (status !== "ALL") query.set("status", status);
      const response = await fetch(`/api/admin/appointments?${query.toString()}`, { cache: "no-store" });
      const payload = await response.json();
      if (response.status === 401) { setLoggedIn(false); throw new Error("Session expired. Please log in again."); }
      if (!response.ok) throw new Error(payload.error || "Could not load bookings.");
      setAppointments(payload.appointments || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load bookings."); }
    finally { setLoading(false); }
  }, [date, status]);

  useEffect(() => { if (loggedIn) void load(); }, [loggedIn, load]);

  async function login(event: FormEvent) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "admin", password, setupKey }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Login failed.");
      setPassword(""); setSetupKey("");
      if (payload.requiresPasswordChange) { setMode("setup"); setFirstRecoveryCode(payload.recoveryCode || ""); }
      else { setLoggedIn(true); setNotice("Admin login successful."); }
    } catch (e) { setError(e instanceof Error ? e.message : "Login failed."); }
    finally { setLoading(false); }
  }

  async function saveNewPassword(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const response = await fetch(mode === "forgot" ? "/api/admin/reset-password" : "/api/admin/password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "forgot" ? { recoveryCode, newPassword } : { newPassword }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not save password.");
      setFirstRecoveryCode(payload.recoveryCode || firstRecoveryCode);
      setRecoveryCode("");
      setNewPassword("");
      setConfirmPassword("");
      setMode("setup");
      setLoggedIn(true);
      setNotice("Password saved. Admin dashboard unlocked.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save password."); }
    finally { setLoading(false); }
  }

  async function updateStatus(id: string, nextStatus: Appointment["status"]) {
    setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/appointments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: nextStatus }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Status update failed.");
      setNotice(`Booking ${id} updated to ${nextStatus}.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Status update failed."); }
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setLoggedIn(false); setAppointments([]); setNotice("Logged out.");
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return appointments;
    return appointments.filter(a => [a.id, a.name, a.mobile, a.service].some(v => v.toLowerCase().includes(q)));
  }, [appointments, search]);

  const counts = useMemo(() => ({
    total: appointments.length,
    booked: appointments.filter(a => a.status === "BOOKED").length,
    confirmed: appointments.filter(a => a.status === "CONFIRMED").length,
    completed: appointments.filter(a => a.status === "COMPLETED").length,
    cancelled: appointments.filter(a => a.status === "CANCELLED").length,
  }), [appointments]);

  if (!loggedIn) return (
    <main style={styles.page}>
      <section style={styles.loginCard}>
        <div style={{ fontSize: 32 }}>📅</div>
        <h1 style={styles.heading}>CSC Appointment Admin</h1>
        <p style={styles.muted}>CSCSKB Online · Secure booking management</p>
        {mode === "login" && <form onSubmit={login} style={{ display: "grid", gap: 14 }}>
          <label style={styles.label}>Username<input value="admin" readOnly style={styles.input} /></label>
          <label style={styles.label}>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required style={styles.input} /></label>
          <label style={styles.label}>First-time setup key (only needed before the admin account is initialized)<input type="password" autoComplete="off" value={setupKey} onChange={e => setSetupKey(e.target.value)} style={styles.input} /></label>
          <button disabled={loading} style={styles.primary}>{loading ? "Please wait…" : "Log in"}</button>
        </form>}
        {mode !== "login" && <form onSubmit={saveNewPassword} style={{ display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0 }}>{mode === "setup" ? "Set your admin password" : "Reset admin password"}</h2>
          {mode === "setup" && firstRecoveryCode && <div style={styles.notice}><strong>Save this recovery code now. It is shown only once:</strong><p style={{ wordBreak: "break-all", fontWeight: 800 }}>{firstRecoveryCode}</p></div>}
          {mode === "forgot" && <label style={styles.label}>Recovery code<input value={recoveryCode} onChange={e => setRecoveryCode(e.target.value)} required style={styles.input} /></label>}
          <label style={styles.label}>New password<input type="password" autoComplete="new-password" minLength={12} value={newPassword} onChange={e => setNewPassword(e.target.value)} required style={styles.input} /></label>
          <label style={styles.label}>Confirm new password<input type="password" autoComplete="new-password" minLength={12} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required style={styles.input} /></label>
          <button disabled={loading} style={styles.primary}>{loading ? "Please wait…" : "Save new password"}</button>
        </form>}
        {mode === "login" && <button type="button" onClick={() => { setMode("forgot"); setError(""); }} style={styles.secondary}>Forgot password?</button>}
        {mode !== "login" && <button type="button" onClick={() => { setMode("login"); setError(""); }} style={styles.secondary}>Back to login</button>}
        {error && <p role="alert" style={styles.error}>{error}</p>}
        <a href="/" style={styles.link}>← Back to website</a>
      </section>
    </main>
  );

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div><p style={styles.kicker}>CSCSKB ONLINE</p><h1 style={styles.heading}>Appointment Dashboard</h1><p style={styles.muted}>Manage customer bookings and appointment status.</p></div>
        <button onClick={logout} style={styles.secondary}>Log out</button>
      </header>
      {error && <p role="alert" style={styles.error}>{error}</p>}
      {notice && <p role="status" style={styles.notice}>{notice}</p>}\n      {firstRecoveryCode && <section style={styles.notice}><strong>Save your new recovery code securely. It will not be shown again:</strong><p style={{ wordBreak: "break-all", fontWeight: 800 }}>{firstRecoveryCode}</p><button type="button" style={styles.secondary} onClick={() => setFirstRecoveryCode("")}>I have saved it</button></section>}
      <section style={styles.stats}>
        {([["Total", counts.total], ["Booked", counts.booked], ["Confirmed", counts.confirmed], ["Completed", counts.completed], ["Cancelled", counts.cancelled]] as const).map(([label, value]) => <div key={label} style={styles.stat}><span style={styles.muted}>{label}</span><strong style={{ fontSize: 26 }}>{value}</strong></div>)}
      </section>
      <section style={styles.toolbar}>
        <input aria-label="Search bookings" placeholder="Search name, mobile, service or booking ID" value={search} onChange={e => setSearch(e.target.value)} style={{ ...styles.input, flex: 1, minWidth: 220 }} />
        <input aria-label="Filter by date" type="date" value={date} onChange={e => setDate(e.target.value)} style={styles.input} />
        <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)} style={styles.input}>{STATUSES.map(s => <option key={s} value={s}>{s === "ALL" ? "All statuses" : s}</option>)}</select>
        <button onClick={() => void load()} style={styles.secondary} disabled={loading}>Refresh</button>
        <button onClick={() => window.location.href = "/api/admin/appointments/export"} style={styles.secondary}>Export CSV</button>
      </section>
      <p style={styles.muted}>{loading ? "Loading bookings…" : `Showing ${filtered.length} of ${appointments.length} bookings`}</p>
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead><tr>{["Booking ID", "Customer", "Mobile", "Service", "Date", "Time", "Status", "Update status"].map(h => <th key={h} style={styles.th}>{h}</th>)}</tr></thead>
          <tbody>
            {filtered.map(a => <tr key={a.id}>
              <td style={styles.td}><strong>{a.id}</strong></td><td style={styles.td}>{a.name}</td><td style={styles.td}>{a.mobile}</td><td style={styles.td}>{a.service}</td><td style={styles.td}>{a.date}</td><td style={styles.td}>{a.time}</td><td style={styles.td}><span style={styles.pill}>{a.status}</span></td>
              <td style={styles.td}><select aria-label={`Update ${a.id}`} value={a.status} onChange={e => void updateStatus(a.id, e.target.value as Appointment["status"])} style={styles.input}>{STATUSES.filter(s => s !== "ALL").map(s => <option key={s} value={s}>{s}</option>)}</select></td>
            </tr>)}
            {!filtered.length && <tr><td colSpan={8} style={{ ...styles.td, textAlign: "center", padding: 32 }}>{loading ? "Loading…" : "No bookings found for these filters."}</td></tr>}
          </tbody>
        </table>
      </div>
      <p style={styles.footnote}>Customer details are visible only after admin authentication. Keep this page private and log out when finished.</p>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#f4f7fb", color: "#152238", padding: "28px clamp(14px, 3vw, 42px)", fontFamily: "Arial, sans-serif" },
  loginCard: { maxWidth: 420, margin: "8vh auto", background: "#fff", borderRadius: 18, padding: 30, boxShadow: "0 12px 40px #10213b14", display: "grid", gap: 16 },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap", marginBottom: 24 },
  heading: { margin: "4px 0", fontSize: 28, fontWeight: 800 },
  kicker: { margin: 0, color: "#2563eb", fontWeight: 800, letterSpacing: 2, fontSize: 12 },
  muted: { color: "#66758b", fontSize: 14, margin: "6px 0 14px" },
  label: { display: "grid", gap: 8, fontWeight: 700, fontSize: 14 },
  input: { border: "1px solid #d5deea", borderRadius: 9, padding: "11px 12px", background: "#fff", color: "#152238", minHeight: 42 },
  primary: { border: 0, borderRadius: 9, padding: 13, background: "#1458c8", color: "#fff", fontWeight: 700, cursor: "pointer" },
  secondary: { border: "1px solid #ccd6e5", borderRadius: 9, padding: "10px 14px", background: "#fff", color: "#24364f", fontWeight: 700, cursor: "pointer" },
  link: { color: "#1458c8", textDecoration: "none", fontSize: 14 },
  error: { background: "#fff0f0", color: "#a12626", padding: 12, borderRadius: 9 },
  notice: { background: "#eaf8ef", color: "#17663a", padding: 12, borderRadius: 9 },
  stats: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 12, marginBottom: 22 },
  stat: { background: "#fff", border: "1px solid #e5eaf1", borderRadius: 13, padding: 16, display: "grid", gap: 8 },
  toolbar: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", background: "#fff", border: "1px solid #e5eaf1", borderRadius: 13, padding: 14, marginBottom: 14 },
  tableWrap: { overflowX: "auto", background: "#fff", border: "1px solid #e5eaf1", borderRadius: 13 },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 1050, fontSize: 13 },
  th: { textAlign: "left", padding: 13, background: "#edf2f8", whiteSpace: "nowrap" },
  td: { borderTop: "1px solid #edf0f5", padding: 12, verticalAlign: "top" },
  pill: { display: "inline-block", borderRadius: 20, padding: "5px 8px", background: "#edf2ff", color: "#214e9b", fontWeight: 700, fontSize: 11 },
  footnote: { color: "#66758b", fontSize: 12, marginTop: 18 },
};
