"use client";
import { useEffect, useRef, useState } from "react";
import { api, on, toast } from "@/lib/bus";
import { EVENTS, EVN, MGEN, MONTHS, PK, fmtDate, iso } from "@/lib/config";
import { useBusy } from "./useBusy";

/* ---------------- reviews ---------------- */
type Rv = { id: number; name: string; ev: string; stars: number; txt: string; created_at: string };
export function Reviews() {
  const [list, setList] = useState<Rv[]>([]);
  const [f, setF] = useState({ name: "", ev: "wedding", txt: "" });
  const [stars, setStars] = useState(5);
  const [sent, setSent] = useState(false);
  useEffect(() => { api<Rv[]>("/api/reviews").then(setList).catch(() => {}); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/reviews", { body: { ...f, stars } });
      setF({ name: "", ev: "wedding", txt: "" }); setStars(5); setSent(true);
      toast("Շնորհակալություն. կարծիքը կհրապարակվի DJ-ի հաստատումից հետո");
    } catch (er) {
      toast((er as Error).message);
    }
  }
  return (
    <section className="band" id="reviews" style={{ background: "var(--s1)" }}>
      <div className="wrap grid2">
        <div>
          <h2>Կարծիքներ</h2>
          <p className="lead">Միջոցառումից հետո հաճախորդը կարող է թողնել կարծիք։</p>
          {list.length ? list.map((r) => (
            <div key={r.id} className="rv"><b>{r.name}</b> <span style={{ color: "var(--cr)" }}>{"★".repeat(r.stars)}</span>
              <div className="small">{EVN[r.ev]} · {new Date(r.created_at).toLocaleDateString("hy-AM")}</div>
              <p style={{ marginTop: 6 }}>{r.txt}</p></div>
          )) : <div className="card"><h3>Կարծիքներ դեռ չկան</h3><p className="small" style={{ marginTop: 8 }}>Առաջին միջոցառումից հետո այստեղ կհայտնվեն հաճախորդների իրական կարծիքները։</p></div>}
        </div>
        <form className="card" onSubmit={submit}>
          <h3>Թողնել կարծիք</h3>
          <label htmlFor="rvName">Անուն</label><input id="rvName" required maxLength={40} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <label htmlFor="rvEv">Միջոցառում</label>
          <select id="rvEv" value={f.ev} onChange={(e) => setF({ ...f, ev: e.target.value })}>{EVENTS.map((e) => <option key={e[0]} value={e[0]}>{e[1]}</option>)}</select>
          <label>Գնահատական</label>
          <div className="stars">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" className={i <= stars ? "on" : ""} aria-label={i + " աստղ"} onClick={() => setStars(i)}>★</button>)}</div>
          <label htmlFor="rvTxt">Կարծիք</label><textarea id="rvTxt" required maxLength={500} value={f.txt} onChange={(e) => setF({ ...f, txt: e.target.value })} />
          <button className="btn pri" style={{ marginTop: 14 }}>Ուղարկել</button>
          <p className="small" style={{ marginTop: 10 }}>{sent ? "Կարծիքդ ստացվել է ✓" : "Կարծիքը հրապարակվում է DJ-ի հաստատումից հետո։"}</p>
        </form>
      </div>
    </section>
  );
}

/* ---------------- toast ---------------- */
export function Toast() {
  const [t, setT] = useState("");
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => on<string>("nova:toast", (text) => {
    setT(text); setShow(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShow(false), 2800);
  }), []);
  return <div className={"toast" + (show ? " show" : "")} role="status">{t}</div>;
}

