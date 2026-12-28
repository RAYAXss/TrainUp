import type { Cert, Exam } from "../catalog.ts";
import type { Bank, Question } from "./parse.ts";
import { checkAwards } from "./awards.ts";
import { dayKey, follow, getState, setState, type Mode, type Session } from "./store.ts";

export function shuffle<T>(list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Répartit la taille de l'examen blanc entre domaines, selon les poids et les questions disponibles. */
export function quotas(exam: Exam, available: (d: number) => number): Record<number, number> {
  const ds = Object.keys(exam.weights).map(Number);
  const sum = ds.reduce((n, d) => n + exam.weights[d], 0);
  const q: Record<number, number> = {};
  for (const d of ds) q[d] = Math.min(available(d), Math.max(1, Math.floor((exam.weights[d] / sum) * exam.size)));
  let left = exam.size - ds.reduce((n, d) => n + q[d], 0);
  while (left > 0) {
    // Donne la question suivante au domaine le plus en dessous de son poids
    const open = ds.filter((d) => q[d] < available(d));
    if (!open.length) break;
    open.sort((a, b) => q[a] / exam.weights[a] - q[b] / exam.weights[b]);
    q[open[0]]++; left--;
  }
  return q;
}
export const mockSize = (exam: Exam, available: (d: number) => number) =>
  Object.values(quotas(exam, available)).reduce((a, b) => a + b, 0);

/** Garde ensemble, et dans l'ordre, les questions qui partagent un texte ou un scénario. */
function group(list: Question[], bank: Bank): Question[] {
  const key = (q: Question) => q.scenario?.title ?? q.context ?? q.id;
  const seen = new Set<string>(); const out: Question[] = [];
  for (const q of list) {
    const k = key(q);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(...bank.questions.filter((x) => key(x) === k && list.includes(x)));
  }
  return out;
}

export function startSession(cert: Cert, exam: Exam, bank: Bank, mode: Mode, list: Question[]) {
  const items = group(list, bank).map((q) => ({ id: q.id, order: shuffle(q.a.map((_, i) => i)), answer: null, flag: false }));
  const now = Date.now();
  follow(cert.id);
  setState({
    session: {
      cert: cert.id, exam: exam.id, mode, items, index: 0, start: now,
      end: mode === "exam" ? now + Math.round(items.length * exam.pace) * 60_000 : null, finished: null,
    },
  });
}

export function mockQuestions(exam: Exam, bank: Bank): Question[] {
  const q = quotas(exam, (d) => bank.questions.filter((x) => x.d === d).length);
  return Object.entries(q).flatMap(([d, n]) => shuffle(bank.questions.filter((x) => x.d === Number(d))).slice(0, n));
}

/** Questions du jour : d'abord les nouvelles, puis les erreurs, puis le reste. */
export function dailyQuestions(cert: Cert, bank: Bank, n: number, exam?: Exam): Question[] {
  const last = getState().last[cert.id] ?? {};
  const rank = (q: Question) => (!last[q.id] ? 0 : last[q.id][0] === 0 ? 1 : 2);
  return shuffle(bank.questions.filter((q) => !exam || q.d in exam.weights)).sort((a, b) => rank(a) - rank(b)).slice(0, n);
}

/** Enregistre des résultats. `given` : la question a reçu une réponse (sinon elle ne compte pas dans l'activité) */
export function record(cert: string, results: { id: string; ok: boolean; d: number; given?: boolean }[]) {
  const { last, days, stats } = getState();
  const given = results.filter((r) => r.given !== false);
  const mine = { ...stats[cert] };
  for (const r of given) { const [a, b] = mine[r.d] ?? [0, 0]; mine[r.d] = [a + 1, b + (r.ok ? 1 : 0)]; }
  const [n, ok] = days[dayKey()] ?? [0, 0];
  setState({
    last: { ...last, [cert]: { ...last[cert], ...Object.fromEntries(results.map((r) => [r.id, [r.ok ? 1 : 0, r.d]])) } },
    days: given.length ? { ...days, [dayKey()]: [n + given.length, ok + given.filter((r) => r.ok).length] } : days,
    stats: { ...stats, [cert]: mine },
  });
  checkAwards();
}

export function finishSession(s: Session, bank: Bank) {
  if (s.finished) return;
  const ok = s.items.filter((i) => i.answer === 0).length;
  if (s.mode === "exam") {
    const dom = new Map(bank.questions.map((q) => [q.id, q.d]));
    record(s.cert, s.items.map((i) => ({ id: i.id, ok: i.answer === 0, d: dom.get(i.id) ?? 0, given: i.answer !== null })));
    setState({ history: [{ date: new Date().toISOString(), cert: s.cert, exam: s.exam, ok, n: s.items.length, sec: Math.round((Math.min(Date.now(), s.end ?? Infinity) - s.start) / 1000) }, ...getState().history].slice(0, 100) });
  }
  setState({ session: { ...s, finished: Math.min(Date.now(), s.end ?? Infinity) } });
  checkAwards();
}
