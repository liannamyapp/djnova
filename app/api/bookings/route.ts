import { randomInt } from "crypto";
import { Booking, EVENTS, HALLS, MSGRS, PAYS, PK, PkgKey, TIMES, ADD, iso } from "@/lib/config";
import { db } from "@/lib/db";
import { body, fail, int, isDate, ok, phoneDigits, safe, str } from "@/lib/http";
import { notifyNewBooking } from "@/lib/notify";
import { calc } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export const POST = safe(async (req) => {
  const b = await body(req);
  const type = str(b.type, 20);
  if (!EVENTS.some((e) => e[0] === type)) return fail("Ընտրիր միջոցառման տեսակը");
  const date = str(b.date, 10);
  if (!isDate(date)) return fail("Ընտրիր ամսաթիվը");
  if (date < iso(new Date())) return fail("Այդ օրն արդեն անցել է");
  const time = TIMES.includes(str(b.time, 5)) ? str(b.time, 5) : "19:00";
  const venue = str(b.venue, 10);
  const hall = HALLS.find((h) => h.id === venue);
  if (!hall) return fail("Ընտրիր վայրը");
  const addr = str(b.addr, 160);
  if (venue === "other" && addr.length < 4) return fail("Մուտքագրիր հասցեն");
  const pkg = (str(b.pkg, 10) in PK ? str(b.pkg, 10) : "gold") as PkgKey;
  const hours = int(b.hours, 2, 10, PK[pkg].hours);
  const guests = int(b.guests, 10, venue === "other" ? 1000 : hall.cap, 100);
  const km = venue === "other" ? int(b.km, 0, 400, 0) : hall.km;
  const addons = Array.isArray(b.addons) ? [...new Set(b.addons.filter((a): a is string => typeof a === "string" && ADD.some((x) => x[0] === a)))] : [];
  const name = str(b.name, 60);
  const phone = str(b.phone, 20);
  if (name.length < 2) return fail("Մուտքագրիր անունը");
  if (phoneDigits(phone).length < 8) return fail("Մուտքագրիր ճիշտ հեռախոսահամար");
  const msgr = MSGRS.includes(str(b.msgr, 20)) ? str(b.msgr, 20) : "WhatsApp";
  const pay = PAYS.includes(str(b.pay, 20)) ? str(b.pay, 20) : "";
  const note = str(b.note, 500);

  const price = calc({ pkg, hours, date, addons, km });
  const s = db();
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = "NV-" + randomInt(1000, 10000);
    if (await s.getBooking(id)) continue;
    const booking: Booking = {
      id, type: type as Booking["type"], date, time, hours, venue, addr: venue === "other" ? addr : "", km, guests, pkg, addons,
      name, phone, msgr, note, pay, status: "new", total: price.total, prepay: price.pre,
      must: [], never: [], moments: {}, timeline: [], created_at: new Date().toISOString(),
    };
    const r = await s.createBooking(booking);
    if (r === "busy") return fail("Այս օրն արդեն զբաղված է, ընտրիր այլ օր", 409);
    await notifyNewBooking(booking, venue === "other" ? addr : hall.name);
    return ok({ id, status: booking.status, total: booking.total, prepay: booking.prepay, date, time, type, msgr }, 201);
  }
  return fail("Չհաջողվեց ստեղծել կոդ, փորձիր կրկին", 500);
});
