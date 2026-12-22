import type { Cert } from "../catalog.ts";
import { PASS, bestScore, useStore } from "../lib/store.ts";

/** Contour dentelé, comme un sceau de diplôme */
const SEAL = (() => {
  const n = 14, pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const p = (k: number, r: number) => `${(50 + r * Math.sin((k * Math.PI) / n)).toFixed(1)} ${(50 - r * Math.cos((k * Math.PI) / n)).toFixed(1)}`;
    pts.push(`${i ? "Q" : `M${p(-1, 41)}Q`}${p(i * 2, 53)} ${p(i * 2 + 1, 41)}`);
  }
  return `${pts.join("")}Z`;
})();

/** Sceau d'une certification. Plein une fois un examen blanc réussi, clair avant. */
export function Badge({ cert }: { cert: Cert }) {
  const earned = bestScore(useStore(), cert.id) >= PASS;
  return (
    <svg className={`badge track-${cert.track}${earned ? " earned" : ""}`} viewBox="0 0 100 100" aria-hidden="true">
      <path d={SEAL} className="seal" />
      <circle cx="50" cy="50" r="34" className="ring" />
      <text x="50" y="50" dy=".35em" textAnchor="middle" fontSize={[0, 0, 24, 23, 20, 17, 15.5][cert.short.length]}>{cert.short}</text>
    </svg>
  );
}
