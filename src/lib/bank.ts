import { useEffect, useState } from "react";
import type { Cert } from "../catalog.ts";
import { parseBank, parseIso, type Bank, type IsoFile } from "./parse.ts";
import { useStore, type Lang } from "./store.ts";

const files = import.meta.glob<string>("../../content/*.txt", { query: "?raw", import: "default" });
const cache = new Map<string, Promise<Bank>>();

export function loadBank(id: string, lang: Lang): Promise<Bank> {
  const key = id === "iso27001" ? `${id}.${lang}` : id;
  let p = cache.get(key);
  if (!p) {
    p = id === "iso27001"
      ? import("../../content/iso27001.json").then((m) => parseIso(m.default as unknown as IsoFile, lang))
      : files[`../../content/${id}.txt`]().then(parseBank);
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

export function useBank(cert: Cert | undefined) {
  const { contentLang } = useStore();
  const id = cert?.id;
  const [state, set] = useState<{ id?: string; bank?: Bank; error?: boolean }>({});
  useEffect(() => {
    if (!id) return;
    let live = true;
    loadBank(id, contentLang).then((bank) => live && set({ id, bank }), () => live && set({ id, error: true }));
    return () => { live = false; };
  }, [id, contentLang]);
  return state.id === id ? state : {};
}
