import { NextRequest, NextResponse } from "next/server";
import { createSession, safeEqual, sessionCookieName, sessionCookieOptions, validOrigin } from "@/lib/auth";

export const runtime = "nodejs";
const attempts = new Map<string, number[]>();
function blocked(ip: string) {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((time) => now - time < 15 * 60_000);
  if (recent.length >= 10) { attempts.set(ip, recent); return true; }
  recent.push(now); attempts.set(ip, recent);
  return false;
}
export async function POST(request: NextRequest) {
  if (!validOrigin(request.headers.get("origin"))) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (blocked(ip)) return NextResponse.json({ error: "Too many sign-in attempts. Wait 15 minutes and try again." }, { status: 429 });
  const expected = process.env.MAIL_DASHBOARD_PASSWORD;
  if (!expected || expected.length < 12) return NextResponse.json({ error: "Dashboard authentication is not configured securely." }, { status: 503 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4_000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  const body = await request.json().catch(() => null);
  const supplied = typeof body?.password === "string" ? body.password : "";
  if (!safeEqual(supplied, expected)) return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  const session = createSession();
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(sessionCookieName, session.value, { ...sessionCookieOptions, maxAge: session.maxAge });
  return response;
}