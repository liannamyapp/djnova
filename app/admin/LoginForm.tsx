"use client";
import { useState } from "react";
import { api } from "@/lib/bus";

export default function LoginForm({ demo }: { demo: boolean }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await api("/api/admin/login", { body: { password: pw } });
      location.reload();
    } catch (er) {
      setErr((er as Error).message);
      setBusy(false);
    }
  }
  return (
    <form className="card" style={{ maxWidth: 420 }} onSubmit={go}>
      <h2 style={{ fontSize: 28 }}>DJ մուտք</h2>
      <label htmlFor="pw">Գաղտնաբառ</label>
      <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      <button className="btn pri" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Ստուգվում է…" : "Մուտք"}</button>
      <div className="err">{err}</div>
      {demo && <p className="small">Գաղտնաբառը դեռ չի սահմանված (ADMIN_PASSWORD), դեմո գաղտնաբառը՝ 1234։</p>}
    </form>
  );
}
