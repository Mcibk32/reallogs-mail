import { NextRequest, NextResponse } from "next/server";
import { hasSession, validOrigin } from "@/lib/auth";
import { randomUUID } from "node:crypto";
import { addMailActivity } from "@/lib/activity";
export const runtime = "nodejs";

const recentSends = new Map<string, number[]>();
function rateLimited(key: string) {
  const now = Date.now();
  const recent = (recentSends.get(key) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 5) { recentSends.set(key, recent); return true; }
  recent.push(now); recentSends.set(key, recent);
  if (recentSends.size > 2000) for (const [id, times] of recentSends) if (!times.some((time) => now - time < 60_000)) recentSends.delete(id);
  return false;
}
export async function POST(request: NextRequest) {
  if (!validOrigin(request.headers.get("origin"))) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  if (!(await hasSession())) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) return NextResponse.json({ error: "Sending limit reached. Please wait a minute before trying again." }, { status: 429 });
  const token = process.env.ZEPTOMAIL_API_TOKEN;
  const from = process.env.ZEPTOMAIL_FROM_EMAIL;
  if (!token || !from) return NextResponse.json({ error: "Mail delivery is not configured. Contact the administrator." }, { status: 503 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 60_000) return NextResponse.json({ error: "Message is too large." }, { status: 413 });
  const body = await request.json().catch(() => null);
  const to = typeof body?.to === "string" ? body.to.trim() : "";
  const senderName = typeof body?.senderName === "string" ? body.senderName.trim() : (process.env.ZEPTOMAIL_FROM_NAME || "RealLogs");
  const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || to.length > 254 || !senderName || senderName.length > 100 || /[\r\n\x00-\x1f\x7f]/.test(senderName) || !subject || subject.length > 200 || !content || content.length > 50_000) {
    return NextResponse.json({ error: "Enter a valid recipient, subject, and message." }, { status: 400 });
  }
  const activityId = randomUUID();
  try {
    const response = await fetch("https://api.zeptomail.com/v1.1/email", {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json", authorization: token.startsWith("Zoho-enczapikey") ? token : `Zoho-enczapikey ${token}` },
      body: JSON.stringify({ from: { address: from, name: senderName }, to: [{ email_address: { address: to } }], subject, textbody: content, client_reference: activityId }),
      signal: AbortSignal.timeout(15_000)
    });
    if (!response.ok) {
      const providerMessage = await response.text().catch(() => "");
      console.error("ZeptoMail delivery rejected", response.status, providerMessage.slice(0, 1000));
      return NextResponse.json({ error: response.status === 429 ? "The mail provider is temporarily rate limiting requests." : "ZeptoMail could not accept this message. Check sender verification and API configuration." }, { status: 502 });
    }
    const result = await response.json().catch(() => ({}));
    const messageId = result?.data?.[0]?.message_id || result?.request_id || null;
    let activitySaved = false;
    try {
      await addMailActivity({ id: activityId, recipient: to, subject, status: "sent", providerReference: messageId });
      activitySaved = true;
    } catch (storageError) {
      console.error("Mail was accepted but activity could not be saved", storageError);
    }
    return NextResponse.json({ ok: true, messageId, activitySaved });
  } catch (error) {
    console.error("ZeptoMail request failed", error);
    return NextResponse.json({ error: "Could not reach the mail provider. Please try again." }, { status: 502 });
  }
}