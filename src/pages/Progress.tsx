import { Link } from "react-router";
import { CERTS, certById } from "../catalog.ts";
import { Blueprint, pct, useTitle } from "../components/ui.tsx";
import { countFor, masteredCount, masteryOf, setState, useStore, useT } from "../lib/store.ts";
import { allWeights } from "./Home.tsx";

export function Progress() {
  const t = useT();
  const s = useStore();
  useTitle(t("Mes progrès", "My progress"));
  const started = CERTS.filter((c) => Object.keys(s.last[c.id] ?? {}).length);
  const date = new Intl.DateTimeFormat(s.lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });

  if (!started.length && !s.history.length) return (
    <main className="wrap narrow">
      <h1>{t("Mes progrès", "My progress")}</h1>
      <p>{t("Répondez à vos premières questions pour suivre ici votre maîtrise de chaque domaine et vos scores.", "Answer your first questions to track your mastery of each domain and your scores here.")}</p>
      <Link className="btn primary" to="/">{t("Choisir une certification", "Choose a certification")}</Link>
    </main>
  );
  return (
    <main className="wrap narrow stack">
      <h1>{t("Mes progrès", "My progress")}</h1>
      <section>
        <h2>{t("Certifications commencées", "Certifications started")}</h2>
        <ul className="started">
          {started.map((c) => {
            const n = countFor(c), done = masteredCount(s, c);
            const label = t(`${done} questions maîtrisées sur ${n}`, `${done} of ${n} questions mastered`);
            return <li key={c.id}><Link to={`/c/${c.id}`}>{c.name}</Link><span className="muted">{label}</span>
              <Blueprint tall cert={c} weights={allWeights(c)} fill={masteryOf(s, c)} label={label} /></li>;
          })}
        </ul>
        <p className="muted">{t("Une question est maîtrisée quand votre dernière réponse est juste.", "A question is mastered when your last answer was correct.")}</p>
      </section>
      <section>
        <h2>{t("Examens blancs passés", "Mock exams taken")}</h2>
        {s.history.length ? (
          <div className="scroll"><table>
            <thead><tr><th>{t("Date", "Date")}</th><th>{t("Certification", "Certification")}</th><th className="num">{t("Réponses", "Answers")}</th><th className="num">{t("Score", "Score")}</th></tr></thead>
            <tbody>{s.history.map((h, i) => {
              const c = certById(h.cert);
              const p = pct(h.ok, h.n);
              return <tr key={i}><td>{date.format(new Date(h.date))}</td><td>{c?.name} {c?.exams.find((e) => e.id === h.exam)?.name}</td>
                <td className="num">{h.ok} / {h.n}</td><td className={p >= 70 ? "num ok" : "num ko"}>{p} %</td></tr>;
            })}</tbody>
          </table></div>
        ) : <p>{t("Aucun examen blanc terminé pour l'instant.", "No mock exam completed yet.")}</p>}
      </section>
      <section>
        <p className="muted">{t("Vos progrès sont enregistrés uniquement dans ce navigateur.", "Your progress is stored only in this browser.")}</p>
        <button className="btn" onClick={() => {
          if (confirm(t("Effacer tous vos progrès et vos scores ? Cette action est définitive.", "Erase all your progress and scores? This cannot be undone."))) setState({ last: {}, history: [], session: null });
        }}>{t("Effacer mes progrès", "Erase my progress")}</button>
      </section>
    </main>
  );
}
