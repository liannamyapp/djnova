import { isDemoPassword } from "@/lib/auth";
import { STATUS, Status } from "@/lib/config";
import { db } from "@/lib/db";
import { admin, body, fail, ok, str } from "@/lib/http";
import { notifyStatus } from "@/lib/notify";

export const dynamic = "force-dynamic";

export const GET = admin(async () => {
  const s = db();
  const [bookings, blocked] = await Promise.all([s.listBookings(), s.listBlocked()]);
  return ok({ bookings, blocked, mode: s.mode, demoPassword: isDemoPassword() });
});

export const PATCH = admin(async (req) => {
  const b = await body(req);
  const id = str(b.id, 12);
  const status = str(b.status, 12) as Status;
  if (!(status in STATUS)) return fail("Սխալ կարգավիճակ");
  const s = db();
  const cur = await s.getBooking(id);
  if (!cur) return fail("Ամրագրումը չգտնվեց", 404);
  if (cur.status === "cancelled" && status !== "cancelled") {
    const busy = await s.busyDates();
    if (busy.includes(cur.date)) return fail("Այս օրն արդեն զբաղված է այլ ամրագրմամբ", 409);
  }
  const up = await s.updateBooking(id, { status });
  if (up && cur.status !== status) await notifyStatus(up, STATUS[status]);
  return ok(up);
});

export const DELETE = admin(async (req) => {
  const id = new URL(req.url).searchParams.get("id") || "";
  await db().deleteBooking(id);
  return ok();
});
