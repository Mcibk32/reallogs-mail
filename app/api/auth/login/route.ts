import { NextRequest, NextResponse } from "next/server";
import { createSession, safeEqual, sessionCookieName, sessionCookieOptions, validOrigin } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  if (!validOrigin(request.headers.get("origin"))) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  const expected = process.env.MAIL_DASHBOARD_PASSWORD;
  if (!expected || expected.length < 12) return NextResponse.json({ error: "Dashboard authentication is not configured securely." }, { status: 503 });
  const body = await request.json().catch(() => null);
  const supplied = typeof body?.password === "string" ? body.password : "";
  if (!safeEqual(supplied, expected)) return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  const session = createSession();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookieName, session.value, { ...sessionCookieOptions, maxAge: session.maxAge });
  return response;
}
