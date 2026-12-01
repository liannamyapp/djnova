import { EVN } from "@/lib/config";
import { db } from "@/lib/db";
import { body, fail, int, ok, safe, str } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = safe(async () => {
  const list = await db().listReviews(false);
  return ok(list.map(({ id, name, ev, stars, txt, created_at }) => ({ id, name, ev, stars, txt, created_at })));
});

export const POST = safe(async (req) => {
  const b = await body(req);
  const name = str(b.name, 40);
  const txt = str(b.txt, 500);
  const ev = str(b.ev, 20);
  if (name.length < 2 || txt.length < 3) return fail("Լրացրու անունը և կարծիքը");
  if (!(ev in EVN)) return fail("Ընտրիր միջոցառումը");
  await db().addReview({ name, txt, ev, stars: int(b.stars, 1, 5, 5) });
  return ok({ ok: true }, 201);
});
