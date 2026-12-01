"use client";
import { useEffect, useState } from "react";
import { api, toast } from "@/lib/bus";
import { LiveReq } from "@/lib/config";

type State = { queue: LiveReq[]; poll: Record<string, number> };

function QrDemo() {
  let seed = 7;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < 25; y++)
    for (let x = 0; x < 25; x++) {
      if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)) continue;
      if (r() > 0.52) cells.push(<rect key={x + "-" + y} x={x} y={y} width="1" height="1" fill="#000" />);
    }
  const finder = (x: number, y: number) => (
    <g key={"f" + x + y}><rect x={x} y={y} width="7" height="7" fill="#000" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" /><rect x={x + 2} y={y + 2} width="3" height="3" fill="#000" /></g>
  );
  return <svg width="84" height="84" viewBox="0 0 25 25" aria-label="QR կոդ (օրինակ)">{cells}{finder(0, 0)}{finder(18, 0)}{finder(0, 18)}</svg>;
}

export default function Live() {
  const [st, setSt] = useState<State>({ queue: [], poll: {} });
  const [f, setF] = useState({ song: "", tbl: "7", from: "", msg: "", vip: false });
  const [voted, setVoted] = useState<Set<number>>(new Set());

  useEffect(() => {
    const load = () => api<State>("/api/live").then(setSt).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  async function act(body: Record<string, unknown>, msg?: string) {
    try {
      setSt(await api<State>("/api/live", { body }));
      if (msg) toast(msg);
    } catch (e) {
      toast((e as Error).message);
    }
  }

  const tot = Object.values(st.poll).reduce((a, b) => a + b, 0) || 1;
  const shout = st.queue.filter((q) => q.msg).slice(-1)[0];
  return (
    <section className="band" id="live">
      <div className="wrap">
        <h2>Live երգի պատվեր</h2>
        <p className="lead">Սեղաններին դրվում է QR կոդ. հյուրը սկանավորում է, պատվիրում երգ կամ շնորհավորանք, քվեարկում հաջորդ ժանրի համար, իսկ DJ-ը տեսնում է հերթը իր էկրանին։</p>
        <div className="live">
          <div className="phone">
            <div className="qr"><QrDemo /><div><b>Հյուրի էկրան</b><div className="small">Սեղանի QR → այս ձևը</div></div></div>
            <form onSubmit={(e) => { e.preventDefault(); if (!f.song.trim()) return; act({ action: "request", ...f }, "Պատվերը DJ-ի էկրանին է"); setF({ song: "", tbl: f.tbl, from: "", msg: "", vip: false }); }}>
              <label htmlFor="rqSong">Երգ / կատարող</label><input id="rqSong" required maxLength={80} placeholder="Օր.՝ մեր առաջին պարի երգը" value={f.song} onChange={(e) => setF({ ...f, song: e.target.value })} />
              <div className="grid2" style={{ gap: 10 }}>
                <div><label htmlFor="rqTbl">Սեղան №</label><input id="rqTbl" type="number" min={1} max={99} value={f.tbl} onChange={(e) => setF({ ...f, tbl: e.target.value })} /></div>
                <div><label htmlFor="rqFrom">Անուն</label><input id="rqFrom" maxLength={30} placeholder="Անի" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></div>
              </div>
              <label htmlFor="rqMsg">Շնորհավորանք (կցուցադրվի էկրանին)</label><input id="rqMsg" maxLength={100} placeholder="Սիրում ենք ձեզ 💛" value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} />
              <label style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 400 }}><input type="checkbox" style={{ width: 22, minHeight: 22 }} checked={f.vip} onChange={(e) => setF({ ...f, vip: e.target.checked })} /> VIP պատվեր՝ հերթից դուրս (+5 000 ֏)</label>
              <button className="btn pri" style={{ width: "100%", marginTop: 12 }}>Ուղարկել DJ-ին</button>
            </form>
            <label style={{ marginTop: 20 }}>Ի՞նչ միացնենք հիմա</label>
            <div className="chips">{Object.keys(st.poll).map((k) => <button key={k} type="button" className="chip" onClick={() => act({ action: "poll", genre: k }, "Ձայնդ հաշվված է")}>{k}</button>)}</div>
          </div>
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}><h3>DJ-ի էկրան</h3><span className="pill ok">{st.queue.length} պատվեր</span></div>
            <div className="small" style={{ margin: "10px 0", minHeight: 22 }}>{shout && <>💬 <b>{shout.msg}</b> — սեղան {shout.tbl}</>}</div>
            <ul className="q">
              {st.queue.length ? st.queue.map((q) => (
                <li key={q.id} className={q.vip ? "vip" : ""}>
                  <div className="t"><b>{q.song}</b><small>Սեղան {q.tbl}{q.from_name ? " · " + q.from_name : ""}{q.vip ? " · VIP" : ""}</small></div>
                  <button className="vote" type="button" aria-label="Կողմ" disabled={voted.has(q.id)} onClick={() => { setVoted(new Set(voted).add(q.id)); act({ action: "vote", id: q.id }); }}>▲ {q.votes}</button>
                </li>
              )) : <li className="small">Հերթը դատարկ է։ Ուղարկիր պատվեր հյուրի էկրանից։</li>}
            </ul>
            <h3 style={{ marginTop: 22 }}>Հյուրերի քվեարկություն</h3>
            {Object.entries(st.poll).map(([k, v]) => (
              <div key={k} className="bar"><span className="lb">{k}</span><div className="tr"><div className="fl" style={{ width: (v / tot) * 100 + "%" }} /></div><span className="n">{Math.round((v / tot) * 100)}%</span></div>
            ))}
            <p className="small" style={{ marginTop: 12 }}>DJ-ը հերթը կառավարում է ադմին վահանակից։</p>
          </div>
        </div>
      </div>
    </section>
  );
}
