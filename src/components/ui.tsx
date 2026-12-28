import { Fragment, useEffect, useState, type CSSProperties } from "react";
import type { Cert } from "../catalog.ts";
import type { Question } from "../lib/parse.ts";
import { nbsp, setState, useStore, useT } from "../lib/store.ts";

/** Texte avec `code` en ligne */
export function Rich({ text }: { text: string }) {
  return <>{text.split(/`([^`]+)`/).map((p, i) => i % 2 ? <code key={i}>{p}</code> : <Fragment key={i}>{nbsp(p)}</Fragment>)}</>;
}

/**
 * Bande de programme : un segment par domaine, large comme son poids à l'examen,
 * rempli selon `fill` (maîtrise ou score, de 0 à 1).
 */
export function Blueprint({ cert, weights, fill, label, tall }: {
  cert: Cert; weights?: Record<number, number>; fill: number[]; label: string; tall?: boolean;
}) {
  const t = useT();
  const entries = Object.entries(weights ?? cert.exams[0].weights).map(([d, w]) => [Number(d), w] as const);
  return (
    <div className={tall ? "blueprint tall" : "blueprint"} role="img" aria-label={label}>
      {entries.map(([d, w]) => (
        <span key={d} style={{ flexGrow: w, "--fill": fill[d] ?? 0 } as CSSProperties}
          title={`${t(cert.domains[d].name)} : ${Math.round((fill[d] ?? 0) * 100)} %`} />
      ))}
    </div>
  );
}

const canSpeak = typeof speechSynthesis !== "undefined";
function speak(text: string, lang: string, onEnd: () => void) {
  speechSynthesis.cancel();
  const turns = text.split(" — ");
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang));
  turns.forEach((turn, i) => {
    const u = new SpeechSynthesisUtterance(turn);
    u.lang = lang === "fr" ? "fr-FR" : "en-US";
    if (voices.length) u.voice = voices[i % 2 % voices.length];
    u.pitch = i % 2 ? 0.85 : 1.1;
    u.rate = 0.95;
    if (i === turns.length - 1) { u.onend = onEnd; u.onerror = onEnd; }
    speechSynthesis.speak(u);
  });
}

function Listening({ text, lang, reveal }: { text: string; lang: string; reveal: boolean }) {
  const t = useT();
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => () => { if (canSpeak) speechSynthesis.cancel(); }, []);
  const show = reveal || open || !canSpeak;
  return (
    <div className="listening">
      <div className="row">
        {canSpeak && (
          <button className="btn" onClick={() => {
            if (playing) { speechSynthesis.cancel(); setPlaying(false); return; }
            setPlaying(true); speak(text, lang, () => setPlaying(false));
          }}>{playing ? t("Arrêter la lecture", "Stop audio") : t("Écouter", "Play audio")}</button>
        )}
        {!show && <button className="link" onClick={() => setOpen(true)}>{t("Pas de son ? Lire le texte", "No sound? Read the text")}</button>}
      </div>
      {show && <p className="transcript">{text.split(" — ").map((s, i) => <span key={i}>{s}</span>)}</p>}
    </div>
  );
}

/** Énoncé : scénario, texte de contexte, audio puis question */
export function Stem({ q, cert, reveal, heading = "h1" }: { q: Question; cert: Cert; reveal: boolean; heading?: "h1" | "h3" }) {
  const t = useT();
  const { contentLang } = useStore();
  const H = heading;
  const lang = cert.content === "both" ? contentLang : cert.content;
  return (
    <div lang={lang}>
      {q.scenario && (
        <details className="passage prose" open={!reveal}>
          <summary>{q.scenario.title}</summary><p>{q.scenario.text}</p>
        </details>
      )}
      {q.context && (cert.prose
        ? <div className="passage prose">{q.context.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
        : <pre className="passage" tabIndex={0} aria-label={t("Extrait", "Exhibit")}>{q.context}</pre>)}
      {q.audio && <Listening key={q.id} text={q.audio} lang={lang} reveal={reveal} />}
      <H className="stem"><Rich text={q.q} /></H>
    </div>
  );
}

const LETTERS = "ABCDEF";
export function Options({ q, order, answer, reveal, onPick }: {
  q: Question; order: number[]; answer: number | null; reveal: boolean; onPick?: (a: number) => void;
}) {
  const t = useT();
  return (
    <ul className="options">
      {order.map((a, n) => {
        const chosen = answer === a;
        const state = reveal ? (a === 0 ? "good" : chosen ? "bad" : "off") : chosen ? "chosen" : "";
        return (
          <li key={a}>
            <button className={`option ${state}`} disabled={reveal} aria-pressed={chosen} onClick={() => onPick?.(a)}>
              <span className="bubble" aria-hidden="true">{LETTERS[n]}</span>
              <span><Rich text={q.a[a]} /></span>
              {reveal && a === 0 && <em>{t("Bonne réponse", "Correct answer")}</em>}
              {reveal && chosen && a !== 0 && <em>{t("Votre réponse", "Your answer")}</em>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Justification complète : pourquoi la bonne réponse l'est, puis pourquoi chaque autre est fausse,
 * en commençant par celle qui a été choisie. `points` : fiche du thème, à relire sur place.
 */
export function Explanation({ q, order, answer = null, points }: { q: Question; order: number[]; answer?: number | null; points?: string[] }) {
  const t = useT();
  const { lang } = useStore();
  const [other, setOther] = useState(false);
  // Sans version française distincte (DELF, questions déjà en français), il n'y a rien à basculer
  const twoVersions = q.fr?.[0] !== undefined && q.fr[0] !== q.why;
  const french = !!q.fr && (!twoVersions || (lang === "fr") !== other);
  const letter = (a: number) => LETTERS[order.indexOf(a)];
  const good = french ? q.fr![0] ?? q.why : q.why;
  const bad = (a: number) => (french ? q.fr![a] : q.whyNot?.[a - 1]);
  const wrong = order.filter((a) => a > 0 && bad(a)).sort((a, b) => Number(b === answer) - Number(a === answer));
  return (
    <div className="why">
      <section className="why-good">
        <h3>{t(`Pourquoi ${letter(0)} est la bonne réponse`, `Why ${letter(0)} is correct`)}</h3>
        <p lang={french ? "fr" : undefined}><Rich text={good} /></p>
      </section>
      {wrong.length > 0 && <section className="why-bad">
        <h3>{t("Pourquoi les autres sont fausses", "Why the others are wrong")}</h3>
        <ul>
          {wrong.map((a) => (
            <li key={a} className={a === answer ? "mine" : undefined}>
              <span className="bubble" aria-hidden="true">{letter(a)}</span>
              <div>
                <b><Rich text={q.a[a]} /></b>{a === answer && <em>{t("Votre réponse", "Your answer")}</em>}
                <p lang={french ? "fr" : undefined}><Rich text={bad(a)!} /></p>
              </div>
            </li>
          ))}
        </ul>
      </section>}
      {points && points.length > 0 && <details>
        <summary>{t("Relire la fiche du thème", "Read this theme's study sheet")}</summary>
        <ul>{points.map((p, i) => <li key={i}><Rich text={p} /></li>)}</ul>
      </details>}
      {(twoVersions || q.ref) && <p className="why-end muted">
        {q.ref && <span>{t("Référence", "Reference")} : {q.ref}</span>}
        {twoVersions && <button className="link" onClick={() => setOther(!other)}>{french ? t("Lire l'explication en anglais", "Read the explanation in English") : t("Lire l'explication en français", "Read the detailed explanation in French")}</button>}
      </p>}
    </div>
  );
}

export function ContentLang({ short }: { short?: boolean }) {
  const t = useT();
  const { contentLang } = useStore();
  return (
    <div className="segmented" role="group" aria-label={t("Langue des questions", "Question language")}>
      {(["en", "fr"] as const).map((l) => (
        <button key={l} aria-pressed={contentLang === l} onClick={() => setState({ contentLang: l })}>
          {l === "en" ? (short ? "English" : "Questions in English") : short ? "Français" : "Questions en français"}
        </button>
      ))}
    </div>
  );
}

/** Tous les domaines de la certification, y compris répartis sur plusieurs examens */
export const allWeights = (cert: Cert) =>
  Object.fromEntries(cert.domains.map((_, d) => [d, Math.max(...cert.exams.map((e) => e.weights[d] ?? 0))]));

export const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

export function useTitle(title: string) {
  useEffect(() => { document.title = title ? `${title} | TrainUp` : "TrainUp"; }, [title]);
}
