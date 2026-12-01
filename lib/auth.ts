import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "nova_admin";
const MAX_AGE = 60 * 60 * 12; // 12 hours

const secret = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "nova-demo-secret";
/** Without ADMIN_PASSWORD the demo PIN 1234 works, so the demo can be explored. */
export const adminPassword = () => process.env.ADMIN_PASSWORD || "1234";
export const isDemoPassword = () => !process.env.ADMIN_PASSWORD;

const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("hex");

function safeEq(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(p: string) {
  return safeEq(sign("pw:" + p), sign("pw:" + adminPassword()));
}

export async function setSession() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(COOKIE, exp + "." + sign(exp), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || !safeEq(sig, sign(exp))) return false;
  return Number(exp) > Date.now();
}
