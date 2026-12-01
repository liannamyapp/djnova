import "server-only";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { Booking, LiveReq, POLL_GENRES, Review } from "./config";
import { calc } from "./pricing";

export interface Store {
  mode: "supabase" | "blob" | "demo";
  busyDates(): Promise<string[]>;
  listBookings(): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | null>;
  createBooking(b: Booking): Promise<"ok" | "busy">;
  updateBooking(id: string, patch: Partial<Booking>): Promise<Booking | null>;
  deleteBooking(id: string): Promise<void>;
  listBlocked(): Promise<string[]>;
  addBlocked(date: string): Promise<void>;
  removeBlocked(date: string): Promise<void>;
  listReviews(all: boolean): Promise<Review[]>;
  addReview(r: Omit<Review, "id" | "approved" | "created_at">): Promise<void>;
  setReviewApproved(id: number, approved: boolean): Promise<void>;
  deleteReview(id: number): Promise<void>;
  listQueue(): Promise<LiveReq[]>;
  addRequest(r: Omit<LiveReq, "id" | "votes" | "played" | "created_at">): Promise<void>;
  voteRequest(id: number): Promise<void>;
  markPlayed(id: number): Promise<void>;
  clearQueue(): Promise<void>;
  getPoll(): Promise<Record<string, number>>;
  votePoll(genre: string): Promise<void>;
  resetPoll(): Promise<void>;
}

/* ------------------------------------------------------------------ */
/* Supabase                                                            */
/* ------------------------------------------------------------------ */
function supabaseStore(sb: SupabaseClient): Store {
  const chk = <T>(r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };
  return {
    mode: "supabase",
    async busyDates() {
      const b = chk(await sb.from("bookings").select("date").neq("status", "cancelled")) as { date: string }[];
      const k = chk(await sb.from("blocked_dates").select("date")) as { date: string }[];
      return [...new Set([...b.map((x) => x.date), ...k.map((x) => x.date)])];
    },
    async listBookings() {
      return chk(await sb.from("bookings").select("*").order("date")) as Booking[];
    },
    async getBooking(id) {
      return (chk(await sb.from("bookings").select("*").eq("id", id).maybeSingle()) as Booking | null) ?? null;
    },
    async createBooking(b) {
      const blocked = chk(await sb.from("blocked_dates").select("date").eq("date", b.date)) as unknown[];
      if (blocked.length) return "busy";
      const { created_at: _c, ...row } = b;
      const r = await sb.from("bookings").insert(row);
      if (r.error) {
        if (r.error.code === "23505") return "busy"; // unique active date
        throw new Error(r.error.message);
      }
      return "ok";
    },
    async updateBooking(id, patch) {
      const { id: _i, created_at: _c, ...p } = patch;
      return (chk(await sb.from("bookings").update(p).eq("id", id).select().maybeSingle()) as Booking | null) ?? null;
    },
    async deleteBooking(id) {
      chk(await sb.from("bookings").delete().eq("id", id));
    },
    async listBlocked() {
      return (chk(await sb.from("blocked_dates").select("date").order("date")) as { date: string }[]).map((x) => x.date);
    },
    async addBlocked(date) {
      chk(await sb.from("blocked_dates").upsert({ date }));
    },
    async removeBlocked(date) {
      chk(await sb.from("blocked_dates").delete().eq("date", date));
    },
    async listReviews(all) {
      let q = sb.from("reviews").select("*").order("created_at", { ascending: false });
      if (!all) q = q.eq("approved", true);
      return chk(await q) as Review[];
    },
    async addReview(r) {
      chk(await sb.from("reviews").insert({ ...r, approved: false }));
    },
    async setReviewApproved(id, approved) {
      chk(await sb.from("reviews").update({ approved }).eq("id", id));
    },
    async deleteReview(id) {
      chk(await sb.from("reviews").delete().eq("id", id));
    },
    async listQueue() {
      return chk(await sb.from("live_requests").select("*").eq("played", false).order("created_at")) as LiveReq[];
    },
    async addRequest(r) {
      chk(await sb.from("live_requests").insert({ ...r, votes: 1, played: false }));
    },
    async voteRequest(id) {
      chk(await sb.rpc("vote_request", { rid: id }));
    },
    async markPlayed(id) {
      chk(await sb.from("live_requests").update({ played: true }).eq("id", id));
    },
    async clearQueue() {
      chk(await sb.from("live_requests").update({ played: true }).eq("played", false));
    },
    async getPoll() {
      const rows = chk(await sb.from("poll").select("*")) as { genre: string; votes: number }[];
      const out: Record<string, number> = Object.fromEntries(POLL_GENRES.map((g) => [g, 0]));
      for (const r of rows) out[r.genre] = r.votes;
      return out;
    },
    async votePoll(genre) {
      chk(await sb.rpc("vote_poll", { g: genre }));
    },
    async resetPoll() {
      chk(await sb.from("poll").update({ votes: 0 }).neq("genre", ""));
    },
  };
}

