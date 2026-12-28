import { Link } from "react-router";
import { CERTS, type Cert, type Exam } from "../catalog.ts";
import { FeatBadge, PremiumBadge, ThemeBadge } from "../components/Badge.tsx";
import { Icon } from "../components/Icon.tsx";
import { Stage } from "../components/Stage.tsx";
import { useTitle } from "../components/ui.tsx";
import { FEATS, PREMIUM_SCORE, THEME_RATE, pathOf, premiumName } from "../lib/awards.ts";
import { useStore, useT } from "../lib/store.ts";

const EXAMS = CERTS.flatMap((cert) => cert.exams.map((exam) => ({ cert, exam })));

export function Badges() {
  const t = useT();
  const s = useStore();
  useTitle(t("Mes badges", "My badges"));
  const all = Object.keys(s.awards);
  const themes = all.filter((id) => id.includes("/")).length;
  const premiums = all.filter((id) => id.includes(":") && !id.startsWith("feat:")).length;
  const open = CERTS.filter((c) => s.targets.includes(c.id) || Object.keys(s.last[c.id] ?? {}).length);
  const rest = EXAMS.filter(({ cert }) => !open.includes(cert));
  return (
    <main className="page badges">
      <h1>{t("Mes badges", "My badges")}</h1>
      <Stage pose={premiums ? "grad" : themes ? "cheer" : "wave"} as="div">
        <h2>{all.length ? t(`${themes} badge${themes > 1 ? "s" : ""} de thème, ${premiums} premium`, `${themes} theme badge${themes === 1 ? "" : "s"}, ${premiums} premium`) : t("Votre collection commence ici", "Your collection starts here")}</h2>
        <p>{t(`Maîtrisez ${THEME_RATE * 100} % des questions d'un thème pour gagner son badge. Avec tous les thèmes et deux examens blancs à ${PREMIUM_SCORE} %, deux jours différents, le badge premium est à vous.`,
          `Master ${THEME_RATE * 100}% of a theme's questions to earn its badge. With every theme and two mock exams at ${PREMIUM_SCORE}%, on two different days, the premium badge is yours.`)}</p>
      </Stage>

      {open.flatMap((cert) => cert.exams.map((exam) => <Collection key={cert.id + exam.id} cert={cert} exam={exam} />))}

      <section>
        <h2>{t("Succès", "Achievements")}</h2>
        <ul className="medal-wall">
          {FEATS.map((f) => {
            const v = Math.min(f.goal, f.value(s)), ok = f.id in s.awards;
            return <li key={f.id}><FeatBadge feat={f} /><b>{t(f.name)}</b><span className="muted">{ok || f.goal === 1 ? t(f.how) : `${t(f.how)}, ${v} / ${f.goal}`}</span></li>;
          })}
        </ul>
      </section>

      {rest.length > 0 && <section>
        <h2>{t("Badges premium à découvrir", "Premium badges to discover")}</h2>
        <ul className="premium-wall">
          {rest.map(({ cert, exam }) => <li key={cert.id + exam.id}><Link to={`/c/${cert.id}`}><PremiumBadge cert={cert} exam={exam} earned={false} /><span>{premiumName(cert, exam).replace(/ \(.*/, "")}</span></Link></li>)}
        </ul>
      </section>}
      <p className="muted">{t("Un badge TrainUp mesure votre entraînement. Ce n'est pas un diplôme et il ne garantit pas la réussite à l'examen officiel.", "A TrainUp badge measures your practice. It is not a diploma and does not guarantee success in the official exam.")}</p>
    </main>
  );
}

function Collection({ cert, exam }: { cert: Cert; exam: Exam }) {
  const t = useT();
  const s = useStore();
  const p = pathOf(s, cert, exam);
  return (
    <section className="panel collection">
      <Link to={`/c/${cert.id}/progress`} className="collection-head">
        <PremiumBadge cert={cert} exam={exam} earned={p.premium} />
        <span><b>{premiumName(cert, exam)}</b>
          <span className="muted">{p.premium ? t("Badge premium obtenu", "Premium badge earned") : t(`${p.earned} thème${p.earned > 1 ? "s" : ""} sur ${p.themes.length}, ${p.progress} % du parcours`, `${p.earned} of ${p.themes.length} themes, ${p.progress}% of the way`)}</span></span>
        <Icon name="next" />
      </Link>
      <ul className="medal-wall">
        {p.themes.map((x) => <li key={x.d}><ThemeBadge cert={cert} d={x.d} /><b>{t(cert.domains[x.d].name)}</b>
          <span className="muted">{x.earned ? t("Obtenu", "Earned") : `${x.done} / ${x.need}`}</span></li>)}
      </ul>
    </section>
  );
}
