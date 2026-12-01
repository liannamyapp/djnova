"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/bus";
import { Booking, EVN, HALLS, LiveReq, PK, Review, STATUS, Status, amd, fmtDate, iso, parseISO } from "@/lib/config";

type Data = { bookings: Booking[]; blocked: string[]; mode: "supabase" | "blob" | "demo"; demoPassword: boolean };
type Tab = "bookings" | "days" | "reviews" | "live";
const MOM: Record<string, string> = { entrance: "Մուտք", dance: "Առաջին պար", cake: "Տորթ", last: "Վերջին երգ" };

export default function AdminPanel() {
  const [tab, setTab] = useState<Tab>("bookings");
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    try { setD(await api<Data>("/api/admin/bookings")); setErr(""); }
    catch (e) { setErr((e as Error).message); if (/Մուտք/.test((e as Error).message)) location.reload(); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(""), 2500); };

  if (!d) return <p className="small">{err || "Բեռնվում է…"}</p>;
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>Ադմին վահանակ</h2>
        <button className="btn sm" type="button" onClick={async () => { await api("/api/admin/logout", { method: "POST", body: {} }); location.reload(); }}>Ելք</button>
      </div>
      {d.mode === "demo" && <p className="notice" style={{ borderRadius: 12, marginBottom: 14 }}>Դեմո ռեժիմ. բազան միացված չէ, տվյալները պահվում են սերվերի հիշողությունում և կարող են ջնջվել։</p>}
      {d.demoPassword && <p className="notice" style={{ borderRadius: 12, marginBottom: 14 }}>ADMIN_PASSWORD-ը սահմանված չէ, մուտքը դեմո գաղտնաբառով է (1234)։ Vercel-ում ավելացրու քո գաղտնաբառը։</p>}
      <div className="tabs" role="tablist">
        {([["bookings", "Ամրագրումներ"], ["days", "Փակ օրեր"], ["reviews", "Կարծիքներ"], ["live", "Live հերթ"]] as [Tab, string][]).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={"btn sm" + (tab === k ? " pri" : "")} onClick={() => setTab(k)}>{t}</button>
        ))}
        <span className="small" style={{ alignSelf: "center" }} role="status">{msg || err}</span>
      </div>
      {tab === "bookings" && <Bookings d={d} reload={load} flash={flash} />}
      {tab === "days" && <Days d={d} reload={load} flash={flash} />}
      {tab === "reviews" && <Reviews flash={flash} />}
      {tab === "live" && <LiveAdmin flash={flash} />}
    </>
  );
}

