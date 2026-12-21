import { useSyncExternalStore } from "react";
import { CERTS, type Cert, type Txt } from "../catalog.ts";
import counts from "../counts.json";

export type Lang = "fr" | "en";
export type Theme = "system" | "light" | "dark";
export type Mode = "practice" | "exam";

/** Une question en cours : ordre d'affichage des réponses, réponse choisie (0 = juste), marquage. */
export interface Item { id: string; order: number[]; answer: number | null; flag: boolean }
export interface Session {
  cert: string; exam: string; mode: Mode; items: Item[]; index: number;
  start: number; end: number | null; finished: number | null;
}
export interface HistoryEntry { date: string; cert: string; exam: string; ok: number; n: number }

interface State {
  lang: Lang; theme: Theme; contentLang: Lang;
  /** Dernier résultat par question : [juste, domaine] */
  last: Record<string, Record<string, [0 | 1, number]>>;
  history: HistoryEntry[];
  session: Session | null;
}

const KEY = "trainup.v1";
const initial: State = {
  lang: "fr", theme: "system", contentLang: "en", last: {}, history: [], session: null,
};

function load(): State {
  try { return { ...initial, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return initial; }
}

let state = load();
const listeners = new Set<() => void>();

export const getState = () => state;
export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stockage indisponible : la session reste en mémoire */ }
  if (patch.theme) applyTheme();
  if (patch.lang) document.documentElement.lang = state.lang;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useStore = () => useSyncExternalStore(subscribe, getState);

const media = matchMedia("(prefers-color-scheme: dark)");
export function applyTheme() {
  const dark = state.theme === "dark" || (state.theme === "system" && media.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
media.addEventListener("change", applyTheme);
document.documentElement.lang = state.lang;
// Garde les onglets ouverts synchronisés
addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  state = load(); applyTheme(); listeners.forEach((l) => l());
});

/** t("texte français", "English text") ou t({ fr, en }) */
export function useT() {
  const { lang } = useStore();
  return (fr: string | Txt, en?: string) => typeof fr === "string" ? (lang === "fr" ? fr : en ?? fr) : fr[lang];
}

const COUNTS = counts as Record<string, number[]>;
export const countFor = (cert: Cert, domains?: number[]) =>
  (domains ?? cert.domains.map((_, i) => i)).reduce((n, d) => n + COUNTS[cert.id][d], 0);
export const TOTAL = CERTS.reduce((n, c) => n + countFor(c), 0);

/** Part de questions maîtrisées (dernière réponse juste), par domaine */
export function masteryOf(s: State, cert: Cert): number[] {
  const ok = cert.domains.map(() => 0);
  for (const [good, d] of Object.values(s.last[cert.id] ?? {})) if (good) ok[d]++;
  return ok.map((n, d) => Math.min(1, n / (COUNTS[cert.id][d] || 1)));
}
export const masteredCount = (s: State, cert: Cert) =>
  Object.values(s.last[cert.id] ?? {}).filter(([good]) => good).length;
