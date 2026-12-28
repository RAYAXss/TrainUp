import { PREMIUM_SCORE } from "../lib/awards.ts";
import { useStore, useT, type HistoryEntry } from "../lib/store.ts";
import { pct } from "./ui.tsx";

/** Scores des derniers examens blancs, du plus ancien au plus récent, avec le seuil premium */
export function ScoreChart({ list }: { list: HistoryEntry[] }) {
  const t = useT();
  const { lang } = useStore();
  const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long" });
  const last = list.slice(0, 12).reverse();
  return (
    <figure className="scores">
      <figcaption>{t(`Du plus ancien au plus récent. En pointillé, le seuil du badge premium : ${PREMIUM_SCORE} %.`, `Oldest to newest. The dashed line is the premium badge threshold: ${PREMIUM_SCORE}%.`)}</figcaption>
      <div className="scores-plot">
        <span className="threshold" style={{ bottom: `${PREMIUM_SCORE}%` }}></span>
        <ol>
          {last.map((h, i) => {
            const p = pct(h.ok, h.n);
            return (
              <li key={h.date + i} tabIndex={0} aria-label={`${date.format(new Date(h.date))} : ${p} %`}>
                <span className="col" style={{ height: `${Math.max(2, p)}%` }}>{i === last.length - 1 && <b>{p} %</b>}</span>
                <span className="tip" aria-hidden="true"><b>{p} %</b> {date.format(new Date(h.date))}, {h.ok} / {h.n}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}
