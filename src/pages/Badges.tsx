import { Link } from "react-router";
import { CERTS, type Cert } from "../catalog.ts";
import { Badge, FeatBadge, PremiumBadge } from "../components/Badge.tsx";
import { Icon } from "../components/Icon.tsx";
import { NextBadge, ThemeList } from "../components/NextBadge.tsx";
import { Stage } from "../components/Stage.tsx";
import { useTitle } from "../components/ui.tsx";
import { FEATS, PREMIUM_SCORE, THEME_RATE, pathOf, premiumName, themeId } from "../lib/awards.ts";
import { useStore, useT } from "../lib/store.ts";

const EXAMS = CERTS.flatMap((cert) => cert.exams.map((exam) => ({ cert, exam })));

export function Badges() {
  const t = useT();
  const s = useStore();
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
        <h2>{all.length ? t(`${themes} badge${themes > 1 ? "s" : ""} de thème, ${premiums} premium`, `${themes} theme badge${themes === 1 ? "" : "s"}, ${premiums} premium`) : t("Votre collection commence ici", "Your collection starts here")}</h2>
        <p>{t(`Maîtrisez ${THEME_RATE * 100} % des questions d'un thème pour gagner son badge. Avec tous les thèmes et deux examens blancs à ${PREMIUM_SCORE} %, deux jours différents, le badge premium est à vous.`,
          `Master ${THEME_RATE * 100}% of a theme's questions to earn its badge. With every theme and two mock exams at ${PREMIUM_SCORE}%, on two different days, the premium badge is yours.`)}</p>
      </Stage>

      {open[0]
        ? <NextBadge cert={open[0]} />
        : <Link className="btn primary big" to="/certifications">{t("Choisir une certification", "Choose a certification")}</Link>}

      {open.length > 0 && <section>
        <h2>{t("Mes certifications", "My certifications")}</h2>
        {open.map((cert, i) => <Collection key={cert.id} cert={cert} first={i === 0} />)}
      </section>}

      <section>
        <h2>{t("Succès", "Achievements")}</h2>
        <ul className="feats">
          {FEATS.map((f) => {
            const v = Math.min(f.goal, f.value(s)), ok = f.id in s.awards;
            return <li key={f.id}><FeatBadge feat={f} /><div><b>{t(f.name)}</b><span className="muted">{t(f.how)}</span></div><span className={ok ? "earned-text" : "muted"}>{ok ? t("Obtenu", "Earned") : `${v} / ${f.goal}`}</span></li>;
          })}
        </ul>
      </section>

      {rest.length > 0 && <section>
        <h2>{t("Badges premium à découvrir", "Premium badges to discover")}</h2>
        <ul className="premium-wall">
          {rest.map(({ cert, exam }) => <li key={cert.id + exam.id}><Link to={`/c/${cert.id}`}><PremiumBadge cert={cert} earned={false} /><span>{premiumName(cert, exam).replace(/ \(.*/, "")}</span></Link></li>)}
        </ul>
      </section>}
      <p className="muted">{t("Un badge TrainUp mesure votre entraînement. Ce n'est pas un diplôme et il ne garantit pas la réussite à l'examen officiel.", "A TrainUp badge measures your practice. It is not a diploma and does not guarantee success in the official exam.")}</p>
    </main>
  );
}

/** Une certification : ses badges premium en tête, puis un badge par thème */
function Collection({ cert, first }: { cert: Cert; first: boolean }) {
  const t = useT();
  const s = useStore();
  const won = cert.domains.filter((_, d) => themeId(cert.id, d) in s.awards).length;
  return (
    <details className="panel collection" open={first}>
      <summary>
        <Badge cert={cert} />
        <span><b>{cert.name}</b><span className="muted">{t(`${won} badge${won > 1 ? "s" : ""} de thème sur ${cert.domains.length}`, `${won} of ${cert.domains.length} theme badges`)}</span></span>
      </summary>
      <ul className="premium-rows">
        {cert.exams.map((exam) => {
          const p = pathOf(s, cert, exam);
          return <li key={exam.id}><PremiumBadge cert={cert} earned={p.premium} />
            <div><b>{t("Premium", "Premium")} {exam.name || cert.short}</b>
              <div className="meter" aria-hidden="true"><span style={{ width: `${p.progress}%` }} /></div>
              <span className="muted">{p.premium ? t("Obtenu, vous êtes prêt", "Earned, you are ready") : t(`${p.progress} % du parcours`, `${p.progress}% of the way`)}</span></div></li>;
        })}
      </ul>
      <h3>{t("Touchez un thème pour vous entraîner", "Tap a theme to practise it")}</h3>
      <ThemeList cert={cert} domains={cert.domains.map((_, d) => d)} />
      <Link className="more" to={`/c/${cert.id}`}>{t("Ouvrir le parcours", "Open the path")}<Icon name="next" /></Link>
    </details>
  );
}
