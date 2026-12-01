import { db } from "@/lib/db";
import { admin, body, fail, isDate, ok, str } from "@/lib/http";

export const dynamic = "force-dynamic";

export const POST = admin(async (req) => {
  const date = str((await body(req)).date, 10);
  if (!isDate(date)) return fail("Սխալ ամսաթիվ");
  await db().addBlocked(date);
  return ok({ blocked: await db().listBlocked() });
});

export const DELETE = admin(async (req) => {
  const date = new URL(req.url).searchParams.get("date") || "";
  await db().removeBlocked(date);
  return ok({ blocked: await db().listBlocked() });
});
