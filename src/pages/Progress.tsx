import { Link } from "react-router";
import { CERTS, certById } from "../catalog.ts";
import { Badge } from "../components/Badge.tsx";
import { Icon } from "../components/Icon.tsx";
import { Stage } from "../components/Stage.tsx";
import { Blueprint, allWeights, pct, useTitle } from "../components/ui.tsx";
import { PASS, bestScore, countFor, dayKey, lastDays, masteredCount, masteryOf, started, streak, useStore, useT } from "../lib/store.ts";

export function Progress() {
  const t = useT();
  const s = useStore();
  useTitle(t("Mes progrès", "My progress"));
  const locale = s.lang === "fr" ? "fr-FR" : "en-GB";
  const long = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });

  if (!started(s)) return (
    <main className="page">
      <h1>{t("Mes progrès", "My progress")}</h1>
      <Stage pose="read" as="div">
        <h2>{t("Rien à montrer pour l'instant", "Nothing to show yet")}</h2>
        <p>{t("Répondez à vos premières questions : votre série, vos badges et vos scores s'afficheront ici.", "Answer your first questions: your streak, badges and scores will appear here.")}</p>
        <Link className="btn sun-btn" to="/certifications">{t("Choisir une certification", "Choose a certification")}</Link>
      </Stage>
    </main>
  );

  const begun = CERTS.filter((c) => Object.keys(s.last[c.id] ?? {}).length);
  const total = Object.values(s.days).reduce((a, [n, ok]) => [a[0] + n, a[1] + ok], [0, 0]);
  const n = streak(s);
  const earned = CERTS.filter((c) => bestScore(s, c.id) >= PASS).length;

  // Cinq semaines complètes, du lundi au dimanche, la dernière contenant aujourd'hui
  const today = lastDays(1)[0];
  const weekday = (today.getDay() + 6) % 7;
  const cells = Array.from({ length: 35 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekday - 28 + i, 12));

  return (
    <main className="page">
      <h1>{t("Mes progrès", "My progress")}</h1>
      <div className="columns">
        <section className="panel">
          <h2>{t("Régularité", "Consistency")}</h2>
          <p className={n ? "streak on" : "streak"}><Icon name="flame" fill={n > 0} />{n ? t(`${n} jour${n > 1 ? "s" : ""} de suite`, `${n} day${n > 1 ? "s" : ""} in a row`) : t("Aucune série en cours", "No streak right now")}</p>
          <ol className="calendar">
            {cells.map((d) => {
              const c = s.days[dayKey(d)]?.[0] ?? 0;
              const future = d > today;
              return <li key={+d}><span className={`day ${future ? "future" : c >= s.goal ? "full" : c ? "some" : ""}${+d === +today ? " today" : ""}`} role="img" title={t(`${c} questions`, `${c} questions`)}
                aria-label={`${long.format(d)}${future ? "" : ` : ${t(`${c} questions`, `${c} questions`)}`}`}>{d.getDate()}</span></li>;
            })}
          </ol>
          <p className="muted">{t("Une bulle pleine : objectif du jour atteint.", "A filled bubble: daily goal reached.")}</p>
        </section>
        <section className="panel">
          <h2>{t("En chiffres", "In numbers")}</h2>
          <dl className="numbers">
            <div><dt>{t("Questions répondues", "Questions answered")}</dt><dd>{total[0]}</dd></div>
            <div><dt>{t("Réponses justes", "Correct answers")}</dt><dd>{total[0] ? `${pct(total[1], total[0])} %` : "0 %"}</dd></div>
            <div><dt>{t("Examens blancs passés", "Mock exams taken")}</dt><dd>{s.history.length}</dd></div>
            <div><dt>{t("Badges obtenus", "Badges earned")}</dt><dd>{t(`${earned} sur ${CERTS.length}`, `${earned} of ${CERTS.length}`)}</dd></div>
          </dl>
        </section>
      </div>

      <section>
        <h2>{t("Badges", "Badges")}</h2>
        <p className="muted">{t(`Réussissez un examen blanc à ${PASS} % pour allumer un badge.`, `Score ${PASS}% in a mock exam to light up a badge.`)}</p>
        <ul className="badge-wall small">
          {CERTS.map((c) => {
            const best = bestScore(s, c.id);
            return <li key={c.id}><Link to={`/c/${c.id}`} aria-label={`${c.name}, ${best >= PASS ? t("badge obtenu", "badge earned") : t("badge à obtenir", "badge not earned yet")}`}>
              <Badge cert={c} /><span>{best >= 0 ? `${best} %` : t("À passer", "To take")}</span></Link></li>;
          })}
        </ul>
      </section>

      {begun.length > 0 && <section>
        <h2>{t("Maîtrise par certification", "Mastery by certification")}</h2>
        <ul className="started">
          {begun.map((c) => {
            const all = countFor(c), done = masteredCount(s, c);
            const label = t(`${done} questions maîtrisées sur ${all}`, `${done} of ${all} questions mastered`);
            return <li key={c.id}><Link to={`/c/${c.id}`}>{c.name}</Link><span className="muted">{label}</span>
              <Blueprint cert={c} fill={masteryOf(s, c)} weights={allWeights(c)} label={label} /></li>;
          })}
        </ul>
      </section>}

      <section>
        <h2>{t("Examens blancs passés", "Mock exams taken")}</h2>
        {s.history.length ? (
          <div className="scroll"><table>
            <thead><tr><th>{t("Certification", "Certification")}</th><th>{t("Date", "Date")}</th><th className="num">{t("Réponses", "Answers")}</th><th className="num">{t("Score", "Score")}</th></tr></thead>
            <tbody>{s.history.map((h, i) => {
              const c = certById(h.cert);
              const p = pct(h.ok, h.n);
              return <tr key={i}><td>{c?.name} {c?.exams.find((e) => e.id === h.exam)?.name}</td><td>{long.format(new Date(h.date))}</td>
                <td className="num">{h.ok} / {h.n}</td><td className={p >= PASS ? "num ok" : "num ko"}>{p} %</td></tr>;
            })}</tbody>
          </table></div>
        ) : <p>{t("Aucun examen blanc terminé pour l'instant.", "No mock exam completed yet.")}</p>}
      </section>
      <p className="muted">{t("Vos progrès sont enregistrés uniquement dans ce navigateur. ", "Your progress is stored only in this browser. ")}<Link to="/settings">{t("Sauvegarder ou effacer", "Back up or erase")}</Link></p>
    </main>
  );
}
