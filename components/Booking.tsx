"use client";
import { useEffect, useRef, useState } from "react";
import { api, on, openCabinet, Prefill, toast } from "@/lib/bus";
import { ADD, EVENTS, EVN, HALLS, MGEN, MONTHS, MSGRS, PAYS, PK, PkgKey, TIMES, WD, amd, fmtDate, iso } from "@/lib/config";
import { calc } from "@/lib/pricing";
import { refreshBusy, useBusy } from "./useBusy";

const STEPS = ["Միջոցառում", "Օր և ժամ", "Վայր", "Փաթեթ", "Կոնտակտ", "Հաստատում"];
type Done = { id: string; date: string; time: string; type: string; msgr: string; total: number; prepay: number; phone: string };
const blank = { type: "", date: "", time: "19:00", hours: 5, venue: "", addr: "", km: 0, guests: 100, pkg: "gold" as PkgKey, addons: [] as string[], name: "", phone: "", msgr: "WhatsApp", note: "", pay: "Idram" };

export default function Booking() {
  const { busy, reload } = useBusy();
  const [S, setS] = useState(blank);
  const [step, setStep] = useState(1);
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [calM, setCalM] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const wiz = useRef<HTMLDivElement>(null);
  const set = (p: Partial<typeof blank>) => setS((s) => ({ ...s, ...p }));

  useEffect(() => on<Prefill>("nova:prefill", (p) => {
    setS((s) => ({ ...s, ...(p.note ? { note: p.note } : {}), ...(p.pkg && p.pkg in PK ? { pkg: p.pkg as PkgKey, hours: Math.max(s.hours, PK[p.pkg as PkgKey].hours) } : {}) }));
  }), []);

  const hall = HALLS.find((h) => h.id === S.venue);
  const km = S.venue === "other" ? S.km : hall?.km || 0;
  const price = calc({ pkg: S.pkg, hours: S.hours, date: S.date, addons: S.addons, km });

  function validate() {
    if (step === 1 && !S.type) return "Ընտրիր միջոցառման տեսակը";
    if (step === 2 && !S.date) return "Ընտրիր ազատ օր օրացույցում";
    if (step === 2 && busy.has(S.date)) return "Այս օրն արդեն զբաղված է, ընտրիր այլ օր";
    if (step === 3) {
      if (!S.venue) return "Ընտրիր վայրը";
      if (S.venue === "other" && S.addr.trim().length < 4) return "Մուտքագրիր հասցեն";
    }
    if (step === 5) {
      if (S.name.trim().length < 2) return "Մուտքագրիր անունը";
      if (S.phone.replace(/\D/g, "").length < 8) return "Մուտքագրիր ճիշտ հեռախոսահամար";
    }
    return "";
  }
  function next() {
    const e = validate();
    if (e) return setErr(e);
    setErr("");
    if (step === 3 && hall && hall.cap && S.guests > hall.cap) set({ guests: hall.cap });
    setStep(step + 1);
    wiz.current?.scrollIntoView({ block: "start" });
  }
  async function submit() {
    setSending(true); setErr("");
    try {
      const r = await api<Done>("/api/bookings", { body: { ...S, km } });
      setDone({ ...r, phone: S.phone });
      refreshBusy();
      toast("Հայտն ուղարկված է");
    } catch (e) {
      setErr((e as Error).message);
      reload();
      if (/զբաղված/.test((e as Error).message)) setStep(2);
    } finally {
      setSending(false);
    }
  }

  function Calendar() {
    const y = calM.getFullYear(), m = calM.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    const prevOff = y === today.getFullYear() && m <= today.getMonth();
    return (
      <div className="cal">
        <div className="calh">
          <button className="x" type="button" disabled={prevOff} aria-label="Նախորդ ամիս" onClick={() => setCalM(new Date(y, m - 1, 1))}>‹</button>
          <b>{MONTHS[m]} {y}</b>
          <button className="x" type="button" aria-label="Հաջորդ ամիս" onClick={() => setCalM(new Date(y, m + 1, 1))}>›</button>
        </div>
        <div className="calg">
          {WD.map((d) => <div key={d} className="wd">{d}</div>)}
          {Array.from({ length: first }, (_, i) => <div key={"e" + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const d = i + 1, dt = new Date(y, m, d), k = iso(dt), past = dt < today, b = busy.has(k), we = dt.getDay() % 6 === 0;
            return (
              <button key={k} type="button" className={`day ${b ? "busy" : ""} ${S.date === k ? "sel" : ""} ${we ? "we" : ""}`} disabled={past || b}
                aria-label={`${d} ${MGEN[m]}${b ? ", զբաղված" : ""}`} onClick={() => set({ date: k })}>{d}</button>
            );
          })}
        </div>
        <div className="legend">
          <span><i style={{ background: "var(--co)" }} />Ընտրված</span>
          <span><i style={{ background: "repeating-linear-gradient(45deg,#3a1a22 0 3px,#1e0d13 3px 6px)" }} />Զբաղված</span>
          <span><i style={{ background: "var(--cr)" }} />Շաբաթ/կիրակի</span>
        </div>
      </div>
    );
  }

  let bodyEl: React.ReactNode;
  if (done) {
    bodyEl = (
      <div className="ok-box">
        <div style={{ fontSize: 44 }}>🎉</div>
        <h3>Հայտն ընդունված է</h3>
        <div className="num">{done.id}</div>
        <p className="small">Պահպանիր կոդը. դրանով և հեռախոսի վերջին 4 թվանշանով մուտք ես գործում կաբինետ։</p>
        <p>{EVN[done.type]} · {fmtDate(done.date)}, {done.time}<br />Ընդհանուր՝ {amd(done.total)} · կանխավճար՝ {amd(done.prepay)}</p>
        <p className="small">DJ-ը կկապվի քեզ հետ 2 ժամվա ընթացքում՝ {done.msgr}-ով, կհաստատի օրը և կուղարկի կանխավճարի տվյալները։</p>
        <div className="cta" style={{ justifyContent: "center" }}>
          <a className="btn pri" href="#cabinet" onClick={() => openCabinet(done.id, done.phone)}>Բացել կաբինետը</a>
          <button className="btn" type="button" onClick={() => { setDone(null); setS(blank); setStep(1); }}>Նոր ամրագրում</button>
        </div>
      </div>
    );
  } else if (step === 1) {
    bodyEl = (<><h3>Ի՞նչ միջոցառում է</h3><div className="opts" style={{ marginTop: 14 }}>
      {EVENTS.map((e) => <button key={e[0]} type="button" className="opt" aria-pressed={S.type === e[0]} onClick={() => set({ type: e[0] })}><b>{e[1]}</b><small>{e[2]}</small></button>)}
    </div></>);
  } else if (step === 2) {
    bodyEl = (<><h3>Ընտրիր օրը</h3><div style={{ marginTop: 14 }}><Calendar /></div>
      <div className="grid2" style={{ gap: 12 }}>
        <div><label htmlFor="fTime">Սկիզբ</label><select id="fTime" value={S.time} onChange={(e) => set({ time: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="fHours">Տևողություն՝ <b>{S.hours}</b> ժամ</label><input type="range" id="fHours" min={2} max={10} value={S.hours} onChange={(e) => set({ hours: +e.target.value })} /></div>
      </div></>);
  } else if (step === 3) {
    const q = hall && hall.id !== "other" ? hall.name + " " + hall.area : S.addr;
    bodyEl = (<><h3>Որտե՞ղ է միջոցառումը</h3>
      <div className="opts wide" style={{ marginTop: 14 }}>
        {HALLS.map((h) => <button key={h.id} type="button" className="opt" aria-pressed={S.venue === h.id} onClick={() => set({ venue: h.id })}><b>{h.name}</b><small>{h.area}{h.cap ? ` · մինչև ${h.cap} հյուր · ${h.km} կմ` : ""}</small></button>)}
      </div>
      {S.venue === "other" && (<>
        <label htmlFor="fAddr">Հասցե</label><input id="fAddr" value={S.addr} maxLength={160} placeholder="Քաղաք, փողոց, շենք" onChange={(e) => set({ addr: e.target.value })} />
        <label htmlFor="fKm">Հեռավորությունը Երևանի կենտրոնից (կմ)</label><input id="fKm" type="number" min={0} max={400} value={S.km} onChange={(e) => set({ km: Math.max(0, Math.min(400, +e.target.value || 0)) })} />
      </>)}
      {q && <p style={{ marginTop: 12 }}><a href={"https://www.google.com/maps/search/" + encodeURIComponent(q)} target="_blank" rel="noopener">📍 Բացել քարտեզում</a></p>}
    </>);
  } else if (step === 4) {
    const p = PK[S.pkg];
    bodyEl = (<><h3>Փաթեթ և լրացուցիչներ</h3>
      <div className="opts" style={{ marginTop: 14 }}>
        {(Object.entries(PK) as [PkgKey, typeof p][]).map(([k, x]) => <button key={k} type="button" className="opt" aria-pressed={S.pkg === k} onClick={() => set({ pkg: k, hours: Math.max(S.hours, x.hours) })}><b>{x.name}</b><small>{amd(x.price)} · {x.hours} ժ</small></button>)}
      </div>
      <label htmlFor="fGuests">Հյուրերի քանակ՝ <b>{S.guests}</b></label>
      <input type="range" id="fGuests" min={10} max={hall?.cap || 600} step={10} value={S.guests} onChange={(e) => set({ guests: +e.target.value })} />
      <label>Լրացուցիչ ծառայություններ</label>
      <div className="opts">
        {ADD.map((a) => {
          const inc = p.inc.includes(a[0]);
          return <button key={a[0]} type="button" className="opt" disabled={inc} aria-pressed={inc || S.addons.includes(a[0])}
            onClick={() => set({ addons: S.addons.includes(a[0]) ? S.addons.filter((x) => x !== a[0]) : [...S.addons, a[0]] })}><b>{a[1]}</b><small>{inc ? "ներառված է փաթեթում" : "+" + amd(a[2])}</small></button>;
        })}
      </div></>);
  } else if (step === 5) {
    bodyEl = (<><h3>Ինչպե՞ս կապվենք</h3>
      <div className="grid2" style={{ gap: 12 }}>
        <div><label htmlFor="fName">Անուն</label><input id="fName" value={S.name} autoComplete="name" maxLength={60} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><label htmlFor="fPhone">Հեռախոս</label><input id="fPhone" type="tel" value={S.phone} placeholder="+374 XX XXX XXX" autoComplete="tel" maxLength={20} onChange={(e) => set({ phone: e.target.value })} /></div>
      </div>
      <label>Նախընտրելի կապ</label>
      <div className="chips">{MSGRS.map((m) => <button key={m} type="button" className="chip" aria-pressed={S.msgr === m} onClick={() => set({ msgr: m })}>{m}</button>)}</div>
      <label htmlFor="fNote">Մաղթանքներ (ոճ, հատուկ պահեր)</label><textarea id="fNote" maxLength={500} value={S.note} onChange={(e) => set({ note: e.target.value })} /></>);
  } else {
    const rows: [string, string][] = [["Միջոցառում", EVN[S.type]], ["Օր", `${fmtDate(S.date)}, ${S.time} · ${S.hours} ժ`], ["Վայր", S.venue === "other" ? S.addr : hall?.name || ""], ["Փաթեթ", `${PK[S.pkg].name} · ${S.guests} հյուր`], ["Կապ", `${S.name} · ${S.phone} (${S.msgr})`]];
    bodyEl = (<><h3>Ստուգիր և ուղարկիր</h3>
      <table style={{ marginTop: 12 }}><tbody>{rows.map((r) => <tr key={r[0]}><td className="small">{r[0]}</td><td>{r[1]}</td></tr>)}</tbody></table>
      <label>Կանխավճարի նախընտրելի եղանակ</label>
      <div className="chips">{PAYS.map((m) => <button key={m} type="button" className="chip" aria-pressed={S.pay === m} onClick={() => set({ pay: m })}>{m}</button>)}</div>
      <p className="small" style={{ marginTop: 10 }}>Կանխավճարը՝ {amd(price.pre)} (30%)։ Օրը փակվում է քեզ համար հայտն ուղարկելու պահից, DJ-ը կուղարկի վճարման տվյալները հաստատելիս։</p>
      <div className="cta" style={{ marginTop: 14 }}><button className="btn pri" type="button" disabled={sending} onClick={submit}>{sending ? "Ուղարկվում է…" : "Ուղարկել հայտը"}</button></div></>);
  }

  const info: [string, string][] = [["Միջոցառում", EVN[S.type] || "—"], ["Օր", S.date ? `${fmtDate(S.date)}, ${S.time}` : "—"], ["Վայր", S.venue === "other" ? S.addr || "Այլ վայր" : hall?.name || "—"]];
  return (
    <section className="band" id="book">
      <div className="wrap">
        <h2>Ամրագրում</h2>
        <p className="lead">6 քայլ. զբաղված օրերը փակ են, գինը հաշվվում է յուրաքանչյուր ընտրության հետ։</p>
        <div className="bk">
          <div className="card" ref={wiz}>
            <div className="steps">{STEPS.map((t, i) => <span key={t} className={done ? "done" : i + 1 === step ? "on" : i + 1 < step ? "done" : ""}>{i + 1}. {t}</span>)}</div>
            <div>{bodyEl}</div>
            <div className="err" role="alert">{err}</div>
            {!done && (
              <div className="nav2">
                <button className="btn" type="button" disabled={step === 1} onClick={() => { setErr(""); setStep(step - 1); }}>← Հետ</button>
                {step < 6 && <button className="btn pri" type="button" onClick={next}>Առաջ →</button>}
              </div>
            )}
          </div>
          <aside className="ticket" aria-live="polite">
            <h3>Քո ամրագրումը</h3>
            {info.map((r) => <div key={r[0]} className="row"><span>{r[0]}</span><span>{r[1]}</span></div>)}
            {price.rows.map((r) => <div key={r[0]} className="row"><span>{r[0]}</span><span>{amd(r[1])}</span></div>)}
            <div className="small" style={{ marginTop: 12 }}>Ընդհանուր</div>
            <div className="tot">{amd(price.total)}</div>
            <div className="small">Կանխավճար (30%)՝ {amd(price.pre)}</div>
          </aside>
        </div>
      </div>
    </section>
  );
}
