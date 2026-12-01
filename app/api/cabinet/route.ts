import { Booking, TimelineRow } from "@/lib/config";
import { db } from "@/lib/db";
import { body, fail, ok, phoneDigits, safe, str } from "@/lib/http";

export const dynamic = "force-dynamic";

const MOMENTS = ["entrance", "dance", "cake", "last"];

/** The client proves ownership with the booking code + the last 4 digits of the phone. */
async function find(b: Record<string, unknown>) {
  const code = str(b.code, 12).toUpperCase();
  const last4 = phoneDigits(str(b.phone, 20)).slice(-4);
  if (!code || last4.length < 4) return null;
  const bk = await db().getBooking(code);
  if (!bk || phoneDigits(bk.phone).slice(-4) !== last4) return null;
  return bk;
}

const pub = (b: Booking) => ({
  id: b.id, type: b.type, date: b.date, time: b.time, hours: b.hours, venue: b.venue, addr: b.addr, pkg: b.pkg, guests: b.guests,
  name: b.name, status: b.status, total: b.total, prepay: b.prepay, must: b.must, never: b.never, moments: b.moments, timeline: b.timeline,
});

export const POST = safe(async (req) => {
  const bk = await find(await body(req));
  if (!bk) return fail("Կոդը կամ հեռախոսը սխալ է", 404);
  return ok(pub(bk));
});

const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").map((x) => (x as string).trim().slice(0, 80)).filter(Boolean).slice(0, 60) : []);

export const PATCH = safe(async (req) => {
  const b = await body(req);
  const bk = await find(b);
  if (!bk) return fail("Կոդը կամ հեռախոսը սխալ է", 404);
  if (bk.status === "cancelled" || bk.status === "done") return fail("Այս ամրագրումը այլևս հնարավոր չէ փոխել", 403);
  const moments: Record<string, string> = {};
  const mIn = (b.moments ?? {}) as Record<string, unknown>;
  for (const k of MOMENTS) moments[k] = str(mIn[k], 80);
  const timeline: TimelineRow[] = Array.isArray(b.timeline)
    ? (b.timeline as unknown[]).slice(0, 30).map((r) => {
        const a = Array.isArray(r) ? r : [];
        return [str(a[0], 5), str(a[1], 60), str(a[2], 60)] as TimelineRow;
      })
    : [];
  const up = await db().updateBooking(bk.id, { must: list(b.must), never: list(b.never), moments, timeline });
  return ok(up ? pub(up) : null);
});
