import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "rlm_session";
const TTL_SECONDS = 60 * 60 * 8;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
  return value;
}
function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}
export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function validOrigin(origin: string | null) {
  const appUrl = process.env.APP_URL;
  if (!origin || !appUrl) return false;
  try { return new URL(origin).origin === new URL(appUrl).origin; } catch { return false; }
}
export function createSession() {
  const expires = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = String(expires);
  return { value: payload + "." + sign(payload), maxAge: TTL_SECONDS };
}
export function verifySessionValue(value?: string) {
  if (!value) return false;
  const [expires, signature, extra] = value.split(".");
  if (!expires || !signature || extra || !/^\d+$/.test(expires)) return false;
  if (Number(expires) <= Math.floor(Date.now() / 1000)) return false;
  return safeEqual(signature, sign(expires));
}
export async function hasSession() {
  const jar = await cookies();
  return verifySessionValue(jar.get(COOKIE)?.value);
}
export const sessionCookieName = COOKIE;
export const sessionCookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge: TTL_SECONDS };
