/** Badges : un par thème (domaine), un premium par examen, et des succès transversaux. */
import { CERTS, certById, type Cert, type Exam, type Txt } from "../catalog.ts";
import type { IconName } from "../components/icons.ts";
import { countIn, dayKey, getState, setState, streak, type State } from "./store.ts";

/** Part des questions d'un thème à maîtriser pour son badge */
export const THEME_RATE = 0.8;
/** Le badge premium demande ce score, sur ce nombre de jours différents */
export const PREMIUM_SCORE = 80;
export const PREMIUM_DAYS = 2;

export const themeId = (cert: string, d: number) => `${cert}/${d}`;
export const premiumId = (cert: string, exam: string) => `${cert}:${exam}`;
export const examDomains = (exam: Exam) => Object.keys(exam.weights).map(Number);
export const premiumName = (cert: Cert, exam: Exam) => (exam.name ? `${cert.name} ${exam.name}` : cert.name);

const masteredIn = (s: State, cert: string, d: number) =>
  Object.values(s.last[cert] ?? {}).filter(([ok, x]) => ok && x === d).length;

export interface Theme { d: number; done: number; need: number; total: number; earned: boolean }
export function themeOf(s: State, cert: Cert, d: number): Theme {
  const total = countIn(cert, d);
  const need = Math.ceil(total * THEME_RATE);
  return { d, total, need, done: Math.min(total, masteredIn(s, cert.id, d)), earned: themeId(cert.id, d) in s.awards };
}

/** Jours différents avec un examen blanc réussi au niveau premium */
const premiumDays = (s: State, cert: string, exam: string) => new Set(
  s.history.filter((h) => h.cert === cert && h.exam === exam && h.n && h.ok / h.n >= PREMIUM_SCORE / 100).map((h) => dayKey(new Date(h.date))),
).size;

export interface Path { themes: Theme[]; earned: number; days: number; premium: boolean; /** Avancement vers le badge premium, de 0 à 100 */ progress: number }
/** Deux tiers pour les thèmes, un tiers pour les examens blancs */
export function pathOf(s: State, cert: Cert, exam: Exam): Path {
  const themes = examDomains(exam).map((d) => themeOf(s, cert, d));
  const days = Math.min(PREMIUM_DAYS, premiumDays(s, cert.id, exam.id));
  const premium = premiumId(cert.id, exam.id) in s.awards;
  const part = themes.reduce((n, x) => n + (x.earned ? 1 : Math.min(1, x.done / x.need)), 0) / themes.length;
  return {
    themes, days, premium, earned: themes.filter((x) => x.earned).length,
    // Jamais 100 % avant d'avoir le badge
    progress: premium ? 100 : Math.min(99, Math.round((part * 2 + days / PREMIUM_DAYS) / 3 * 100)),
  };
}

export interface Feat { id: string; icon: IconName; name: Txt; how: Txt; goal: number; value: (s: State) => number }
const x = (fr: string, en: string): Txt => ({ fr, en });
const answers = (s: State) => Object.values(s.days).reduce((n, [a]) => n + a, 0);
export const FEATS: Feat[] = [
  { id: "feat:first", icon: "star", name: x("Premiers pas", "First steps"), how: x("Répondre à 10 questions", "Answer 10 questions"), goal: 10, value: answers },
  { id: "feat:100", icon: "bolt", name: x("Centurion", "Centurion"), how: x("Répondre à 100 questions", "Answer 100 questions"), goal: 100, value: answers },
  { id: "feat:500", icon: "layers", name: x("Marathonien", "Marathon"), how: x("Répondre à 500 questions", "Answer 500 questions"), goal: 500, value: answers },
  { id: "feat:streak3", icon: "flame", name: x("Bien lancé", "Warming up"), how: x("3 jours de suite", "3 days in a row"), goal: 3, value: streak },
  { id: "feat:streak7", icon: "calendar", name: x("Semaine parfaite", "Perfect week"), how: x("7 jours de suite", "7 days in a row"), goal: 7, value: streak },
  { id: "feat:mock", icon: "check", name: x("Dans le bain", "In at the deep end"), how: x("Terminer un examen blanc", "Finish a mock exam"), goal: 1, value: (s) => s.history.length },
  { id: "feat:perfect", icon: "target", name: x("Sans faute", "Flawless"), how: x("100 % à un examen blanc", "100% in a mock exam"), goal: 1, value: (s) => (s.history.some((h) => h.n && h.ok === h.n) ? 1 : 0) },
  { id: "feat:themes", icon: "badge", name: x("Collectionneur", "Collector"), how: x("10 badges de thème", "10 theme badges"), goal: 10, value: (s) => Object.keys(s.awards).filter((id) => id.includes("/")).length },
];

/** Badges dont les conditions sont remplies maintenant */
function reached(s: State): string[] {
  const out: string[] = [];
  for (const cert of CERTS) {
    if (!s.last[cert.id]) continue;
    cert.domains.forEach((_, d) => { const t = themeOf(s, cert, d); if (t.done >= t.need) out.push(themeId(cert.id, d)); });
    for (const exam of cert.exams) {
      const themes = examDomains(exam).every((d) => themeId(cert.id, d) in s.awards || out.includes(themeId(cert.id, d)));
      if (themes && premiumDays(s, cert.id, exam.id) >= PREMIUM_DAYS) out.push(premiumId(cert.id, exam.id));
    }
  }
  return out;
}

/** Ajoute les badges qui viennent d'être gagnés. `quiet` : sans les célébrer (données d'une ancienne version). */
export function checkAwards(quiet = false) {
  const today = dayKey();
  const add = (ids: string[]) => {
    const s = getState();
    const won = ids.filter((id) => !(id in s.awards));
    if (won.length) setState({
      awards: { ...s.awards, ...Object.fromEntries(won.map((id) => [id, today])) },
      fresh: quiet ? s.fresh : [...s.fresh, ...won],
    });
  };
  add(reached(getState()));
  // Ensuite, car un succès compte les badges de thème
  add(FEATS.filter((f) => f.value(getState()) >= f.goal).map((f) => f.id));
}

export type Award =
  | { kind: "theme"; cert: Cert; d: number }
  | { kind: "premium"; cert: Cert; exam: Exam }
  | { kind: "feat"; feat: Feat };
export function awardById(id: string): Award | null {
  const feat = FEATS.find((f) => f.id === id);
  if (feat) return { kind: "feat", feat };
  const [certId, key] = id.split(/[/:]/);
  const cert = certById(certId);
  if (!cert) return null;
  if (id.includes("/")) return cert.domains[Number(key)] ? { kind: "theme", cert, d: Number(key) } : null;
  const exam = cert.exams.find((e) => e.id === key);
  return exam ? { kind: "premium", cert, exam } : null;
}
