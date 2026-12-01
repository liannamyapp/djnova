import { db } from "@/lib/db";
import { admin, body, int, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = admin(async () => ok(await db().listReviews(true)));

export const PATCH = admin(async (req) => {
  const b = await body(req);
  await db().setReviewApproved(int(b.id, 0, Number.MAX_SAFE_INTEGER, 0), b.approved === true);
  return ok(await db().listReviews(true));
});

export const DELETE = admin(async (req) => {
  await db().deleteReview(Number(new URL(req.url).searchParams.get("id")));
  return ok(await db().listReviews(true));
});
