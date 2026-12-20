"use client";
import { FormEvent, useEffect, useState } from "react";

type SessionState = "checking" | "signed-out" | "signed-in";
type MailActivity = { id: string; recipient: string; subject: string; status: "sent" | "delivered" | "bounced" | "delayed" | "complaint"; createdAt: string; updatedAt: string; detail?: string | null };
type View = "compose" | "activity";

function statusLabel(status: MailActivity["status"]) {
  return ({ sent: "Sent", delivered: "Delivered", bounced: "Bounced", delayed: "Delayed", complaint: "Spam complaint" })[status];
}

export default function Home() {
  const [session, setSession] = useState<SessionState>("checking");
  const [view, setView] = useState<View>("compose");
  const [password, setPassword] = useState("");
  const [to, setTo] = useState("");
  const [senderName, setSenderName] = useState("TopNotchLogs");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState<MailActivity[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");

  async function loadActivity() {
    setActivityLoading(true);
    setActivityError("");
    try {
      const response = await fetch("/api/activity", { cache: "no-store", credentials: "same-origin" });
      if (response.status === 401) { setSession("signed-out"); throw new Error("Your session expired. Please sign in again."); }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load mail activity.");
      setActivity(Array.isArray(data.items) ? data.items : []);
    } catch (error) {
      setActivityError(error instanceof Error ? error.message : "Unable to load mail activity.");
    } finally { setActivityLoading(false); }
  }

  async function checkSession() {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin", signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error("Session check failed.");
      if (data.authenticated) {
        setSession("signed-in");
        void loadActivity();
      } else setSession("signed-out");
    } catch { setSession("signed-out"); }
    finally { window.clearTimeout(timeout); }
  }
  useEffect(() => { void checkSession(); }, []);

  async function login(e: FormEvent) {
    e.preventDefault(); setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in.");
      setPassword(""); setSession("signed-in"); setView("compose"); void loadActivity();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    setSession("signed-out"); setStatus(""); setTo(""); setSubject(""); setContent(""); setActivity([]);
  }
  async function send(e: FormEvent) {
    e.preventDefault(); setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/send", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ to, senderName, subject, content }) });
      const data = await response.json();
      if (response.status === 401) { setSession("signed-out"); throw new Error("Your session expired. Please sign in again."); }
      if (!response.ok) throw new Error(data.error || "Unable to send message.");
      setStatus(data.activitySaved ? "Message sent. Its delivery status will appear in Mail Activity." : "Message sent, but its activity record could not be saved. Please check the storage setup.");
      setTo(""); setSubject(""); setContent("");
      void loadActivity();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  return <main className="shell">
    <aside className="sidebar"><div className="brand"><span className="mark">R</span><div><b>RealLogs</b><small>MAIL WORKSPACE</small></div></div>
      {session === "signed-in" && <><button className={view === "compose" ? "nav active" : "nav"} onClick={() => setView("compose")}>✉　Compose</button><button className={view === "activity" ? "nav active" : "nav"} onClick={() => { setView("activity"); void loadActivity(); }}>◷　Mail Activity</button></>}
      <div className="side-note">SENDING ONLY<br/><span>Outbound email workspace</span></div></aside>
    <section className="main">
      <header><div><p className="eyebrow">WORKSPACE / {session === "signed-in" ? (view === "activity" ? "MAIL ACTIVITY" : "COMPOSE") : "SECURE ACCESS"}</p><h1>{session === "signed-in" ? (view === "activity" ? "Mail Activity" : "New message") : "RealLogs Mail"}</h1><p className="sub">{session === "signed-in" ? (view === "activity" ? "Track the status of your sent messages." : "Send business email securely.") : "Sign in to access your outbound email workspace."}</p></div>{session === "signed-in" && <button className="secondary" onClick={logout}>Sign out</button>}</header>
      {session === "checking" ? <div className="composer">Checking secure session…</div> : session === "signed-out" ? <form className="composer auth-card" onSubmit={login}><div className="form-head"><div><h2>Secure sign in</h2><p>Your session stays active for up to 8 hours.</p></div><span className="tag">PRIVATE</span></div><label>Dashboard password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required /></label><div className="actions"><span className="hint">Protected by a signed, HTTP-only session.</span><button disabled={busy}>{busy ? "Signing in…" : "Sign in　→"}</button></div>{status && <p className="result" role="alert">{status}</p>}</form> : view === "compose" ? <form className="composer" onSubmit={send}><div className="form-head"><div><h2>Compose email</h2><p>Messages are sent from your business email address.</p></div><span className="tag">NEW MESSAGE</span></div><label>Sender name<input value={senderName} onChange={e=>setSenderName(e.target.value)} maxLength={100} placeholder="Your business or team name" required /></label><label>To<input type="email" autoComplete="email" maxLength={254} value={to} onChange={e=>setTo(e.target.value)} placeholder="recipient@example.com" required /></label><label>Subject<input value={subject} onChange={e=>setSubject(e.target.value)} maxLength={200} placeholder="Write a clear subject line" required /></label><label>Message<textarea value={content} onChange={e=>setContent(e.target.value)} maxLength={50000} placeholder="Write your message…" rows={10} required /></label><div className="actions"><span className="hint">Plain-text email · Secure server-side delivery</span><button disabled={busy}>{busy ? "Sending…" : "Send message　↗"}</button></div>{status && <p className="result" role="status">{status}</p>}</form> : <section className="activity-panel">
        <div className="activity-heading"><div><h2>Recent messages</h2><p>Sent messages and delivery updates.</p></div><button className="secondary" onClick={() => void loadActivity()} disabled={activityLoading}>{activityLoading ? "Refreshing…" : "Refresh"}</button></div>
        {activityError && <p className="result" role="alert">{activityError}</p>}
        {activityLoading && activity.length === 0 ? <p className="empty">Loading activity…</p> : activity.length === 0 ? <div className="empty"><strong>No messages yet</strong><span>Your sent messages will appear here.</span></div> : <div className="activity-list">{activity.map(item => <article className="activity-item" key={item.id}><div className="activity-copy"><strong>{item.subject}</strong><span>{item.recipient}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>{item.detail && <small>{item.detail}</small>}</div><span className={"mail-status " + item.status}>{statusLabel(item.status)}</span></article>)}</div>}
        <p className="activity-footnote">“Delivered” means the recipient’s mail server accepted the message. It does not guarantee inbox placement.</p>
      </section>}
      <footer>RealLogs Mail</footer>
    </section>
  </main>;
}