/* ------------------------------------------------------------------ */
/* Document store: Vercel Blob (persistent) or server memory (demo)     */
/* ------------------------------------------------------------------ */
type Mem = { bookings: Booking[]; blocked: string[]; reviews: Review[]; queue: LiveReq[]; poll: Record<string, number>; seq: number };

function seed(): Mem {
  const now = new Date().toISOString();
  const base = (b: Omit<Booking, "total" | "prepay" | "created_at">): Booking => {
    const c = calc(b);
    return { ...b, total: c.total, prepay: c.pre, created_at: now };
  };
  return {
    bookings: [
      base({ id: "NV-2412", type: "wedding", date: "2026-12-19", time: "18:00", hours: 6, venue: "h1", addr: "", km: 4, guests: 220, pkg: "gold", addons: ["cold"], name: "Արամ և Լիլիթ", phone: "+374 00 000 001", msgr: "WhatsApp", note: "", pay: "Idram", status: "paid",
        must: ["Մեր առաջին պարի երգը", "Ժամանակակից հայկական պարեր"], never: ["Շատ դանդաղ ballad-ներ"], moments: { entrance: "Էպիկ ինտրո", dance: "Մեր երգը", cake: "Happy, light", last: "Բոլորը միասին" },
        timeline: [["18:00", "Հյուրերի ժամանում", "Lounge"], ["19:30", "Զույգի մուտք", "Էպիկ ինտրո"], ["20:00", "Առաջին պար", "Մեր երգը"]] }),
      base({ id: "NV-3071", type: "corporate", date: "2026-12-26", time: "19:00", hours: 5, venue: "h2", addr: "", km: 2, guests: 120, pkg: "platinum", addons: ["led"], name: "«Տեխնո» ՍՊԸ", phone: "+374 00 000 002", msgr: "Telegram", note: "Ամանորյա երեկո", pay: "", status: "ok", must: [], never: [], moments: {}, timeline: [] }),
      base({ id: "NV-1180", type: "birthday", date: "2027-01-09", time: "20:00", hours: 4, venue: "other", addr: "Դավթաշեն, մասնավոր տուն", km: 7, guests: 40, pkg: "silver", addons: [], name: "Մարիամ", phone: "+374 00 000 003", msgr: "WhatsApp", note: "", pay: "", status: "new", must: [], never: [], moments: {}, timeline: [] }),
    ],
    blocked: ["2026-12-31", "2027-01-01"],
    reviews: [],
    queue: [
      { id: 1, song: "Ժամանակակից հայկական պարային", tbl: "3", from_name: "Գոռ", msg: "", vip: false, votes: 4, played: false, created_at: now },
      { id: 2, song: "80-ականների դիսկո", tbl: "12", from_name: "Աննա", msg: "Ծնունդդ շնորհավոր, Մարի՛", vip: true, votes: 2, played: false, created_at: now },
    ],
    poll: { "Հայկական": 12, "Ռուսական": 7, Club: 9, "Ռետրո": 5 },
    seq: 100,
  };
}

/** Runs fn against the whole document; write=true means it changes data. */
type Tx = <T>(fn: (m: Mem) => T, write: boolean) => Promise<T>;

