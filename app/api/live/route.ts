import { db } from "@/lib/db";
import { body, fail, int, ok, safe, str } from "@/lib/http";

export const dynamic = "force-dynamic";

async function state() {
  const s = db();
  const [queue, poll] = await Promise.all([s.listQueue(), s.getPoll()]);
  queue.sort((a, b) => Number(b.vip) - Number(a.vip) || b.votes - a.votes || a.created_at.localeCompare(b.created_at));
  return { queue, poll };
}

export const GET = safe(async () => ok(await state()));

export const POST = safe(async (req) => {
  const b = await body(req);
  const s = db();
  if (b.action === "request") {
    const song = str(b.song, 80);
    if (!song) return fail("Գրիր երգի անունը");
    await s.addRequest({ song, tbl: String(int(b.tbl, 1, 99, 1)), from_name: str(b.from, 30), msg: str(b.msg, 100), vip: b.vip === true });
  } else if (b.action === "vote") {
    await s.voteRequest(int(b.id, 0, Number.MAX_SAFE_INTEGER, 0));
  } else if (b.action === "poll") {
    const poll = await s.getPoll();
    const g = str(b.genre, 30);
    if (!(g in poll)) return fail("Սխալ ժանր");
    await s.votePoll(g);
  } else return fail("Սխալ գործողություն");
  return ok(await state());
});
