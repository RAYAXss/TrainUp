import { useId } from "react";
import { CERT_ICONS, THEME_ICONS, type Cert, type Txt } from "../catalog.ts";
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

/** Dégradés d'un badge. Chaque SVG a les siens : ceux d'un SVG masqué ne fonctionnent pas. */
function usePaint() {
  const id = useId().replace(/\W/g, "");
  return {
    metal: `url(#${id}m)`, enamel: `url(#${id}e)`,
    defs: <defs>
      <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" className="metal-1" /><stop offset=".35" className="metal-2" /><stop offset=".55" className="metal-1" /><stop offset="1" className="metal-3" />
      </linearGradient>
      <radialGradient id={`${id}e`} cx=".35" cy=".25" r=".95"><stop offset="0" className="enamel-1" /><stop offset=".55" className="enamel-2" /><stop offset="1" className="enamel-3" /></radialGradient>
    </defs>,
  };
}

/** Pictogramme en relief : ombre portée puis trait clair */
const Glyph = ({ icon, at, size }: { icon: IconName; at: number; size: number }) => (
  <g className="glyph" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[icon]} className="glyph-shadow" transform={`translate(${at + 1} ${at + 2}) scale(${size / 24})`} />
    <path d={PATHS[icon]} className="glyph-line" transform={`translate(${at} ${at}) scale(${size / 24})`} />
  </g>
);

/** Sceau d'une certification : coloré, cerclé d'or après un examen blanc réussi, tout en or avec le badge premium. */
export function Badge({ cert }: { cert: Cert }) {
  const s = useStore();
  const paint = usePaint();
  const gold = cert.exams.some((e) => premiumId(cert.id, e.id) in s.awards);
  const earned = gold || bestScore(s, cert.id) >= PASS;
  return (
    <svg className={`badge track-${cert.track}`} viewBox="0 0 100 100" aria-hidden="true">
      {paint.defs}
      <path d={SEAL} fill={gold ? paint.metal : paint.enamel} />
      <circle cx="50" cy="50" r="36" fill={gold ? paint.enamel : "none"} stroke={earned && !gold ? paint.metal : "#fff"} strokeWidth={earned && !gold ? 5 : 1.8} strokeOpacity={earned && !gold ? 1 : 0.55} />
      <Glyph icon={CERT_ICONS[cert.id]} at={28} size={44} />
    </svg>
  );
}

const HEX = "M50 6 89 28.5v45L50 96 11 73.5V28.5Z", CORE = "M50 16 80.3 33.5v35L50 86 19.7 68.5v-35Z";
/** Médaillon hexagonal : or et émail une fois gagné, contour qui se remplit avant. */
export function Medal({ icon, rate, earned, className = "" }: { icon: IconName; rate: number; earned: boolean; className?: string }) {
  const paint = usePaint();
  return (
    <svg className={`medal ${className}${earned ? " earned" : ""}`} viewBox="0 0 100 102" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      {paint.defs}
      {earned ? <>
        <path d={HEX} fill={paint.metal} className="medal-rim" />
        <path d={CORE} fill={paint.enamel} className="medal-core" />
        <path d="M50 17.5 79 34.3v7L21 66v-31.7Z" className="medal-shine" />
      </> : <>
        <path d={HEX} className="medal-body" />
        {rate > 0 && <path d={HEX} className="medal-progress" pathLength={100} strokeDasharray={`${Math.min(1, rate) * 100} 200`} />}
      </>}
      <Glyph icon={icon} at={29} size={42} />
      {earned && <path d="M83 12c.8 6 3 8.2 9 9-6 .8-8.2 3-9 9-.8-6-3-8.2-9-9 6-.8 8.2-3 9-9Z" className="sparkle" />}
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

const STAR = "M0-9 2.7-3.2 9-2.5 4.3 1.8 5.6 8 0 4.9-5.6 8-4.3 1.8-9-2.5-2.7-3.2Z";
/** Étoiles centrées : une par niveau de difficulté, de 1 à 4 */
const Stars = ({ n, y, scale }: { n: number; y: number; scale: number }) => <>{Array.from({ length: n }, (_, i) =>
  <path key={i} d={STAR} className="premium-star" transform={`translate(${100 + (i - (n - 1) / 2) * 25 * scale} ${y}) scale(${scale})`} />)}</>;

/** Le grand badge d'un examen, avec Ginger au centre. `label` : écrit le sigle dans le ruban, seulement en grand format. */
export function PremiumBadge({ cert, earned, label }: { cert: Cert; earned: boolean; label?: boolean }) {
  const paint = usePaint();
  return (
    <svg className={`premium track-${cert.track}${earned ? " earned" : ""}`} viewBox="0 0 200 226" aria-hidden="true" strokeLinejoin="round">
      {paint.defs}
      <path d="M58 150 36 214l24-7 15 17 20-60ZM142 150l22 64-24-7-15 17-20-60Z" className="premium-tail" />
      <g transform="scale(2)"><path d={SEAL} fill={paint.metal} className="premium-seal" /></g>
      <circle cx="100" cy="100" r="76" className="premium-beads" />
      <circle cx="100" cy="100" r="69" fill={paint.enamel} className="premium-face" />
      <path d="M100 34a66 66 0 0 1 60 39L62 154A66 66 0 0 1 100 34Z" className="premium-shine" />
      <g transform="translate(26 32) scale(.62)"><Head pose={earned ? "wave" : "cool"} /></g>
      <path d="M10 134 0 172l24-5ZM190 134l10 38-24-5Z" className="premium-fold" />
      <path d="M12 130q88 22 176 0l-7 38q-81 20-162 0Z" className="premium-banner" />
      {label ? <><text x="100" y="167" textAnchor="middle" fontSize={30}>{cert.short}</text><Stars n={cert.level} y={193} scale={1} /></>
        : <Stars n={cert.level} y={157} scale={1.35} />}
      {!earned && <g className="premium-lock"><circle cx="164" cy="44" r="25" /><path d="M154 42h20v15h-20ZM158 42v-5a6 6 0 0 1 12 0v5" /></g>}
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
    art: <PremiumBadge cert={a.cert} earned label />, premium: true, name: a.exam.name ? `${a.cert.name} ${a.exam.name}` : a.cert.name,
    detail: t("Tous les thèmes maîtrisés et deux examens blancs à 80 % : vous êtes prêt à passer l'examen.", "Every theme mastered and two mock exams at 80%: you are ready to sit the exam."),
  };
}
