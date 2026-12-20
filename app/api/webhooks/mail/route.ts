import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { updateMailActivityByReference } from "@/lib/activity";

export const runtime = "nodejs";

// ZeptoMail checks endpoint reachability before saving the webhook.
export async function GET() {
  return NextResponse.json({ ok: true, service: "mail-events" }, { status: 200 });
}

function validSignature(raw: string, header: string | null, key: string) {
  if (!header) return false;
  const parts: Record<string, string> = {};
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator >= 0) parts[part.slice(0, separator).trim()] = part.slice(separator + 1).trim();
  }
  if (parts["s-algorithm"] !== "HmacSHA256" || !parts.ts || !parts.s) return false;
  const timestamp = Number(parts.ts);
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() - timestamp) > 5 * 60 * 1000) return false;
  try {
    const supplied = Buffer.from(decodeURIComponent(parts.s), "base64");
    const expected = createHmac("sha256", key).update(raw).digest();
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  } catch { return false; }
}

export async function POST(request: NextRequest) {
  const key = process.env.MAIL_WEBHOOK_AUTH_KEY;
  if (!key || key.length < 24) return NextResponse.json({ error: "Webhook authentication is not configured." }, { status: 503 });
  const raw = await request.text();
  if (raw.length > 100_000) return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  if (!validSignature(raw, request.headers.get("producer-signature"), key)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });

  try {
    // Zoho CPaaS posts a form field named data containing URL-encoded JSON.
    const form = new URLSearchParams(raw);
    const encodedData = form.get("data");
    const payload = encodedData ? JSON.parse(encodedData) : JSON.parse(raw);
    const names = Array.isArray(payload?.event_name) ? payload.event_name : [payload?.event_name];
    const messages = Array.isArray(payload?.event_message) ? payload.event_message : [payload?.event_message];
    let updated = 0;
    for (const message of messages) {
      const reference = String(message?.email_info?.client_reference || "");
      if (!reference) continue;
      const eventName = String(message?.event_data?.object || message?.email_info?.object || names[0] || "").toLowerCase();
      const details = message?.event_data?.details;
      let patch: { status: "delivered" | "bounced" | "delayed" | "complaint"; detail?: string } | null = null;
      if (eventName.includes("delivered")) patch = { status: "delivered" };
      else if (eventName.includes("hardbounce")) patch = { status: "bounced", detail: String(details?.reason || details?.diagnostic_message || "The recipient mail server rejected the message.").slice(0, 300) };
      else if (eventName.includes("softbounce")) patch = { status: "delayed", detail: String(details?.reason || "Temporary delivery issue; the provider may retry.").slice(0, 300) };
      else if (eventName.includes("fbl_complaint") || eventName.includes("feedback")) patch = { status: "complaint", detail: "The recipient marked this email as spam." };
      if (patch && await updateMailActivityByReference(reference, patch)) updated++;
    }
    return NextResponse.json({ ok: true, updated });
  } catch (error) {
    console.error("Mail webhook processing failed", error);
    return NextResponse.json({ error: "Webhook could not be processed." }, { status: 400 });
  }
}
