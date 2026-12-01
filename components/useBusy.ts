"use client";
import { useCallback, useEffect, useState } from "react";
import { api, on } from "@/lib/bus";

/** Busy dates from the server. Any component can trigger a refresh with refreshBusy(). */
export function refreshBusy() {
  window.dispatchEvent(new CustomEvent("nova:busy"));
}

export function useBusy() {
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const load = useCallback(async () => {
    try {
      const r = await api<{ busy: string[] }>("/api/availability");
      setBusy(new Set(r.busy));
    } catch {
      /* keep previous */
    } finally {
      setLoaded(true);
    }
  }, []);
  useEffect(() => {
    load();
    const off = on("nova:busy", load);
    const t = setInterval(load, 60000);
    return () => { off(); clearInterval(t); };
  }, [load]);
  return { busy, loaded, reload: load };
}
