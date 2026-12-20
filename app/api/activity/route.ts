import { NextRequest, NextResponse } from "next/server";
import { hasSession, validOrigin } from "@/lib/auth";
import { listMailActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!validOrigin(request.headers.get("origin"))) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  if (!(await hasSession())) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  try {
    return NextResponse.json({ items: await listMailActivity() }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Mail activity read failed", error);
    return NextResponse.json({ error: "Mail activity is temporarily unavailable." }, { status: 503 });
  }
}
