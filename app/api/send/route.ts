import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const password = process.env.MAIL_DASHBOARD_PASSWORD;
    const supplied = request.headers.get("x-dashboard-password");
    if (!password || !supplied || supplied !== password) return NextResponse.json({ error: "Invalid dashboard password." }, { status: 401 });
    const token = process.env.ZEPTOMAIL_API_TOKEN;
    const from = process.env.ZEPTOMAIL_FROM_EMAIL;
    if (!token || !from) return NextResponse.json({ error: "Mail service is not configured." }, { status: 503 });
    const body = await request.json();
    const to = String(body.to || "").trim();
    const subject = String(body.subject || "").trim();
    const content = String(body.content || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !subject || !content || subject.length > 200 || content.length > 50000) return NextResponse.json({ error: "Please provide a valid recipient, subject, and message." }, { status: 400 });
    const response = await fetch("https://api.zeptomail.com/v1.1/email", {
      method: "POST",
      headers: { "accept": "application/json", "content-type": "application/json", "authorization": token.startsWith("Zoho-enczapikey") ? token : `Zoho-enczapikey ${token}` },
      body: JSON.stringify({ from: { address: from, name: process.env.ZEPTOMAIL_FROM_NAME || "RealLogs" }, to: [{ email_address: { address: to } }], subject, textbody: content })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return NextResponse.json({ error: "ZeptoMail rejected the message.", details: result }, { status: 502 });
    return NextResponse.json({ ok: true, messageId: result?.data?.[0]?.message_id || result?.request_id || null });
  } catch {
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}