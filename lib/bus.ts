"use client";
// Small cross-component event bus (toast, prefill booking, open cabinet, availability refresh).

export function toast(text: string) {
  window.dispatchEvent(new CustomEvent("nova:toast", { detail: text }));
}
export type Prefill = { note?: string; pkg?: string };
export function prefillBooking(p: Prefill) {
  window.dispatchEvent(new CustomEvent("nova:prefill", { detail: p }));
}
export function openCabinet(code: string, phone: string) {
  window.dispatchEvent(new CustomEvent("nova:cabinet", { detail: { code, phone } }));
}
export function on<T>(name: string, fn: (d: T) => void) {
  const h = (e: Event) => fn((e as CustomEvent<T>).detail);
  window.addEventListener(name, h);
  return () => window.removeEventListener(name, h);
}

export async function api<T = unknown>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const r = await fetch(url, {
    method: init?.method || (init?.body ? "POST" : "GET"),
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error || "Սխալ, փորձիր կրկին");
  return data as T;
}
