"use client";
import { useEffect, useRef, useState } from "react";
import { analyser, play, retune, subscribe } from "@/lib/audio";
import { prefillBooking } from "@/lib/bus";
import { PK, PkgKey, amd } from "@/lib/config";

function usePlayer() {
  const [s, setS] = useState<{ id: string | null; name: string; bpm: number }>({ id: null, name: "", bpm: 0 });
  useEffect(() => subscribe(setS), []);
  return s;
}

/* ---------------- hero with turntable ---------------- */
export function Hero() {
  const p = usePlayer();
  const cv = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(false);
  playingRef.current = !!p.id;

  useEffect(() => {
    const c = cv.current!;
    const cx = c.getContext("2d")!;
    let W = 0, H = 0, raf = 0;
    const fit = () => {
      const r = c.getBoundingClientRect(), dp = devicePixelRatio || 1;
      W = r.width; H = r.height; c.width = W * dp; c.height = H * dp; cx.setTransform(dp, 0, 0, dp, 0, 0);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    const fd = new Uint8Array(64);
    const draw = (ts: number) => {
      cx.clearRect(0, 0, W, H);
      const n = W < 400 ? 24 : 40, g = 3, bw = (W - g * (n - 1)) / n, an = analyser();
      const live = playingRef.current && an;
      if (live) an!.getByteFrequencyData(fd);
      for (let i = 0; i < n; i++) {
        const v = live ? fd[Math.floor((i * 44) / n) + 1] / 255 : 0.12 + 0.08 * Math.sin(ts / 700 + i * 0.5);
        const h = Math.max(4, v * H), x = i * (bw + g);
        const gr = cx.createLinearGradient(0, H, 0, H - h);
        gr.addColorStop(0, "#ff5a4e"); gr.addColorStop(1, "#ffe3b8");
        cx.fillStyle = gr; cx.beginPath();
        if (cx.roundRect) cx.roundRect(x, H - h, bw, h, 3); else cx.rect(x, H - h, bw, h);
        cx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return (
    <section className="band">
      <div className="hero">
        <div>
          <h1>Քո երեկոյի <em>ձայնը</em>՝ առաջին պարից մինչև վերջին երգը</h1>
          <p className="lead" style={{ marginTop: 18 }}>DJ NOVA — հարսանիքներ, ծնունդներ, կորպորատիվներ և ակումբային երեկոներ Երևանում և մարզերում։ Ընտրիր օրը, սրահը և փաթեթը, տես գինը անմիջապես և ամրագրիր 3 րոպեում։</p>
          <div className="cta">
            <a className="btn pri" href="#book">Ամրագրել օրը</a>
            <button className="btn" type="button" onClick={() => play("hero", "NOVA club groove", 124, "house")}>{p.id === "hero" ? "■ Կանգնեցնել" : "▶ Լսել դեմո բիթը"}</button>
          </div>
          <div className="facts"><span>Ազատ օրերը՝ իրական ժամանակում</span><span>Գինը՝ անմիջապես</span><span>Պլեյլիստը՝ քո ձեռքում</span></div>
        </div>
        <div className={"deckbox" + (p.id ? " playing" : "")}>
          <svg className="deck" viewBox="0 0 400 330" role="img" aria-label="Պտտվող վինիլային նվագարկիչ">
            <defs>
              <linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d1f2a" /><stop offset="1" stopColor="#1c0d13" /></linearGradient>
              <radialGradient id="vn" cx=".5" cy=".5" r=".5"><stop offset=".28" stopColor="#2b2427" /><stop offset="1" stopColor="#0b0809" /></radialGradient>
              <linearGradient id="sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".18" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
            </defs>
            <rect x="8" y="14" width="384" height="306" rx="24" fill="#0e0609" opacity=".6" />
            <rect x="6" y="6" width="384" height="306" rx="24" fill="url(#pl)" stroke="#55303c" />
            <rect x="8" y="8" width="380" height="3" rx="2" fill="#fff" opacity=".08" />
            <circle cx="170" cy="170" r="132" fill="#090406" />
            <circle cx="170" cy="170" r="132" fill="none" stroke="#5a3340" strokeWidth="2" strokeDasharray="2 5" />
            <g className="rec">
              <circle cx="170" cy="170" r="122" fill="url(#vn)" />
              <g fill="none" stroke="#fff" strokeOpacity=".06">
                {[112, 103, 95, 86, 77, 68, 58].map((r) => <circle key={r} cx="170" cy="170" r={r} />)}
              </g>
              <path d="M80 110 A110 110 0 0 1 150 62 L160 100 A75 75 0 0 0 112 130Z" fill="url(#sh)" />
              <circle cx="170" cy="170" r="40" fill="#ff5a4e" />
              <circle cx="170" cy="170" r="40" fill="none" stroke="#ffe3b8" strokeWidth="2" strokeDasharray="4 6" />
              <text x="170" y="166" textAnchor="middle" fontFamily="Unbounded,sans-serif" fontWeight="800" fontSize="15" fill="#1a0508">NOVA</text>
              <text x="170" y="184" textAnchor="middle" fontFamily="Unbounded,sans-serif" fontSize="8" fill="#1a0508">SIDE A</text>
              <circle cx="170" cy="170" r="4" fill="#ffe3b8" />
            </g>
            <g className="arm">
              <circle cx="338" cy="64" r="22" fill="#2a151d" stroke="#6b3d4a" />
              <circle cx="338" cy="64" r="9" fill="#ffe3b8" />
              <path d="M338 64 L320 210 L282 250" fill="none" stroke="#e8d3c0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="266" y="244" width="26" height="16" rx="3" transform="rotate(-40 279 252)" fill="#ff5a4e" />
            </g>
            <g>
              <rect x="316" y="236" width="56" height="62" rx="10" fill="#1a0b11" stroke="#55303c" />
              <circle cx="332" cy="254" r="7" fill="#ffe3b8" /><circle cx="356" cy="254" r="7" fill="#ff5a4e" />
              <rect x="326" y="272" width="36" height="5" rx="2" fill="#55303c" /><rect x="336" y="268" width="8" height="13" rx="2" fill="#ffe3b8" />
            </g>
          </svg>
          <div className="eq"><canvas ref={cv} /></div>
          <div className="nowp"><span>Հիմա՝ <b>{p.id ? p.name : "լռություն"}</b></span><span>{p.id ? p.bpm + " BPM" : "— BPM"}</span></div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- mood picker ---------------- */
const GEN = ["Հայկական", "Ռուսական", "Pop", "House", "Hip-Hop", "Ռետրո", "Latino"];
export function Mood() {
  const p = usePlayer();
  const [en, setEn] = useState(60);
  const [era, setEra] = useState(40);
  const [gSel, setG] = useState<string[]>(["Հայկական", "Pop"]);
  const bpm = Math.round(92 + en * 0.4);
  const has = (g: string) => gSel.includes(g);
  const pat = has("Հայկական") && en > 55 ? "arm" : has("Hip-Hop") && en < 60 ? "hiphop" : en > 70 || has("House") ? "house" : "pop";
  const title = en < 30 ? "Էլեգանտ ֆոն" : en < 60 ? "Ոսկե միջին" : en < 85 ? "Պարային երեկո" : "Ակումբային պայթյուն";
  const eraT = era < 35 ? "80-ականների–2000-ականների դասականներ" : era < 70 ? "խառը՝ դասական + վերջին տարիների հիթեր" : "վերջին 2 տարվա թարմ հիթեր";
  useEffect(() => retune("mood", bpm, pat), [bpm, pat]);
  const plan = [
    `Ժանրեր՝ ${gSel.length ? gSel.join(", ") : "DJ-ի ընտրությամբ"}`,
    `Ընտրանի՝ ${eraT}`,
    en < 50 ? "Առաջին 2 ժամը՝ lounge, հետո աստիճանական բարձրացում" : "Արագ մեկնարկ, 40 րոպե բլոկներ՝ կարճ դադարներով",
    has("Հայկական") ? "Հայկական պարային բլոկ՝ ամեն ժամը մեկ" : "Բլոկների հերթագայություն ըստ հյուրերի արձագանքի",
  ];
  return (
    <section className="band" id="mood" style={{ background: "var(--s1)" }}>
      <div className="wrap">
        <h2>Ընտրիր երեկոյի մթնոլորտը</h2>
        <p className="lead">Շարժիր սլայդերները. կտեսնես սեթի կառուցվածքը, տեմպը և կարող ես լսել, թե ինչպես կհնչի։</p>
        <div className="mood">
          <div className="card">
            <label htmlFor="mEn">Էներգիա</label>
            <input type="range" id="mEn" min={0} max={100} value={en} onChange={(e) => setEn(+e.target.value)} />
            <div className="rng"><span>Հանգիստ ֆոն</span><span>Պարահրապարակ</span></div>
            <label htmlFor="mEra">Ժամանակաշրջան</label>
            <input type="range" id="mEra" min={0} max={100} value={era} onChange={(e) => setEra(+e.target.value)} />
            <div className="rng"><span>Ռետրո 80–00</span><span>Թարմ հիթեր</span></div>
            <label>Ժանրեր</label>
            <div className="chips">
              {GEN.map((g) => (
                <button key={g} type="button" className="chip" aria-pressed={has(g)} onClick={() => setG(has(g) ? gSel.filter((x) => x !== g) : [...gSel, g])}>{g}</button>
              ))}
            </div>
          </div>
          <div className="card res">
            <div className="small">Առաջարկվող տեմպ</div>
            <div className="num">{bpm} BPM</div>
            <h3 style={{ marginTop: 8 }}>{title}</h3>
            <ul>{plan.map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="cta" style={{ marginTop: 18 }}>
              <button className="btn cr" type="button" onClick={() => play("mood", "Մթնոլորտի նմուշ", bpm, pat)}>{p.id === "mood" ? "■ Կանգնեցնել" : "▶ Լսել այս տեմպով"}</button>
              <a className="btn" href="#book" onClick={() => prefillBooking({ note: `Մթնոլորտ՝ ${title}, ${bpm} BPM, ժանրեր՝ ${gSel.join(", ")}` })}>Ամրագրել այս ոճով</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- packages ---------------- */
export function Packages() {
  return (
    <section className="band" id="packages">
      <div className="wrap">
        <h2>Փաթեթներ</h2>
        <p className="lead">Գները ներառում են սարքավորումների տեղափոխումն ու տեղադրումը Երևանի սահմաններում։ Լրացուցիչ ժամերն ու ծառայությունները՝ ամրագրման ժամանակ։</p>
        <div className="grid3">
          {(Object.entries(PK) as [PkgKey, (typeof PK)[PkgKey]][]).map(([k, p]) => (
            <div key={k} className={"card pk" + (p.hot ? " hot" : "")}>
              {p.hot && <span className="pill paid" style={{ alignSelf: "flex-start" }}>Ամենապահանջվածը</span>}
              <h3 style={{ marginTop: 8 }}>{p.name}</h3>
              <div className="price">{amd(p.price)}</div>
              <div className="small">{p.hours} ժամ · լրացուցիչ ժամ՝ {amd(p.extra)}</div>
              <ul>{p.list.map((l) => <li key={l}>{l}</li>)}</ul>
              <a href="#book" className={"btn" + (p.hot ? " pri" : "")} onClick={() => prefillBooking({ pkg: k })}>Ընտրել {p.name}</a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- mixes ---------------- */
const MIX: [string, string, string, number, string][] = [
  ["m1", "Wedding warm-up", "Pop · հանգիստ մեկնարկ", 108, "pop"],
  ["m2", "Club night", "House · պարահրապարակ", 126, "house"],
  ["m3", "Հայկական պարեր", "Ազգային ռիթմ · էներգիա", 132, "arm"],
  ["m4", "Hip-Hop lounge", "Hip-Hop · երեկոյան", 90, "hiphop"],
];
export function Mixes() {
  const p = usePlayer();
  return (
    <section className="band" id="mixes" style={{ background: "var(--s1)" }}>
      <div className="wrap">
        <h2>Միքսեր</h2>
        <p className="lead">Սեղմիր և լսիր։ Նվագարկիչը կապված է վերևի վինիլի և էկվալայզերի հետ։</p>
        <div className="grid2">
          {MIX.map((m) => (
            <div key={m[0]} className={"card mix" + (p.id === m[0] ? " on" : "")}>
              <button className="play" type="button" aria-label={"Նվագարկել " + m[1]} onClick={() => play(m[0], m[1], m[3], m[4])}>{p.id === m[0] ? "■" : "▶"}</button>
              <div className="meta"><h3>{m[1]}</h3><div className="small">{m[2]}</div></div>
              <span className="pill">{m[3]} BPM</span>
            </div>
          ))}
        </div>
        <p className="small" style={{ marginTop: 12 }}>Դեմո բիթերը գեներացվում են բրաուզերում. դրանց փոխարեն կարելի է տեղադրել SoundCloud / Mixcloud միքսեր։</p>
      </div>
    </section>
  );
}
