"use client";
import { useEffect, useRef, useState } from "react";
import { api, on, toast } from "@/lib/bus";
import { EVN, HALLS, PK, PkgKey, STATUS, Status, TimelineRow, fmtDate, pad, parseISO } from "@/lib/config";

type Cab = {
  id: string; type: string; date: string; time: string; hours: number; venue: string; addr: string; pkg: PkgKey; name: string; status: Status;
  must: string[]; never: string[]; moments: Record<string, string>; timeline: TimelineRow[];
};
const MOM: [string, string][] = [["entrance", "Մուտքի երգ"], ["dance", "Առաջին պար"], ["cake", "Տորթի պահ"], ["last", "Վերջին երգ"]];

export default function Cabinet() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const [cab, setCab] = useState<Cab | null>(null);
  const [inMust, setInMust] = useState("");
  const [inNever, setInNever] = useState("");
  const [saved, setSaved] = useState<"" | "saving" | "saved" | "error">("");
  const cred = useRef({ code: "", phone: "" });
  const saveT = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function login(c = code, p = phone) {
    setErr("");
    try {
      const r = await api<Cab>("/api/cabinet", { body: { code: c, phone: p } });
      cred.current = { code: c, phone: p };
      setCab(r);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  useEffect(() => on<{ code: string; phone: string }>("nova:cabinet", ({ code, phone }) => {
    setCode(code); setPhone(phone); login(code, phone);
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Update locally, then save to the server (debounced). */
  function change(patch: Partial<Cab>) {
    if (!cab) return;
    const next = { ...cab, ...patch };
    setCab(next);
    setSaved("saving");
    clearTimeout(saveT.current);
    saveT.current = setTimeout(async () => {
      try {
        await api("/api/cabinet", { method: "PATCH", body: { ...cred.current, must: next.must, never: next.never, moments: next.moments, timeline: next.timeline } });
        setSaved("saved");
      } catch (e) {
        setSaved("error");
        toast((e as Error).message);
      }
    }, 700);
  }

  if (!cab)
    return (
      <section className="band" id="cabinet" style={{ background: "var(--s1)" }}>
        <div className="wrap">
          <h2>Հաճախորդի կաբինետ</h2>
          <p className="lead">Մուտքագրիր ամրագրման կոդը և հեռախոսի վերջին 4 թվանշանը. կազմիր պլեյլիստը և երեկոյի ծրագիրը, DJ-ը կտեսնի ամեն ինչ։</p>
          <form className="card" style={{ maxWidth: 520 }} onSubmit={(e) => { e.preventDefault(); login(); }}>
            <div className="grid2" style={{ gap: 12 }}>
              <div><label htmlFor="cabCode">Ամրագրման կոդ</label><input id="cabCode" placeholder="NV-1234" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} /></div>
              <div><label htmlFor="cabPhone">Հեռախոսի վերջին 4 թիվը</label><input id="cabPhone" inputMode="numeric" placeholder="0001" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            </div>
            <button className="btn pri" style={{ marginTop: 14 }}>Մուտք</button>
            <div className="err">{err}</div>
          </form>
        </div>
      </section>
    );

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = Math.ceil((parseISO(cab.date).getTime() - today.getTime()) / 864e5);
  const v = HALLS.find((h) => h.id === cab.venue);
  const locked = cab.status === "cancelled" || cab.status === "done";
  const addTo = (k: "must" | "never", val: string, clear: () => void) => {
    const t = val.trim();
    if (!t) return;
    change({ [k]: [...cab[k], t] } as Partial<Cab>);
    clear();
  };
  const preset = () => {
    const [h, m] = cab.time.split(":").map(Number);
    const at = (o: number) => pad((h + Math.floor((m + o) / 60)) % 24) + ":" + pad((m + o) % 60);
    const mo = cab.moments;
    const tl: TimelineRow[] = cab.type === "wedding"
      ? [[at(0), "Հյուրերի ժամանում", "Lounge / jazz"], [at(90), "Զույգի մուտք", mo.entrance || ""], [at(110), "Առաջին պար", mo.dance || ""], [at(130), "Պարային բլոկ 1", "Pop + հայկական"], [at(210), "Տորթ", mo.cake || ""], [at(240), "Պարային բլոկ 2", "Club"], [at(cab.hours * 60 - 15), "Վերջին երգ", mo.last || ""]]
      : [[at(0), "Հյուրերի ժամանում", "Lounge"], [at(60), "Ողջույնի խոսք", ""], [at(90), "Պարային բլոկ", ""], [at(180), "Տորթ / անակնկալ", mo.cake || ""], [at(cab.hours * 60 - 15), "Վերջին երգ", mo.last || ""]];
    change({ timeline: tl });
  };
  const List = ({ k }: { k: "must" | "never" }) => (
    <ul className="tl">
      {cab[k].length ? cab[k].map((s, i) => (
        <li key={i}><span>{s}</span>{!locked && <button className="x" type="button" aria-label="Ջնջել" onClick={() => change({ [k]: cab[k].filter((_, j) => j !== i) } as Partial<Cab>)}>✕</button>}</li>
      )) : <li className="small">Դեռ դատարկ է</li>}
    </ul>
  );

  return (
    <section className="band" id="cabinet" style={{ background: "var(--s1)" }}>
      <div className="wrap">
        <h2>Հաճախորդի կաբինետ</h2>
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
            <div>
              <h3>{cab.name} · {cab.id}</h3>
              <p className="small" style={{ margin: "6px 0 0" }}>{EVN[cab.type]} · {fmtDate(cab.date)}, {cab.time} · {cab.venue === "other" ? cab.addr : v?.name} · {PK[cab.pkg].name}</p>
            </div>
            <div className="cdown">
              <span className="num">{d > 0 ? d : 0}</span>
              <span className="small">օր մնաց<br /><span className={"pill " + cab.status}>{STATUS[cab.status]}</span></span>
              <button className="btn sm" type="button" onClick={() => { setCab(null); setPhone(""); }}>Ելք</button>
            </div>
          </div>
        </div>
        <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="lists">
            <div className="card"><h3>✅ Անպայման միացնել</h3>
              <div className="addrow" style={{ margin: "12px 0" }}><input placeholder="Երգ / կատարող" maxLength={80} value={inMust} onChange={(e) => setInMust(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTo("must", inMust, () => setInMust("")); } }} /><button className="btn sm" type="button" onClick={() => addTo("must", inMust, () => setInMust(""))}>+</button></div>
              <List k="must" />
            </div>
            <div className="card"><h3>🚫 Երբեք չմիացնել</h3>
              <div className="addrow" style={{ margin: "12px 0" }}><input placeholder="Երգ / ժանր" maxLength={80} value={inNever} onChange={(e) => setInNever(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTo("never", inNever, () => setInNever("")); } }} /><button className="btn sm" type="button" onClick={() => addTo("never", inNever, () => setInNever(""))}>+</button></div>
              <List k="never" />
            </div>
          </div>
          <div className="card" style={{ marginTop: 16 }}><h3>Հատուկ պահեր</h3>
            <div className="grid2" style={{ gap: 12 }}>
              {MOM.map((m) => <div key={m[0]}><label htmlFor={"mo_" + m[0]}>{m[1]}</label><input id={"mo_" + m[0]} maxLength={80} placeholder="Երգի անունը" value={cab.moments[m[0]] || ""} onChange={(e) => change({ moments: { ...cab.moments, [m[0]]: e.target.value } })} /></div>)}
            </div>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <h3>Երեկոյի ծրագիր (timeline)</h3>
              <button className="btn sm" type="button" onClick={preset}>Ձևանմուշ՝ {cab.type === "wedding" ? "հարսանիք" : "երեկո"}</button>
            </div>
            <div style={{ marginTop: 14 }}>
              {cab.timeline.length ? cab.timeline.map((r, i) => {
                const upd = (c: number, val: string) => change({ timeline: cab.timeline.map((row, j) => (j === i ? (row.map((x, k) => (k === c ? val : x)) as TimelineRow) : row)) });
                return (
                  <div key={i} className="tlg">
                    <input type="time" value={r[0]} onChange={(e) => upd(0, e.target.value)} />
                    <input value={r[1]} placeholder="Պահը" maxLength={60} onChange={(e) => upd(1, e.target.value)} />
                    <input className="song" value={r[2]} placeholder="Երաժշտություն" maxLength={60} onChange={(e) => upd(2, e.target.value)} />
                    <button className="x" type="button" aria-label="Ջնջել" onClick={() => change({ timeline: cab.timeline.filter((_, j) => j !== i) })}>✕</button>
                  </div>
                );
              }) : <p className="small">Ավելացրու պահեր կամ օգտագործիր ձևանմուշը։</p>}
            </div>
            <button className="btn sm" type="button" onClick={() => change({ timeline: [...cab.timeline, ["", "", ""]] })}>+ Ավելացնել պահ</button>
          </div>
        </fieldset>
        <p className="small" style={{ marginTop: 12 }}>
          {locked ? "Այս ամրագրումն այլևս հնարավոր չէ փոխել։" : saved === "saving" ? "Պահվում է…" : saved === "saved" ? "Պահված է ✓ DJ-ը տեսնում է փոփոխությունները։" : saved === "error" ? "Չհաջողվեց պահել, փորձիր կրկին։" : "Փոփոխությունները պահվում են ավտոմատ և երևում են DJ-ին։"}
        </p>
      </div>
    </section>
  );
}