function docStore(mode: "blob" | "demo", tx: Tx): Store {
  const active = (m: Mem) => m.bookings.filter((b) => b.status !== "cancelled");
  return {
    mode,
    busyDates: () => tx((m) => [...new Set([...active(m).map((b) => b.date), ...m.blocked])], false),
    listBookings: () => tx((m) => [...m.bookings].sort((a, b) => a.date.localeCompare(b.date)), false),
    getBooking: (id) => tx((m) => m.bookings.find((b) => b.id === id) ?? null, false),
    createBooking: (b) =>
      tx((m) => {
        if (m.blocked.includes(b.date) || active(m).some((x) => x.date === b.date)) return "busy" as const;
        m.bookings.push(b);
        return "ok" as const;
      }, true),
    updateBooking: (id, patch) =>
      tx((m) => {
        const b = m.bookings.find((x) => x.id === id);
        if (!b) return null;
        const { id: _i, created_at: _c, ...p } = patch;
        if (p.status && p.status !== "cancelled" && b.status === "cancelled" && active(m).some((x) => x.date === b.date)) throw new Error("busy");
        Object.assign(b, p);
        return b;
      }, true),
    deleteBooking: (id) => tx((m) => void (m.bookings = m.bookings.filter((b) => b.id !== id)), true),
    listBlocked: () => tx((m) => [...m.blocked].sort(), false),
    addBlocked: (date) => tx((m) => void (m.blocked.includes(date) || m.blocked.push(date)), true),
    removeBlocked: (date) => tx((m) => void (m.blocked = m.blocked.filter((d) => d !== date)), true),
    listReviews: (all) => tx((m) => m.reviews.filter((r) => all || r.approved).slice().reverse(), false),
    addReview: (r) => tx((m) => void m.reviews.push({ ...r, id: ++m.seq, approved: false, created_at: new Date().toISOString() }), true),
    setReviewApproved: (id, approved) =>
      tx((m) => {
        const r = m.reviews.find((x) => x.id === id);
        if (r) r.approved = approved;
      }, true),
    deleteReview: (id) => tx((m) => void (m.reviews = m.reviews.filter((r) => r.id !== id)), true),
    listQueue: () => tx((m) => m.queue.filter((q) => !q.played), false),
    addRequest: (r) =>
      tx((m) => {
        m.queue.push({ ...r, id: ++m.seq, votes: 1, played: false, created_at: new Date().toISOString() });
        m.queue = m.queue.filter((q) => !q.played).slice(-200);
      }, true),
    voteRequest: (id) =>
      tx((m) => {
        const q = m.queue.find((x) => x.id === id);
        if (q) q.votes++;
      }, true),
    markPlayed: (id) =>
      tx((m) => {
        const q = m.queue.find((x) => x.id === id);
        if (q) q.played = true;
      }, true),
    clearQueue: () => tx((m) => void (m.queue = []), true),
    getPoll: () => tx((m) => ({ ...m.poll }), false),
    votePoll: (genre) => tx((m) => void (genre in m.poll && m.poll[genre]++), true),
    resetPoll: () => tx((m) => void Object.keys(m.poll).forEach((k) => (m.poll[k] = 0)), true),
  };
}

/** Demo: data lives in server memory (lost on restart, not shared between server instances). */
function memoryStore(): Store {
  const g = globalThis as unknown as { __novaMem?: Mem };
  const m = (g.__novaMem ??= seed());
  return docStore("demo", async (fn) => fn(m));
}

/** Vercel Blob: the whole database is one private JSON file, written with ETag checks so parallel writes never overwrite each other. */
function blobStore(token: string): Store {
  const PATH = "nova/db.json";
  const load = async (): Promise<{ m: Mem; etag: string | null }> => {
    const r = await get(PATH, { access: "private", token, useCache: false });
    if (!r || r.statusCode !== 200) return { m: { ...seed(), bookings: [], reviews: [], queue: [], poll: Object.fromEntries(POLL_GENRES.map((g) => [g, 0])) }, etag: null };
    return { m: JSON.parse(await new Response(r.stream).text()) as Mem, etag: r.blob.etag };
  };
  const tx: Tx = async (fn, write) => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const { m, etag } = await load();
      const out = fn(m);
      if (!write) return out;
      try {
        await put(PATH, JSON.stringify(m), {
          access: "private", token, contentType: "application/json", addRandomSuffix: false,
          ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
        });
        return out;
      } catch (e) {
        const retry = e instanceof BlobPreconditionFailedError || (!etag && e instanceof Error && /exist/i.test(e.message));
        if (!retry) throw e;
        await new Promise((r) => setTimeout(r, 80 + Math.random() * 200));
      }
    }
    throw new Error("Storage is busy, try again");
  };
  return docStore("blob", tx);
}

let cached: Store | null = null;
export function db(): Store {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const blob = process.env.BLOB_READ_WRITE_TOKEN;
  cached = url && key ? supabaseStore(createClient(url, key, { auth: { persistSession: false } })) : blob ? blobStore(blob) : memoryStore();
  return cached;
}
