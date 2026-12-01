import { db } from "@/lib/db";
import { ok, safe } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = safe(async () => {
  const s = db();
  return ok({ busy: await s.busyDates(), mode: s.mode });
});
