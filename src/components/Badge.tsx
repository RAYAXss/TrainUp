import { THEME_ICONS, type Cert, type Exam, type Txt } from "../catalog.ts";
import { awardById, premiumId, themeOf, type Feat } from "../lib/awards.ts";
import { PASS, bestScore, useStore, useT } from "../lib/store.ts";
import { Head } from "./Cat.tsx";
import { PATHS, type IconName } from "./icons.ts";

/** Contour dentelé, comme un sceau de diplôme */
const SEAL = (() => {
  const n = 14, pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const p = (k: number, r: number) => `${(50 + r * Math.sin((k * Math.PI) / n)).toFixed(1)} ${(50 - r * Math.cos((k * Math.PI) / n)).toFixed(1)}`;
    pts.push(`${i ? "Q" : `M${p(-1, 41)}Q`}${p(i * 2, 53)} ${p(i * 2 + 1, 41)}`);
  }
  return `${pts.join("")}Z`;
})();

/** Sceau d'une certification : clair, plein après un examen blanc réussi, doré avec le badge premium. */
export function Badge({ cert }: { cert: Cert }) {
  const s = useStore();
  const gold = cert.exams.some((e) => premiumId(cert.id, e.id) in s.awards);
  const earned = gold || bestScore(s, cert.id) >= PASS;
  return (
    <svg className={`badge track-${cert.track}${earned ? " earned" : ""}${gold ? " gold" : ""}`} viewBox="0 0 100 100" aria-hidden="true">
      <path d={SEAL} className="seal" />
      <circle cx="50" cy="50" r="34" className="ring" />
      <text x="50" y="50" dy=".35em" textAnchor="middle" fontSize={[0, 0, 24, 23, 20, 17, 15.5][cert.short.length]}>{cert.short}</text>
    </svg>
  );
}

const HEX = "M50 7 88 29v44L50 95 12 73V29Z";
/** Médaillon hexagonal. Le contour se remplit avec l'avancement. */
export function Medal({ icon, rate, earned, className = "" }: { icon: IconName; rate: number; earned: boolean; className?: string }) {
  return (
    <svg className={`medal ${className}${earned ? " earned" : ""}`} viewBox="0 0 100 102" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <path d={HEX} className="medal-body" />
      {!earned && rate > 0 && <path d={HEX} className="medal-progress" pathLength={100} strokeDasharray={`${Math.min(1, rate) * 100} 200`} />}
      {earned && <path d="M50 14 82 32.5v37L18 32.5Z" className="medal-shine" />}
      <path d={PATHS[icon]} className="medal-icon" transform="translate(27 28) scale(1.92)" fillRule="evenodd" />
    </svg>
  );
}
export function ThemeBadge({ cert, d }: { cert: Cert; d: number }) {
  const x = themeOf(useStore(), cert, d);
  return <Medal icon={THEME_ICONS[cert.id][d]} rate={x.done / x.need} earned={x.earned} className={`track-${cert.track}`} />;
}
export function FeatBadge({ feat }: { feat: Feat }) {
  const s = useStore();
  return <Medal icon={feat.icon} rate={feat.value(s) / feat.goal} earned={feat.id in s.awards} className="feat" />;
}

/** Le grand badge d'un examen, avec Ginger au centre */
export function PremiumBadge({ cert, exam, earned }: { cert: Cert; exam: Exam; earned: boolean }) {
  const label = exam.name || cert.short;
  const size = Math.min(27, 225 / label.length);
  return (
    <svg className={`premium track-${cert.track}${earned ? " earned" : ""}`} viewBox="0 0 200 226" aria-hidden="true" strokeLinejoin="round">
      <path d="M58 150 36 214l24-7 15 17 20-60ZM142 150l22 64-24-7-15 17-20-60Z" className="premium-tail" />
      <g transform="scale(2)"><path d={SEAL} className="premium-seal" /></g>
      <circle cx="100" cy="100" r="74" className="premium-rim" />
      <circle cx="100" cy="100" r="66" className="premium-face" />
      <path d="M100 34a66 66 0 0 1 60 39L62 154A66 66 0 0 1 100 34Z" className="premium-shine" />
      <g transform="translate(29 38) scale(.59)"><Head pose={earned ? "wave" : "cool"} /></g>
      <path d="M10 134 0 172l24-5ZM190 134l10 38-24-5Z" className="premium-fold" />
      <path d="M12 130q88 22 176 0l-7 38q-81 20-162 0Z" className="premium-banner" />
      <text x="100" y="164" textAnchor="middle" fontSize={size}>{label}</text>
      <path d="M100 176l3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.9-7-3.7-7 3.7 1.3-7.9-5.7-5.6 7.9-1.1ZM76 175l2.6 5.3 5.9.900-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9ZM124 175l2.6 5.3 5.9.900-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9Z" className="premium-stars" />
    </svg>
  );
}

/** N'importe quel badge gagné, d'après son identifiant, avec son nom */
export function useAward(id: string): { art: React.ReactNode; name: string; detail: string; premium: boolean } | null {
  const t = useT();
  const a = awardById(id);
  if (!a) return null;
  const tr = (x: Txt) => t(x);
  if (a.kind === "feat") return { art: <FeatBadge feat={a.feat} />, name: tr(a.feat.name), detail: tr(a.feat.how), premium: false };
  if (a.kind === "theme") return { art: <ThemeBadge cert={a.cert} d={a.d} />, name: tr(a.cert.domains[a.d].name), detail: a.cert.name, premium: false };
  return {
    art: <PremiumBadge cert={a.cert} exam={a.exam} earned />, premium: true, name: a.exam.name ? `${a.cert.name} ${a.exam.name}` : a.cert.name,
    detail: t("Tous les thèmes maîtrisés et deux examens blancs à 80 % : vous êtes prêt à passer l'examen.", "Every theme mastered and two mock exams at 80%: you are ready to sit the exam."),
  };
}
