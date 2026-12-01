import { db } from "@/lib/db";
import { admin, body, fail, int, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

export const PATCH = admin(async (req) => {
  const b = await body(req);
  const s = db();
  if (b.action === "played") await s.markPlayed(int(b.id, 0, Number.MAX_SAFE_INTEGER, 0));
  else if (b.action === "clear") await s.clearQueue();
  else if (b.action === "resetPoll") await s.resetPoll();
  else return fail("Սխալ գործողություն");
  return ok();
});
