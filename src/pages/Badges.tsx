import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { CERTS, type Cert, type Exam } from "../catalog.ts";
import { Badge, FeatBadge, PremiumBadge, ThemeBadge } from "../components/Badge.tsx";
import { Icon } from "../components/Icon.tsx";
import { NextBadge, useStartTheme } from "../components/NextBadge.tsx";
import { Stage } from "../components/Stage.tsx";
import { useTitle } from "../components/ui.tsx";
import { FEATS, PREMIUM_DAYS, PREMIUM_SCORE, awardById, pathOf, premiumId, premiumName, themeId, themeOf } from "../lib/awards.ts";
import { useStore, useT } from "../lib/store.ts";

const EXAMS = CERTS.flatMap((cert) => cert.exams.map((exam) => ({ cert, exam })));
type Open = (id: string) => void;

export function Badges() {
  const t = useT();
  const s = useStore();
  const [shown, setShown] = useState<string | null>(null);
  useTitle(t("Mes badges", "My badges"));
  const all = Object.keys(s.awards);
  const themes = all.filter((id) => id.includes("/")).length;
  const premiums = all.filter((id) => id.includes(":") && !id.startsWith("feat:")).length;
  // La certification la plus récente en premier
  const rank = (c: Cert) => (s.targets.indexOf(c.id) + 1) || 99;
  const open = CERTS.filter((c) => s.targets.includes(c.id) || Object.keys(s.last[c.id] ?? {}).length).sort((a, b) => rank(a) - rank(b));
  const rest = EXAMS.filter(({ cert }) => !open.includes(cert));
  return (
    <main className="page badges">
      <h1>{t("Mes badges", "My badges")}</h1>
      <Stage pose={premiums ? "grad" : themes ? "cheer" : "wave"} as="div">
        <h2>{all.length ? t(`${all.length} badge${all.length > 1 ? "s" : ""} dans la collection`, `${all.length} badge${all.length > 1 ? "s" : ""} in your collection`) : t("Votre collection commence ici", "Your collection starts here")}</h2>
        <ul className="tally">
          <li><b>{themes}</b> {t(`thème${themes > 1 ? "s" : ""}`, `theme${themes === 1 ? "" : "s"}`)}</li>
          <li><b>{premiums}</b> premium</li>
          <li><b>{all.length - themes - premiums}</b> {t("succès", "achievements")}</li>
        </ul>
      </Stage>

      {open[0]
        ? <NextBadge cert={open[0]} />
        : <Link className="btn primary big" to="/certifications">{t("Choisir une certification", "Choose a certification")}</Link>}

      {open.length > 0 && <section>
        <h2>{t("Mes collections", "My collections")}</h2>
        <p className="muted">{t("Touchez un badge pour le voir en grand.", "Tap a badge to see it up close.")}</p>
        {open.map((cert, i) => <Collection key={cert.id} cert={cert} first={i === 0} onOpen={setShown} />)}
      </section>}

      <section>
        <h2>{t("Succès", "Achievements")}</h2>
        <ul className="cards">
          {FEATS.map((f) => {
            const ok = f.id in s.awards;
            return <li key={f.id}><button className={`card feat${ok ? " won" : ""}`} onClick={() => setShown(f.id)}><FeatBadge feat={f} /><b>{t(f.name)}</b>
              <span className="card-foot">{ok ? t("Obtenu", "Earned") : `${Math.min(f.goal, f.value(s))} / ${f.goal}`}</span></button></li>;
          })}
        </ul>
      </section>

      {rest.length > 0 && <section>
        <h2>{t("Badges premium à découvrir", "Premium badges to discover")}</h2>
        <ul className="cards">
          {rest.map(({ cert, exam }) => <li key={cert.id + exam.id}><button className={`card track-${cert.track}`} onClick={() => setShown(premiumId(cert.id, exam.id))}><PremiumBadge cert={cert} earned={false} /><b>{premiumName(cert, exam).replace(/ \(.*/, "")}</b></button></li>)}
        </ul>
      </section>}
      <p className="muted">{t("Les étoiles d'un badge premium indiquent la difficulté de la certification. Un badge TrainUp mesure votre entraînement : ce n'est pas un diplôme et il ne garantit pas la réussite à l'examen officiel.", "The stars on a premium badge show how hard the certification is. A TrainUp badge measures your practice: it is not a diploma and does not guarantee success in the official exam.")}</p>
      {shown && <Closeup key={shown} id={shown} onClose={() => setShown(null)} />}
    </main>
  );
}

/** Une certification : ses badges premium en vitrine, puis une carte par thème */
function Collection({ cert, first, onOpen }: { cert: Cert; first: boolean; onOpen: Open }) {
  const t = useT();
  const s = useStore();
  const won = cert.domains.filter((_, d) => themeId(cert.id, d) in s.awards).length;
  return (
    <details className={`panel collection track-${cert.track}`} open={first}>
      <summary>
        <Badge cert={cert} />
        <span><b>{cert.name}</b><span className="muted">{t(`${won} badge${won > 1 ? "s" : ""} de thème sur ${cert.domains.length}`, `${won} of ${cert.domains.length} theme badges`)}</span></span>
      </summary>
      {cert.exams.map((exam) => <Showcase key={exam.id} cert={cert} exam={exam} onOpen={onOpen} />)}
      <ul className="cards">
        {cert.domains.map((domain, d) => {
          const x = themeOf(s, cert, d);
          return <li key={d}><button className={`card${x.earned ? " won" : ""}`} onClick={() => onOpen(themeId(cert.id, d))}><ThemeBadge cert={cert} d={d} /><b>{t(domain.name)}</b>
            <span className="card-foot">{x.earned ? t("Obtenu", "Earned") : `${x.done} / ${x.need}`}</span></button></li>;
        })}
      </ul>
      <Link className="more" to={`/c/${cert.id}`}>{t("Ouvrir le parcours", "Open the path")}<Icon name="next" /></Link>
    </details>
  );
}

function Showcase({ cert, exam, onOpen }: { cert: Cert; exam: Exam; onOpen: Open }) {
  const t = useT();
  const p = pathOf(useStore(), cert, exam);
  return (
    <button className="showcase" onClick={() => onOpen(premiumId(cert.id, exam.id))}>
      <PremiumBadge cert={cert} earned={p.premium} />
      <span>
        <small>{t("Badge premium", "Premium badge")}</small>
        <b>{exam.name || cert.name.replace(/ \(.*/, "")}</b>
        <span className="meter" aria-hidden="true"><span style={{ width: `${p.progress}%` }} /></span>
        <span>{p.premium ? t("Obtenu, vous êtes prêt", "Earned, you are ready") : t(`${p.progress} % du parcours`, `${p.progress}% of the way`)}</span>
      </span>
    </button>
  );
}

/** Un badge en grand : ce qu'il récompense, quand il a été gagné, ou ce qu'il reste à faire */
function Closeup({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const start = useStartTheme();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const a = awardById(id);
  if (!a) return null;
  const date = s.awards[id] && new Intl.DateTimeFormat(s.lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${s.awards[id]}T12:00`));
  let art, name: string, sub: string, rule: string, action;
  if (a.kind === "theme") {
    const x = themeOf(s, a.cert, a.d);
    art = <ThemeBadge cert={a.cert} d={a.d} />; name = t(a.cert.domains[a.d].name); sub = a.cert.name;
    rule = date ? t(`${x.done} questions maîtrisées sur ${x.total}.`, `${x.done} of ${x.total} questions mastered.`) : t(`${x.done} questions maîtrisées, il en faut ${x.need}.`, `${x.done} questions mastered, you need ${x.need}.`);
    action = <button className="btn primary" onClick={() => start(a.cert, a.d)}>{date ? t("Réviser ce thème", "Review this theme") : t("Gagner ce badge", "Earn this badge")}</button>;
  } else if (a.kind === "premium") {
    const p = pathOf(s, a.cert, a.exam);
    art = <PremiumBadge cert={a.cert} earned={p.premium} label />; name = premiumName(a.cert, a.exam); sub = t("Badge premium", "Premium badge");
    rule = date ? t("Tous les thèmes maîtrisés et les examens blancs réussis : vous êtes prêt.", "Every theme mastered and the mock exams passed: you are ready.")
      : t(`Thèmes : ${p.earned} sur ${p.themes.length}. Examens blancs à ${PREMIUM_SCORE} % : ${p.days} sur ${PREMIUM_DAYS}, deux jours différents.`, `Themes: ${p.earned} of ${p.themes.length}. Mock exams at ${PREMIUM_SCORE}%: ${p.days} of ${PREMIUM_DAYS}, on two different days.`);
    action = <Link className="btn primary" to={`/c/${a.cert.id}`}>{t("Ouvrir le parcours", "Open the path")}</Link>;
  } else {
    art = <FeatBadge feat={a.feat} />; name = t(a.feat.name); sub = t("Succès", "Achievement");
    rule = `${t(a.feat.how)}.${date ? "" : ` ${Math.min(a.feat.goal, a.feat.value(s))} / ${a.feat.goal}`}`;
  }
  return (
    <dialog ref={ref} className="closeup" onClose={onClose} aria-labelledby="closeup-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className={`closeup-art${date ? " won" : ""}${a.kind === "feat" ? " feat" : ` track-${a.cert.track}`}`}>{art}</div>
      <div className="closeup-text">
        <p className="muted">{sub}</p>
        <h2 id="closeup-title">{name}</h2>
        <p>{rule}</p>
        {date && <p className="earned-text">{t(`Gagné le ${date}`, `Earned on ${date}`)}</p>}
        <div className="row">{action}<button className="btn" onClick={() => ref.current?.close()}>{t("Fermer", "Close")}</button></div>
      </div>
    </dialog>
  );
}
