import { NextRequest, NextResponse } from "next/server";
import { sessionCookieName, sessionCookieOptions, validOrigin } from "@/lib/auth";
export async function POST(request: NextRequest) {
  if (!validOrigin(request.headers.get("origin"))) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookieName, "", { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
