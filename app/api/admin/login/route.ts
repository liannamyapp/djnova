import { checkPassword, setSession } from "@/lib/auth";
import { body, fail, ok, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  await new Promise((r) => setTimeout(r, 400)); // slow down guessing
  if (!checkPassword(str(b.password, 200))) return fail("Սխալ գաղտնաբառ", 401);
  await setSession();
  return ok();
}
