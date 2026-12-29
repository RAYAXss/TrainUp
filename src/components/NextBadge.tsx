import { useNavigate } from "react-router";
import type { Cert, Exam } from "../catalog.ts";
import { loadBank } from "../lib/bank.ts";
import { pathOf, type Path } from "../lib/awards.ts";
import { shuffle, startSession } from "../lib/session.ts";
import { useStore, useT } from "../lib/store.ts";
import { ThemeBadge } from "./Badge.tsx";

/** Le thème non obtenu le plus proche de son badge */
export const nextTheme = (p: Path) => p.themes.filter((x) => !x.earned).sort((a, b) => (a.need - a.done) - (b.need - b.done) || a.d - b.d)[0];

/** Raccourci vers le prochain badge : lance les questions pas encore maîtrisées du thème */
export function NextBadge({ cert, exam = cert.exams[0] }: { cert: Cert; exam?: Exam }) {
  const t = useT();
  const s = useStore();
  const go = useNavigate();
  const x = nextTheme(pathOf(s, cert, exam));
  if (!x) return null;
  const left = Math.max(1, x.need - x.done);
  const start = async () => {
    if (s.session && !s.session.finished && !confirm(t("Un test est déjà en cours. Le remplacer par celui-ci ?", "A test is already in progress. Replace it with this one?"))) return;
    const bank = await loadBank(cert.id, s.contentLang).catch(() => null);
    if (!bank) return go(`/c/${cert.id}`);
    const last = s.last[cert.id] ?? {};
    startSession(cert, exam, bank, "practice", shuffle(bank.questions.filter((q) => q.d === x.d && last[q.id]?.[0] !== 1)));
    go("/test");
  };
  return (
    <section className="panel next-badge">
      <ThemeBadge cert={cert} d={x.d} />
      <div>
        <p className="muted">{t("Prochain badge", "Next badge")}</p>
        <h2>{t(cert.domains[x.d].name)}</h2>
        <p>{t(`Encore ${left} question${left > 1 ? "s" : ""} à maîtriser`, `${left} more question${left > 1 ? "s" : ""} to master`)}</p>
      </div>
      <button className="btn primary" onClick={start}>{t("Gagner ce badge", "Earn this badge")}</button>
    </section>
  );
}