function Bookings({ d, reload, flash }: { d: Data; reload: () => void; flash: (t: string) => void }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [arm, setArm] = useState<string | null>(null);
  const today = iso(new Date());
  const act = d.bookings.filter((b) => b.status !== "cancelled");
  const sum = act.reduce((a, b) => a + b.total, 0);
  const pre = d.bookings.filter((b) => ["paid", "done"].includes(b.status)).reduce((a, b) => a + b.prepay, 0);
  const next = act.filter((b) => b.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const ql = q.trim().toLowerCase();
  const rows = d.bookings
    .filter((b) => (!f || b.status === f) && (!ql || [b.id, b.name, b.phone, b.addr, HALLS.find((h) => h.id === b.venue)?.name].join(" ").toLowerCase().includes(ql)))
    .sort((a, b) => a.date.localeCompare(b.date));

  async function setStatus(id: string, status: Status) {
    try { await api("/api/admin/bookings", { method: "PATCH", body: { id, status } }); flash("Կարգավիճակը թարմացվեց"); }
    catch (e) { flash((e as Error).message); }
    reload();
  }
  async function del(id: string) {
    if (arm !== id) return setArm(id);
    try { await api("/api/admin/bookings?id=" + encodeURIComponent(id), { method: "DELETE" }); flash("Ջնջված է"); }
    catch (e) { flash((e as Error).message); }
    setArm(null); reload();
  }
  return (
    <>
      <div className="stats">
        {[["Ակտիվ ամրագրումներ", String(act.length)], ["Ընդհանուր գումար", amd(sum)], ["Ստացված կանխավճար", amd(pre)], ["Մոտակա", next ? fmtDate(next.date).replace(/ \d{4}$/, "") : "—"]].map((s) => (
          <div key={s[0]} className="card"><div className="small">{s[0]}</div><div className="num">{s[1]}</div></div>
        ))}
      </div>
      <div className="tools">
        <input placeholder="Որոնում՝ անուն, կոդ, հեռախոս, վայր" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={f} onChange={(e) => setF(e.target.value)}><option value="">Բոլոր կարգավիճակները</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <div className="card" style={{ padding: "8px 12px" }}>
        <table className="stack">
          <thead><tr><th>Կոդ</th><th>Ամսաթիվ</th><th>Միջոցառում</th><th>Վայր</th><th>Հաճախորդ</th><th>Գումար</th><th>Կարգավիճակ</th><th>Գործողություն</th></tr></thead>
          <tbody>
            {rows.length ? rows.map((b) => {
              const v = HALLS.find((h) => h.id === b.venue);
              const wa = "https://wa.me/" + b.phone.replace(/\D/g, "") + "?text=" + encodeURIComponent(`Բարև ձեզ, ${b.name}։ DJ NOVA-ից եմ գրում՝ ${b.id} ամրագրման (${fmtDate(b.date)}) վերաբերյալ։`);
              return (
                <Fragment key={b.id}>
                  <tr>
                    <td data-l="Կոդ" style={{ whiteSpace: "nowrap" }}><b>{b.id}</b></td>
                    <td data-l="Ամսաթիվ" style={{ whiteSpace: "nowrap" }}>{fmtDate(b.date)}, {b.time}</td>
                    <td data-l="Միջոցառում">{EVN[b.type]} · {PK[b.pkg]?.name} · {b.guests} հյուր</td>
                    <td data-l="Վայր">{b.venue === "other" ? b.addr : v?.name}</td>
                    <td data-l="Հաճախորդ">{b.name}<div className="small">{b.phone} · {b.msgr}</div></td>
                    <td data-l="Գումար" className="r">{amd(b.total)}<div className="small">կանխ.՝ {amd(b.prepay)}</div></td>
                    <td data-l="Կարգավիճակ"><select aria-label="Կարգավիճակ" value={b.status} onChange={(e) => setStatus(b.id, e.target.value as Status)}>{Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s}</option>)}</select></td>
                    <td data-l="Գործողություն"><div className="act">
                      <a className="btn sm" href={wa} target="_blank" rel="noopener">WhatsApp</a>
                      <button className="btn sm" type="button" onClick={() => setOpen(open === b.id ? null : b.id)}>{open === b.id ? "Փակել" : "Մանրամասն"}</button>
                      <button className="btn sm" type="button" onClick={() => del(b.id)}>{arm === b.id ? "Հաստատե՞լ" : "Ջնջել"}</button>
                    </div></td>
                  </tr>
                  {open === b.id && (
                    <tr><td colSpan={8}>
                      <div className="detail grid2">
                        <div>
                          <b>Լրացուցիչներ՝</b> {b.addons.length ? b.addons.join(", ") : "—"}<br />
                          <b>Կանխավճարի եղանակ՝</b> {b.pay || "—"}<br />
                          <b>Նշում՝</b> {b.note || "—"}<br />
                          <b>Հայտի ամսաթիվ՝</b> {new Date(b.created_at).toLocaleString("hy-AM")}
                          <p style={{ marginTop: 10 }}><b>Անպայման՝</b></p><ul>{b.must.length ? b.must.map((s, i) => <li key={i}>{s}</li>) : <li>—</li>}</ul>
                          <b>Երբեք՝</b><ul>{b.never.length ? b.never.map((s, i) => <li key={i}>{s}</li>) : <li>—</li>}</ul>
                        </div>
                        <div>
                          <b>Հատուկ պահեր՝</b><ul>{Object.entries(b.moments || {}).filter(([, v]) => v).map(([k, v]) => <li key={k}>{MOM[k] || k}՝ {v}</li>)}{!Object.values(b.moments || {}).some(Boolean) && <li>—</li>}</ul>
                          <b>Timeline՝</b><ul>{b.timeline.length ? b.timeline.map((r, i) => <li key={i}>{r[0]} — {r[1]}{r[2] ? ` (${r[2]})` : ""}</li>) : <li>—</li>}</ul>
                        </div>
                      </div>
                    </td></tr>
                  )}
                </Fragment>
              );
            }) : <tr><td colSpan={8} className="small">Ամրագրումներ չկան</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Days({ d, reload, flash }: { d: Data; reload: () => void; flash: (t: string) => void }) {
  const [date, setDate] = useState("");
  async function add() {
    if (!date) return;
    try { await api("/api/admin/blocked", { body: { date } }); flash("Օրը փակված է"); setDate(""); } catch (e) { flash((e as Error).message); }
    reload();
  }
  async function rm(x: string) {
    try { await api("/api/admin/blocked?date=" + x, { method: "DELETE" }); flash("Օրը բացված է"); } catch (e) { flash((e as Error).message); }
    reload();
  }
  return (
    <div className="card" style={{ maxWidth: 620 }}>
      <h3>Փակել օրեր</h3>
      <p className="small">Անձնական օրեր կամ այլ տեղից ամրագրումներ. հաճախորդի օրացույցում կերևան զբաղված։</p>
      <div className="addrow"><input type="date" min={iso(new Date())} value={date} onChange={(e) => setDate(e.target.value)} /><button className="btn" type="button" onClick={add}>Փակել</button></div>
      <div className="chips" style={{ marginTop: 12 }}>
        {d.blocked.length ? d.blocked.map((x) => <button key={x} type="button" className="chip" aria-label={"Բացել " + fmtDate(x)} onClick={() => rm(x)}>{fmtDate(x)} ✕</button>) : <span className="small">Փակված օրեր չկան</span>}
      </div>
      <p className="small" style={{ marginTop: 14 }}>Անցած օրերը՝ {d.blocked.filter((x) => parseISO(x) < new Date()).length}</p>
    </div>
  );
}

function Reviews({ flash }: { flash: (t: string) => void }) {
  const [list, setList] = useState<Review[] | null>(null);
  useEffect(() => { api<Review[]>("/api/admin/reviews").then(setList).catch((e) => flash(e.message)); }, [flash]);
  async function act(fn: () => Promise<Review[]>, t: string) { try { setList(await fn()); flash(t); } catch (e) { flash((e as Error).message); } }
  if (!list) return <p className="small">Բեռնվում է…</p>;
  return (
    <div className="card">
      {list.length ? list.map((r) => (
        <div key={r.id} className="rv" style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ flex: "1 1 300px" }}>
            <b>{r.name}</b> <span style={{ color: "var(--cr)" }}>{"★".repeat(r.stars)}</span> <span className={"pill " + (r.approved ? "ok" : "new")}>{r.approved ? "Հրապարակված" : "Սպասում է"}</span>
            <div className="small">{EVN[r.ev]} · {new Date(r.created_at).toLocaleDateString("hy-AM")}</div>
            <p style={{ marginTop: 6 }}>{r.txt}</p>
          </div>
          <div className="act">
            <button className="btn sm" type="button" onClick={() => act(() => api("/api/admin/reviews", { method: "PATCH", body: { id: r.id, approved: !r.approved } }), r.approved ? "Թաքցված է" : "Հրապարակված է")}>{r.approved ? "Թաքցնել" : "Հրապարակել"}</button>
            <button className="btn sm" type="button" onClick={() => act(() => api("/api/admin/reviews?id=" + r.id, { method: "DELETE" }), "Ջնջված է")}>Ջնջել</button>
          </div>
        </div>
      )) : <p className="small">Կարծիքներ դեռ չկան։</p>}
    </div>
  );
}

