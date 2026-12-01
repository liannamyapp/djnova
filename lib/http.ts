import "server-only";
import { NextResponse } from "next/server";
import { isAdmin } from "./auth";

export const ok = (data: unknown = { ok: true }, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const int = (v: unknown, min: number, max: number, def: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
export const phoneDigits = (s: string) => s.replace(/\D/g, "");

/** Wraps an admin route: 401 unless logged in, 500 with message on errors. */
export function admin(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    if (!(await isAdmin())) return fail("Մուտք չկա", 401);
    return safe(handler)(req);
  };
}

export function safe(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      return await handler(req);
    } catch (e) {
      console.error(e);
      return fail(e instanceof Error && e.message === "busy" ? "Այս օրն արդեն զբաղված է" : "Սերվերի սխալ, փորձիր կրկին", 500);
    }
  };
}
