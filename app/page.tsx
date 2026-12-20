"use client";
import { useState } from "react";
export default function Home() {
  const [password, setPassword] = useState("");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/send", { method: "POST", headers: { "Content-Type": "application/json", "x-dashboard-password": password }, body: JSON.stringify({ to, subject, content }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send message");
      setStatus("Message accepted by ZeptoMail."); setTo(""); setSubject(""); setContent("");
    } catch (err) { setStatus(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  return <main className="shell"><aside className="sidebar"><div className="brand"><span className="mark">R</span><div><b>RealLogs</b><small>MAIL WORKSPACE</small></div></div><div className="nav active">✉　Compose</div><div className="side-note">SENDING ONLY<br/><span>Outbound email workspace</span></div></aside><section className="main"><header><div><p className="eyebrow">WORKSPACE / COMPOSE</p><h1>New message</h1><p className="sub">Send transactional and business emails through ZeptoMail.</p></div><span className="status"><i/> Service workspace</span></header><form className="composer" onSubmit={send}><div className="form-head"><div><h2>Compose email</h2><p>Messages are sent using your verified sender identity.</p></div><span className="tag">NEW MESSAGE</span></div><label>Dashboard password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your dashboard password" required /></label><label>To<input type="email" value={to} onChange={e=>setTo(e.target.value)} placeholder="recipient@example.com" required /></label><label>Subject<input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Write a clear subject line" required /></label><label>Message<textarea value={content} onChange={e=>setContent(e.target.value)} placeholder="Write your message…" rows={9} required /></label><div className="actions"><span className="hint">Sending is handled securely on the server.</span><button disabled={busy}>{busy ? "Sending…" : "Send message　↗"}</button></div>{status && <p className="result" role="status">{status}</p>}</form><footer>RealLogs Mail <span>·</span> Powered by ZeptoMail</footer></section></main>;
}