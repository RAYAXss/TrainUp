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
export interface HistoryEntry { date: string; cert: string; exam: string; ok: number; n: number; /** Durée en secondes */ sec?: number }

export interface State {
  lang: Lang; theme: Theme; contentLang: Lang;
  /** Dernier résultat par question : [juste, domaine] */
  last: Record<string, Record<string, [0 | 1, number]>>;
  history: HistoryEntry[];
  session: Session | null;
  /** Certifications suivies, la plus récente en premier */
  targets: string[];
  /** Questions à faire par jour */
  goal: number;
  /** Activité par jour local (AAAA-MM-JJ) : [réponses, réponses justes] */
  days: Record<string, [number, number]>;
  /** Question du jour déjà répondue */
  daily: { date: string; cert: string; id: string; answer: number } | null;
  /** Toutes les réponses données, par domaine : [réponses, réponses justes] */
  stats: Record<string, Record<number, [number, number]>>;
  /** Badges obtenus (voir awards.ts) et jour d'obtention. Un badge obtenu le reste. */
  awards: Record<string, string>;
  /** Badges gagnés pas encore célébrés */
  fresh: string[];
}

export const GOALS = [5, 10, 20, 30];

const KEY = "trainup.v1";
const initial: State = {
  lang: "fr", theme: "system", contentLang: "en", last: {}, history: [], session: null,
  targets: [], goal: 10, days: {}, daily: null, stats: {}, awards: {}, fresh: [],
};
/** Ce que « Effacer mes données » remet à zéro, en gardant les préférences */
export const EMPTY = { last: {}, history: [], session: null, targets: [], days: {}, daily: null, stats: {}, awards: {}, fresh: [] } satisfies Partial<State>;

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    // Les versions précédentes ne connaissaient pas les certifications suivies
    if (!saved.targets && saved.last) saved.targets = Object.keys(saved.last);
    return { ...initial, ...saved };
  } catch { return initial; }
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
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0d1c21" : "#f3f7f7");
}
media.addEventListener("change", applyTheme);
document.documentElement.lang = state.lang;
// Garde les onglets ouverts synchronisés
addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  state = load(); applyTheme(); listeners.forEach((l) => l());
});

/** Espaces insécables du français, pour ne jamais laisser un « ? » seul en début de ligne */
export const nbsp = (s: string) => s.replace(/ (?=[?!:;%€»])/g, "\u00a0").replace(/« /g, "«\u00a0");

/** t("texte français", "English text") ou t({ fr, en }) */
export function useT() {
  const { lang } = useStore();
  return (fr: string | Txt, en?: string) => {
    const s = typeof fr === "string" ? (lang === "fr" ? fr : en ?? fr) : fr[lang];
    return lang === "fr" ? nbsp(s) : s;
  };
}

const COUNTS = counts as Record<string, number[]>;
export const countFor = (cert: Cert, domains?: number[]) =>
  (domains ?? cert.domains.map((_, i) => i)).reduce((n, d) => n + COUNTS[cert.id][d], 0);
export const countIn = (cert: Cert, d: number) => COUNTS[cert.id][d];
export const TOTAL = CERTS.reduce((n, c) => n + countFor(c), 0);

/** Part de questions maîtrisées (dernière réponse juste), par domaine */
export function masteryOf(s: State, cert: Cert): number[] {
  const ok = cert.domains.map(() => 0);
  for (const [good, d] of Object.values(s.last[cert.id] ?? {})) if (good) ok[d]++;
  return ok.map((n, d) => Math.min(1, n / (COUNTS[cert.id][d] || 1)));
}
export const masteredCount = (s: State, cert: Cert) =>
  Object.values(s.last[cert.id] ?? {}).filter(([good]) => good).length;

export const started = (s: State) => s.targets.length > 0 || s.history.length > 0 || Object.keys(s.days).length > 0;

export const follow = (id: string) => setState({ targets: [id, ...state.targets.filter((x) => x !== id)] });
export const unfollow = (id: string) => setState({ targets: state.targets.filter((x) => x !== id) });

