import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import AdminPanel from "./AdminPanel";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "DJ NOVA — ադմին", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const authed = await isAdmin();
  return (
    <>
      <header>
        <div className="hd">
          <a className="brand" href="/">NOV<b>A</b></a>
          <span className="small" style={{ flex: 1 }}>Ադմին վահանակ</span>
          <a className="btn sm" href="/">← Կայք</a>
        </div>
      </header>
      <main className="band" style={{ background: "#110709", minHeight: "80vh" }}>
        <div className="wrap">{authed ? <AdminPanel /> : <LoginForm demo={!process.env.ADMIN_PASSWORD} />}</div>
      </main>
    </>
  );
}