function LiveAdmin({ flash }: { flash: (t: string) => void }) {
  const [st, setSt] = useState<{ queue: LiveReq[]; poll: Record<string, number> } | null>(null);
  const load = useCallback(() => api<{ queue: LiveReq[]; poll: Record<string, number> }>("/api/live").then(setSt).catch(() => {}), []);
  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [load]);
  async function act(body: Record<string, unknown>, t: string) {
    try { await api("/api/admin/live", { method: "PATCH", body }); flash(t); } catch (e) { flash((e as Error).message); }
    load();
  }
  if (!st) return <p className="small">Բեռնվում է…</p>;
  const tot = Object.values(st.poll).reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="grid2">
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <h3>Երգերի հերթ ({st.queue.length})</h3>
          <button className="btn sm" type="button" onClick={() => act({ action: "clear" }, "Հերթը մաքրված է")}>Մաքրել հերթը</button>
        </div>
        <ul className="q" style={{ marginTop: 14 }}>
          {st.queue.length ? st.queue.map((q) => (
            <li key={q.id} className={q.vip ? "vip" : ""}>
              <div className="t"><b>{q.song}</b><small>Սեղան {q.tbl}{q.from_name ? " · " + q.from_name : ""}{q.vip ? " · VIP" : ""} · ▲ {q.votes}</small>{q.msg && <small style={{ display: "block" }}>💬 {q.msg}</small>}</div>
              <button className="btn sm" type="button" onClick={() => act({ action: "played", id: q.id }, "Նշված է որպես միացված")}>✓ Միացված</button>
            </li>
          )) : <li className="small">Հերթը դատարկ է</li>}
        </ul>
      </div>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <h3>Քվեարկություն</h3>
          <button className="btn sm" type="button" onClick={() => act({ action: "resetPoll" }, "Քվեարկությունը զրոյացված է")}>Զրոյացնել</button>
        </div>
        {Object.entries(st.poll).map(([k, v]) => (
          <div key={k} className="bar"><span className="lb">{k}</span><div className="tr"><div className="fl" style={{ width: (v / tot) * 100 + "%" }} /></div><span className="n">{v}</span></div>
        ))}
        <p className="small" style={{ marginTop: 12 }}>Հյուրերը պատվիրում են կայքի «Live պատվեր» բաժնից։ Սեղանների QR կոդը պետք է տանի <b>/#live</b> հասցեին։</p>
      </div>
    </div>
  );
}
