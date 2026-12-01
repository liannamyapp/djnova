import "server-only";
import { Booking, EVN, PK, amd, fmtDate } from "./config";

const digits = (s: string) => s.replace(/\D/g, "");

/** Sends a WhatsApp message through GREEN-API. Silently skipped when not configured. */
async function send(phone: string, message: string) {
  const id = process.env.GREEN_API_ID_INSTANCE;
  const token = process.env.GREEN_API_TOKEN;
  const base = (process.env.GREEN_API_URL || "https://api.green-api.com").replace(/\/$/, "");
  const num = digits(phone);
  if (!id || !token || num.length < 8) return;
  try {
    await fetch(`${base}/waInstance${id}/sendMessage/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId: `${num}@c.us`, message }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    console.error("GREEN-API send failed", e);
  }
}

export async function notifyNewBooking(b: Booking, venueName: string) {
  const dj = process.env.DJ_WHATSAPP;
  const lines = [
    `🎧 Նոր ամրագրում ${b.id}`,
    `${EVN[b.type]} · ${fmtDate(b.date)}, ${b.time} · ${b.hours} ժ`,
    `Վայր՝ ${venueName}`,
    `Փաթեթ՝ ${PK[b.pkg].name}, ${b.guests} հյուր`,
    `Գումար՝ ${amd(b.total)}`,
    `Հաճախորդ՝ ${b.name}, ${b.phone} (${b.msgr})`,
    b.note ? `Նշում՝ ${b.note}` : "",
  ].filter(Boolean);
  const jobs: Promise<void>[] = [];
  if (dj) jobs.push(send(dj, lines.join("\n")));
  if (b.msgr === "WhatsApp")
    jobs.push(send(b.phone, `Բարև ձեզ, ${b.name}։ DJ NOVA-ն ստացել է ձեր հայտը (${b.id}, ${fmtDate(b.date)})։ Շուտով կկապվենք ձեզ հետ։ Կաբինետ մուտքի կոդը՝ ${b.id}`));
  await Promise.all(jobs);
}

export async function notifyStatus(b: Booking, statusLabel: string) {
  if (b.msgr !== "WhatsApp") return;
  await send(b.phone, `DJ NOVA · ${b.id} (${fmtDate(b.date)})\nԿարգավիճակ՝ ${statusLabel}`);
}
