import { useNavigate } from "react-router";
import { examDomains, pathOf, themeOf, type Path, type Theme } from "../lib/awards.ts";
import { loadBank } from "../lib/bank.ts";
import { shuffle, startSession } from "../lib/session.ts";
import { getState, useStore, useT } from "../lib/store.ts";
import type { Cert, Exam } from "../catalog.ts";
import { ThemeBadge } from "./Badge.tsx";
import { Icon } from "./Icon.tsx";

/** Le thème non obtenu le plus proche de son badge */
export const nextTheme = (p: Path) => p.themes.filter((x) => !x.earned).sort((a, b) => (a.need - a.done) - (b.need - b.done) || a.d - b.d)[0];

/** Lance un entraînement sur un thème : d'abord les questions pas encore maîtrisées, toutes s'il n'en reste pas */
export function useStartTheme() {
  const t = useT();
  const go = useNavigate();
  return async (cert: Cert, d: number) => {
    const s = getState();
    if (s.session && !s.session.finished && !confirm(t("Un test est déjà en cours. Le remplacer par celui-ci ?", "A test is already in progress. Replace it with this one?"))) return;
    const bank = await loadBank(cert.id, s.contentLang).catch(() => null);
    // La page de la certification explique l'erreur de chargement
    if (!bank) return go(`/c/${cert.id}`);
    const all = bank.questions.filter((q) => q.d === d);
    const todo = all.filter((q) => s.last[cert.id]?.[q.id]?.[0] !== 1);
    startSession(cert, cert.exams.find((e) => examDomains(e).includes(d))!, bank, "practice", shuffle(todo.length ? todo : all));
    go("/test");
  };
}

/** Liste de thèmes : une ligne par badge, qui lance l'entraînement */
export function ThemeList({ cert, domains, weight }: { cert: Cert; domains: number[]; weight?: (d: number) => number }) {
  const t = useT();
  const s = useStore();
  const start = useStartTheme();
  const status = (x: Theme) => x.earned ? t("Badge obtenu", "Badge earned")
    : t(`${x.done} sur ${x.need} pour le badge`, `${x.done} of ${x.need} for the badge`);
  return (
    <ul className="themes">
      {domains.map((d) => {
        const x = themeOf(s, cert, d);
        return (
          <li key={d}>
            <button onClick={() => start(cert, d)}
              aria-label={t(`S'entraîner : ${cert.domains[d].name.fr}. ${status(x)}`, `Practise: ${cert.domains[d].name.en}. ${status(x)}`)}>
              <ThemeBadge cert={cert} d={d} />
              <span className="theme-text">
                <b>{t(cert.domains[d].name)}</b>
                <span className={x.earned ? "earned-text" : "muted"}>{status(x)}</span>
                {weight && <span className="muted">{t(`${weight(d)} % de l'examen`, `${weight(d)}% of the exam`)}</span>}
              </span>
              <Icon name="next" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Raccourci vers le prochain badge */
export function NextBadge({ cert, exam = cert.exams[0] }: { cert: Cert; exam?: Exam }) {
  const t = useT();
  const s = useStore();
  const start = useStartTheme();
  const x = nextTheme(pathOf(s, cert, exam));
  if (!x) return null;
  const left = Math.max(1, x.need - x.done);
  return (
    <section className="panel next-badge">
      <ThemeBadge cert={cert} d={x.d} />
      <div>
        <p className="muted">{t(`Prochain badge, ${cert.short}`, `Next badge, ${cert.short}`)}</p>
        <h2>{t(cert.domains[x.d].name)}</h2>
        <p>{t(`Encore ${left} question${left > 1 ? "s" : ""} à maîtriser`, `${left} more question${left > 1 ? "s" : ""} to master`)}</p>
      </div>
      <button className="btn" onClick={() => start(cert, x.d)}>{t("Gagner ce badge", "Earn this badge")}</button>
    </section>
  );
}