/* ---------------- chatbot ---------------- */
const QUICK = ["Գներ", "Ազատ օրեր դեկտեմբերին", "Ինչպես ամրագրել", "Պլեյլիստ"];
export function Chat({ djPhone }: { djPhone: string }) {
  const { busy } = useBusy();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<{ t: string; u: boolean }[]>([]);
  const [inp, setInp] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [msgs]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  function freeIn(y: number, m: number) {
    const n = new Date(y, m + 1, 0).getDate(), out: number[] = [];
    for (let d = 1; d <= n; d++) { const dt = new Date(y, m, d); if (dt >= today && dt.getDay() % 6 === 0 && !busy.has(iso(dt))) out.push(d); }
    return out;
  }
  function answer(q: string) {
    const s = q.toLowerCase();
    const dm = s.match(/(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?/);
    if (dm) {
      let y = dm[3] ? +dm[3] : today.getFullYear(); if (y < 100) y += 2000;
      const d = new Date(y, +dm[2] - 1, +dm[1]);
      if (!dm[3] && d < today) d.setFullYear(y + 1);
      if (isNaN(+d) || d.getMonth() !== +dm[2] - 1) return "Չհասկացա ամսաթիվը. գրիր օրինակ՝ 19.12";
      if (d < today) return "Այդ օրն արդեն անցել է 🙂";
      return busy.has(iso(d)) ? `${fmtDate(iso(d))}-ը զբաղված է 😔 Նայիր մոտակա ազատ օրերը օրացույցում։` : `${fmtDate(iso(d))}-ը ազատ է ✅\nԱմրագրիր հիմա, մինչև ուրիշը չի զբաղեցրել։`;
    }
    for (let i = 0; i < 12; i++)
      if (s.includes(MONTHS[i].toLowerCase().slice(0, 4)) || s.includes(MGEN[i].slice(0, 4))) {
        let y = today.getFullYear(); if (i < today.getMonth()) y++;
        const f = freeIn(y, i);
        return f.length ? `${MONTHS[i]}ին ազատ շաբաթ/կիրակիներ՝ ${f.join(", ")}։ Աշխատօրերը հիմնականում ազատ են։` : `${MONTHS[i]}ի շաբաթ/կիրակիները զբաղված են. աշխատօրերը կարող ես ստուգել օրացույցում։`;
      }
    if (/գին|արժ|փաթեթ|քանի/.test(s)) return Object.values(PK).map((p) => `${p.name}՝ ${p.price.toLocaleString("ru-RU")} ֏ (${p.hours} ժ)`).join("\n") + "\n\nՃշգրիտ գինը կտեսնես ամրագրման ժամանակ։";
    if (/ամրագր|պատվիր|book/.test(s)) { setTimeout(() => document.getElementById("book")?.scrollIntoView(), 400); return "Բացում եմ ամրագրման ձևը 👇 6 քայլ, մոտ 3 րոպե։"; }
    if (/երգ|պլեյլիստ|playlist/.test(s)) return "Ամրագրումից հետո կաբինետում նշում ես «անպայման» և «երբեք» երգերը, առաջին պարը և ամբողջ երեկոյի ծրագիրը։";
    if (/կանխավճ|վճար/.test(s)) return "Կանխավճարը 30% է՝ Idram, Telcell կամ քարտով։ Տվյալները DJ-ը կուղարկի հայտը հաստատելիս։";
    if (/բարև|ողջ|hi|hello/.test(s)) return "Բարև 👋 Ես NOVA օգնականն եմ։ Գրիր ամսաթիվ (օր.՝ 19.12), և կասեմ՝ ազատ է, թե ոչ։";
    return `Կարող եմ օգնել գների, ազատ օրերի և ամրագրման հարցերով։ Մնացածի համար գրիր DJ-ին՝ ${djPhone}։`;
  }
  const ask = (q: string) => {
    if (!q.trim()) return;
    setMsgs((m) => [...m, { t: q, u: true }]);
    setTimeout(() => setMsgs((m) => [...m, { t: answer(q), u: false }]), 350);
  };
  const toggle = () => {
    const o = !open;
    setOpen(o);
    if (o && !msgs.length) setMsgs([{ t: "Բարև 👋 Ես NOVA օգնականն եմ։ Գրիր ամսաթիվ (օր.՝ 19.12) կամ ընտրիր հարց ներքևից։", u: false }]);
    if (o) setTimeout(() => input.current?.focus(), 50);
  };
  return (
    <>
      <button className="fab" aria-label="Բացել չատը" type="button" onClick={toggle}>💬</button>
      {open && (
        <div className="chat" role="dialog" aria-label="NOVA օգնական">
          <div className="ch"><span>NOVA օգնական</span><button className="x" type="button" aria-label="Փակել" onClick={() => setOpen(false)}>✕</button></div>
          <div className="msgs" ref={box}>{msgs.map((m, i) => <div key={i} className={"m " + (m.u ? "u" : "b")}>{m.t}</div>)}</div>
          <div className="qrp">{QUICK.map((q) => <button key={q} type="button" onClick={() => ask(q)}>{q}</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); ask(inp); setInp(""); }}>
            <input ref={input} placeholder="Օր.՝ ազատ եք 19.12-ին՞" autoComplete="off" value={inp} onChange={(e) => setInp(e.target.value)} />
            <button className="btn pri sm">→</button>
          </form>
        </div>
      )}
    </>
  );
}
