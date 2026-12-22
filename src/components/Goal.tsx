import { GOALS, dayKey, doneToday, lastDays, setState, streak, useStore, useT } from "../lib/store.ts";
import { Icon } from "./Icon.tsx";

/** Objectif du jour : une bulle à noircir par question, comme sur une feuille de réponses */
export function GoalSheet() {
  const t = useT();
  const s = useStore();
  const done = doneToday(s);
  const left = Math.max(0, s.goal - done);
  return (
    <section className="goal">
      <h2>{t("Objectif du jour", "Today's goal")}</h2>
      <p className="muted">{left ? t(`${Math.min(done, s.goal)} question${done > 1 ? "s" : ""} sur ${s.goal}`, `${Math.min(done, s.goal)} of ${s.goal} questions`)
        : t(`Atteint, avec ${done} questions`, `Reached, with ${done} questions`)}</p>
      <div className="goal-dots" data-goal={s.goal} aria-hidden="true">
        {Array.from({ length: s.goal }, (_, i) => <span key={i} className={i < done ? "on" : undefined}>{i + 1}</span>)}
      </div>
      <Week />
    </section>
  );
}

function Week() {
  const t = useT();
  const s = useStore();
  const n = streak(s);
  const locale = s.lang === "fr" ? "fr-FR" : "en-GB";
  const letter = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
  const full = new Intl.DateTimeFormat(locale, { weekday: "long" });
  return (
    <div className="week">
      <p className={n ? "streak on" : "streak"}><Icon name="flame" fill={n > 0} />
        {n > 1 ? t(`${n} jours de suite`, `${n} days in a row`) : n ? t("Premier jour de votre série", "First day of your streak") : t("Répondez à une question pour lancer une série", "Answer one question to start a streak")}</p>
      <ol>
        {lastDays(7).map((d) => {
          const c = s.days[dayKey(d)]?.[0] ?? 0;
          return <li key={+d}><span className={`day ${c >= s.goal ? "full" : c ? "some" : ""}`} role="img"
            aria-label={`${full.format(d)} : ${t(`${c} questions`, `${c} questions`)}`}>{letter.format(d)}</span></li>;
        })}
      </ol>
    </div>
  );
}

export function GoalPicker() {
  const t = useT();
  const { goal } = useStore();
  return (
    <div className="segmented" role="group" aria-label={t("Questions par jour", "Questions per day")}>
      {GOALS.map((g) => <button key={g} aria-pressed={g === goal} onClick={() => setState({ goal: g })}>{g}</button>)}
    </div>
  );
}