/** Meilleur score d'examen blanc, ou -1 */
export const bestScore = (s: State, cert: string) =>
  s.history.filter((h) => h.cert === cert && h.n).reduce((m, h) => Math.max(m, Math.round((h.ok / h.n) * 100)), -1);
export const PASS = 70;

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Les n derniers jours, aujourd'hui en dernier (midi, pour ignorer les changements d'heure) */
export function lastDays(n: number): Date[] {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1 - i), 12));
}
export const doneToday = (s: State) => s.days[dayKey()]?.[0] ?? 0;
/** Jours d'affilée avec au moins une réponse. La série tient tant que la journée n'est pas finie. */
export function streak(s: State): number {
  const now = new Date();
  let n = 0;
  for (let i = s.days[dayKey(now)] ? 0 : 1; ; i++) {
    if (!s.days[dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12))]) return n;
    n++;
  }
}

/** Sauvegarde téléchargeable */
export const exportData = () => JSON.stringify({ app: "trainup", version: 1, date: new Date().toISOString(), data: { ...state, session: null } }, null, 2);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const count = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Relit une sauvegarde en ne gardant que des valeurs valides. Renvoie false si ce n'en est pas une. */
export function importData(text: string): boolean {
  let file: unknown;
  try { file = JSON.parse(text); } catch { return false; }
  if (!isObj(file) || file.app !== "trainup" || !isObj(file.data)) return false;
  const d = file.data;
  const known = (id: unknown): id is string => CERTS.some((c) => c.id === id);
  const last: State["last"] = {};
  for (const [cert, answers] of Object.entries(isObj(d.last) ? d.last : {})) {
    const c = CERTS.find((x) => x.id === cert);
    if (!c || !isObj(answers)) continue;
    last[cert] = Object.fromEntries(Object.entries(answers).filter((e): e is [string, [0 | 1, number]] =>
      Array.isArray(e[1]) && (e[1][0] === 0 || e[1][0] === 1) && count(e[1][1]) && e[1][1] < c.domains.length));
  }
  const stats: State["stats"] = {};
  for (const [cert, byDomain] of Object.entries(isObj(d.stats) ? d.stats : {})) {
    const c = CERTS.find((x) => x.id === cert);
    if (!c || !isObj(byDomain)) continue;
    stats[cert] = Object.fromEntries(Object.entries(byDomain).filter((e): e is [string, [number, number]] =>
      c.domains[Number(e[0])] !== undefined && Array.isArray(e[1]) && count(e[1][0]) && count(e[1][1])));
  }
  const list = (v: unknown) => (Array.isArray(v) ? v : []) as unknown[];
  setState({
    ...EMPTY, last, stats,
    history: list(d.history).filter((h): h is HistoryEntry => isObj(h) && known(h.cert) && typeof h.exam === "string"
      && typeof h.date === "string" && !Number.isNaN(Date.parse(h.date)) && count(h.ok) && count(h.n) && (h.sec === undefined || count(h.sec))).slice(0, 100),
    targets: [...new Set(list(d.targets).filter(known))],
    days: Object.fromEntries(Object.entries(isObj(d.days) ? d.days : {}).filter((e): e is [string, [number, number]] =>
      /^\d{4}-\d\d-\d\d$/.test(e[0]) && Array.isArray(e[1]) && count(e[1][0]) && count(e[1][1]))),
    awards: Object.fromEntries(Object.entries(isObj(d.awards) ? d.awards : {}).filter((e): e is [string, string] => typeof e[1] === "string" && /^\d{4}-\d\d-\d\d$/.test(e[1]))),
    goal: GOALS.includes(d.goal as number) ? d.goal as number : state.goal,
    theme: ["system", "light", "dark"].includes(d.theme as string) ? d.theme as Theme : state.theme,
    lang: d.lang === "fr" || d.lang === "en" ? d.lang : state.lang,
    contentLang: d.contentLang === "fr" || d.contentLang === "en" ? d.contentLang : state.contentLang,
  });
  return true;
}
