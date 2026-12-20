"use client";
import { FormEvent, useEffect, useState } from "react";

type SessionState = "checking" | "signed-out" | "signed-in";
export default function Home() {
  const [session, setSession] = useState<SessionState>("checking");
  const [password, setPassword] = useState("");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function checkSession() {
    try {
      const response = await Promise.race([
        fetch("/api/auth/session", { cache: "no-store" }),
        new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("Session check timed out.")), 10000))
      ]);
      const data = await response.json();
      setSession(data.authenticated ? "signed-in" : "signed-out");
    } catch { setSession("signed-out"); }
  }
  useEffect(() => { void checkSession(); }, []);

  async function login(e: FormEvent) {
    e.preventDefault(); setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in.");
      setPassword(""); setSession("signed-in");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession("signed-out"); setStatus(""); setTo(""); setSubject(""); setContent("");
  }
  async function send(e: FormEvent) {
    e.preventDefault(); setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, subject, content }) });
      const data = await response.json();
      if (response.status === 401) { setSession("signed-out"); throw new Error("Your session expired. Please sign in again."); }
      if (!response.ok) throw new Error(data.error || "Unable to send message.");
      setStatus("Message sent successfully."); setTo(""); setSubject(""); setContent("");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  return <main className="shell">
    <aside className="sidebar"><div className="brand"><span className="mark">R</span><div><b>RealLogs</b><small>MAIL WORKSPACE</small></div></div><div className="nav active">✉　Compose</div><div className="side-note">SENDING ONLY<br/><span>Outbound email workspace</span></div></aside>
    <section className="main">
      <header><div><p className="eyebrow">WORKSPACE / {session === "signed-in" ? "COMPOSE" : "SECURE ACCESS"}</p><h1>{session === "signed-in" ? "New message" : "RealLogs Mail"}</h1><p className="sub">{session === "signed-in" ? "Send business email securely." : "Sign in to access your outbound email workspace."}</p></div>{session === "signed-in" && <button className="secondary" onClick={logout}>Sign out</button>}</header>
      {session === "checking" ? <div className="composer">Checking secure session…</div> : session === "signed-out" ? <form className="composer auth-card" onSubmit={login}><div className="form-head"><div><h2>Secure sign in</h2><p>Your session stays active for up to 8 hours.</p></div><span className="tag">PRIVATE</span></div><label>Dashboard password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required /></label><div className="actions"><span className="hint">Protected by a signed, HTTP-only session.</span><button disabled={busy}>{busy ? "Signing in…" : "Sign in　→"}</button></div>{status && <p className="result" role="alert">{status}</p>}</form> : <form className="composer" onSubmit={send}><div className="form-head"><div><h2>Compose email</h2><p>Messages are sent from your business email address.</p></div><span className="tag">NEW MESSAGE</span></div><label>To<input type="email" autoComplete="email" maxLength={254} value={to} onChange={e=>setTo(e.target.value)} placeholder="recipient@example.com" required /></label><label>Subject<input value={subject} onChange={e=>setSubject(e.target.value)} maxLength={200} placeholder="Write a clear subject line" required /></label><label>Message<textarea value={content} onChange={e=>setContent(e.target.value)} maxLength={50000} placeholder="Write your message…" rows={10} required /></label><div className="actions"><span className="hint">Plain-text email · Secure server-side delivery</span><button disabled={busy}>{busy ? "Sending…" : "Send message　↗"}</button></div>{status && <p className="result" role="status">{status}</p>}</form>}
      <footer>RealLogs Mail</footer>
    </section>
  </main>;
}