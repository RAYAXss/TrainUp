import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { certById, type Cert } from "../catalog.ts";
import { Blueprint, ContentLang, Explanation, Options, Stem, pct, useTitle } from "../components/ui.tsx";
import { useBank } from "../lib/bank.ts";
import type { Bank, Question } from "../lib/parse.ts";
import { finishSession, record, shuffle, startSession } from "../lib/session.ts";
import { getState, setState, useStore, useT, type Session } from "../lib/store.ts";

const PASS = 70;

export function Run() {
  const t = useT();
  const { session } = useStore();
  const cert = certById(session?.cert);
  const { bank, error } = useBank(cert);
  useTitle(cert ? cert.name : t("Test", "Test"));
  if (!session || !cert) return (
    <main className="wrap narrow">
      <h1>{t("Aucun test en cours", "No test in progress")}</h1>
      <p>{t("Choisissez une certification pour en commencer un.", "Choose a certification to start one.")}</p>
      <Link className="btn primary" to="/">{t("Voir les certifications", "See certifications")}</Link>
    </main>
  );
  if (!bank) return <main className="wrap narrow"><p aria-busy={!error}>{error ? t("Les questions n'ont pas pu être chargées. Rechargez la page.", "Questions could not be loaded. Reload the page.") : t("Chargement des questions", "Loading questions")}</p></main>;
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  // Une question peut avoir été modifiée depuis le début du test
  if (session.items.some((i) => !byId.has(i.id))) return (
    <main className="wrap narrow">
      <h1>{t("Ce test n'est plus disponible", "This test is no longer available")}</h1>
      <p>{t("Les questions ont été mises à jour depuis. Vos progrès sont conservés.", "The questions have been updated since. Your progress is kept.")}</p>
      <Link className="btn primary" to={`/c/${cert.id}`} onClick={() => setState({ session: null })}>{t("Commencer un nouveau test", "Start a new test")}</Link>
    </main>
  );
  return session.finished
    ? <Results s={session} cert={cert} bank={bank} byId={byId} />
    : <Player s={session} cert={cert} bank={bank} byId={byId} />;
}

interface Props { s: Session; cert: Cert; bank: Bank; byId: Map<string, Question> }

function Clock({ end, onEnd }: { end: number; onEnd: () => void }) {
  const t = useT();
  const [now, setNow] = useState(Date.now());
  const cb = useRef(onEnd);
  useEffect(() => { cb.current = onEnd; });
  useEffect(() => {
    const tick = () => { setNow(Date.now()); if (Date.now() >= end) cb.current(); };
    tick();
    const h = setInterval(tick, 1000);
    return () => clearInterval(h);
  }, [end]);
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(left / 3600);
  return <span className={left <= 300 ? "clock low" : "clock"} role="timer" aria-label={t("Temps restant", "Time left")}>
    {h > 0 && `${h}:`}{p(Math.floor(left / 60) % 60)}:{p(left % 60)}</span>;
}

function Player({ s, cert, bank, byId }: Props) {
  const t = useT();
  const go = useNavigate();
  const exam = s.mode === "exam";
  const item = s.items[s.index];
  const q = byId.get(item.id)!;
  const reveal = !exam && item.answer !== null;
  const unanswered = s.items.filter((i) => i.answer === null).length;
  const lastOne = s.index === s.items.length - 1;
  const [asking, setAsking] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const patch = useCallback((p: Partial<Session>) => {
    const cur = getState().session;
    if (cur) setState({ session: { ...cur, ...p } });
  }, []);
  const move = (i: number) => { if (i >= 0 && i < s.items.length) { patch({ index: i }); scrollTo(0, 0); } };
  const edit = (change: Partial<typeof item>) =>
    patch({ items: s.items.map((x, i) => i === s.index ? { ...x, ...change } : x) });
  const pick = (a: number) => {
    if (reveal) return;
    edit({ answer: a });
    if (!exam) record(cert.id, [[q.id, a === 0, q.d]]);
  };
  const finish = () => { const cur = getState().session; if (cur) finishSession(cur, bank); scrollTo(0, 0); };
  const askFinish = () => { if (exam || unanswered) setAsking(true); else finish(); };

  useEffect(() => { if (asking) dialog.current?.showModal(); }, [asking]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (asking || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      const k = e.key.toLowerCase();
      const n = /^[1-6]$/.test(k) ? Number(k) - 1 : /^[a-e]$/.test(k) ? k.charCodeAt(0) - 97 : -1;
      if (n >= 0 && n < item.order.length) pick(item.order[n]);
      else if (k === "arrowright") move(s.index + 1);
      else if (k === "arrowleft") move(s.index - 1);
      else if (k === "f" && exam) edit({ flag: !item.flag });
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  return (
    <div className="player">
      <header className="player-top">
        <div className="wrap">
          <b>{cert.name}</b>
          <span className="muted">{exam ? t("Examen blanc", "Mock exam") : t("Entraînement", "Practice")}</span>
          {s.end && <Clock end={s.end} onEnd={finish} />}
          <button className="btn small" onClick={() => go(`/c/${cert.id}`)}>{exam ? t("Quitter", "Leave") : t("Mettre en pause", "Pause")}</button>
        </div>
      </header>
      <div className="wrap player-grid">
        <main>
          <p className="muted">{t(`Question ${s.index + 1} sur ${s.items.length}`, `Question ${s.index + 1} of ${s.items.length}`)}{!exam && <>, {t(cert.domains[q.d].name)}</>}</p>
          <Stem q={q} cert={cert} reveal={reveal} />
          <Options q={q} order={item.order} answer={item.answer} reveal={reveal} onPick={pick} />
          <div aria-live="polite">
            {reveal && <>
              <p className={item.answer === 0 ? "verdict ok" : "verdict ko"}>{item.answer === 0 ? t("Bonne réponse", "Correct") : t("Mauvaise réponse", "Incorrect")}</p>
              <Explanation q={q} order={item.order} />
            </>}
          </div>
          <div className="player-nav">
            <button className="btn" disabled={s.index === 0} onClick={() => move(s.index - 1)}>{t("Précédente", "Previous")}</button>
            {exam && <button className="btn" aria-pressed={item.flag} onClick={() => edit({ flag: !item.flag })}>{item.flag ? t("Retirer la marque", "Remove flag") : t("Marquer pour relire", "Flag for review")}</button>}
            {lastOne
              ? <button className="btn primary" onClick={askFinish}>{t("Terminer le test", "Finish test")}</button>
              : <button className="btn primary" onClick={() => move(s.index + 1)}>{t("Suivante", "Next")}</button>}
          </div>
        </main>
        <aside className="answer-sheet">
          <h2>{t("Feuille de réponses", "Answer sheet")}</h2>
          <ol>
            {s.items.map((i, n) => {
              const st = i.answer === null ? "" : exam ? "filled" : i.answer === 0 ? "good" : "bad";
              const word = i.answer === null ? t("sans réponse", "unanswered") : exam ? t("répondue", "answered") : i.answer === 0 ? t("juste", "correct") : t("fausse", "incorrect");
              return <li key={i.id}><button className={`bubble ${st}${i.flag ? " flagged" : ""}`} aria-current={n === s.index ? "true" : undefined}
                aria-label={`Question ${n + 1}, ${word}${i.flag ? t(", marquée", ", flagged") : ""}`} onClick={() => move(n)}>{n + 1}</button></li>;
            })}
          </ol>
          {cert.content === "both" && <ContentLang />}
          <button className="btn" onClick={askFinish}>{t("Terminer le test", "Finish test")}</button>
          <p className="muted keys">{exam
            ? t("Clavier : A à D pour répondre, flèches pour naviguer, F pour marquer.", "Keyboard: A to D to answer, arrows to move, F to flag.")
            : t("Clavier : A à D pour répondre, flèches pour naviguer.", "Keyboard: A to D to answer, arrows to move.")}</p>
        </aside>
      </div>
      {asking && (
        <dialog ref={dialog} onClose={() => setAsking(false)} aria-labelledby="end-title">
          <h2 id="end-title">{t("Terminer le test ?", "Finish the test?")}</h2>
          <p>{unanswered
            ? t(`Il reste ${unanswered} question${unanswered > 1 ? "s" : ""} sans réponse.`, `${unanswered} question${unanswered > 1 ? "s are" : " is"} still unanswered.`)
            : t("Vous avez répondu à toutes les questions.", "You have answered every question.")}</p>
          <div className="row">
            <button className="btn primary" onClick={finish}>{t("Voir mes résultats", "See my results")}</button>
            <button className="btn" onClick={() => dialog.current?.close()}>{t("Continuer le test", "Keep going")}</button>
          </div>
        </dialog>
      )}
    </div>
  );
}

function Results({ s, cert, bank, byId }: Props) {
  const t = useT();
  const go = useNavigate();
  const exam = cert.exams.find((e) => e.id === s.exam)!;
  const all = s.mode === "exam";
  // En entraînement, seules les questions traitées comptent
  const items = all ? s.items : s.items.filter((i) => i.answer !== null);
  const ok = items.filter((i) => i.answer === 0).length;
  const score = pct(ok, items.length);
  const wrong = items.filter((i) => i.answer !== 0);
  const [onlyWrong, setOnlyWrong] = useState(wrong.length > 0);
  const byDomain = cert.domains.map((_, d) => {
    const l = items.filter((i) => byId.get(i.id)!.d === d);
    return { d, n: l.length, ok: l.filter((i) => i.answer === 0).length };
  });
  const present = byDomain.filter((x) => x.n);
  const minutes = Math.max(1, Math.round((s.finished! - s.start) / 60_000));
  const weakest = [...present].sort((a, b) => a.ok / a.n - b.ok / b.n)[0];
  const restart = (list: Question[]) => { startSession(cert, exam, bank, "practice", shuffle(list)); scrollTo(0, 0); };

  return (
    <main className="wrap results">
      <Link to={`/c/${cert.id}`} className="back">{cert.name}</Link>
      <div className="score">
        <p className={score >= PASS ? "figure ok" : "figure ko"}>{score} %</p>
        <div>
          <h1>{!items.length ? t("Aucune réponse donnée", "No answers given") : score >= PASS ? t("Vous êtes au-dessus de l'objectif de 70 %", "You are above the 70% target") : t("Vous êtes sous l'objectif de 70 %", "You are below the 70% target")}</h1>
          <p>{t(`${ok} bonne${ok > 1 ? "s" : ""} réponse${ok > 1 ? "s" : ""} sur ${items.length}`, `${ok} correct out of ${items.length}`)}{all && t(`, en ${minutes} min.`, `, in ${minutes} min.`)}
            {weakest && weakest.ok < weakest.n && <> {t("À retravailler en priorité :", "Work on this first:")} {t(cert.domains[weakest.d].name)}.</>}</p>
          <div className="row">
            {wrong.length > 0 && <button className="btn primary" onClick={() => restart(wrong.map((i) => byId.get(i.id)!))}>{t(`Refaire mes erreurs (${wrong.length})`, `Retry my mistakes (${wrong.length})`)}</button>}
            <button className="btn" onClick={() => { setState({ session: null }); go(`/c/${cert.id}`); }}>{t("Choisir un autre test", "Choose another test")}</button>
          </div>
        </div>
      </div>

      {present.length > 0 && <section>
        <h2>{t("Score par domaine", "Score by domain")}</h2>
        <Blueprint tall cert={cert} weights={Object.fromEntries(present.map((x) => [x.d, all ? exam.weights[x.d] : x.n]))}
          fill={byDomain.map((x) => (x.n ? x.ok / x.n : 0))} label={t("Score par domaine", "Score by domain")} />
        <ul className="domains">
          {present.map((x) => (
            <li key={x.d}><span className="weight">{pct(x.ok, x.n)} %</span>
              <span>{t(cert.domains[x.d].name)}<span className="muted"> {t(`${x.ok} sur ${x.n}`, `${x.ok} of ${x.n}`)}</span></span></li>
          ))}
        </ul>
      </section>}

      {items.length > 0 && <section>
        <div className="row between">
          <h2>{t("Correction", "Review")}</h2>
          <div className="row">
            {cert.content === "both" && <ContentLang />}
            {wrong.length > 0 && wrong.length < items.length && (
              <div className="segmented" role="group" aria-label={t("Filtrer la correction", "Filter review")}>
                <button aria-pressed={onlyWrong} onClick={() => setOnlyWrong(true)}>{t("Mes erreurs", "My mistakes")}</button>
                <button aria-pressed={!onlyWrong} onClick={() => setOnlyWrong(false)}>{t("Tout", "All")}</button>
              </div>)}
          </div>
        </div>
        <ol className="review">
          {items.map((i, n) => {
            if (onlyWrong && i.answer === 0) return null;
            const q = byId.get(i.id)!;
            return (
              <li key={i.id} value={n + 1}>
                <p className={i.answer === 0 ? "verdict ok" : "verdict ko"}>{n + 1}. {i.answer === 0 ? t("Bonne réponse", "Correct") : i.answer === null ? t("Sans réponse", "Unanswered") : t("Mauvaise réponse", "Incorrect")}</p>
                <Stem q={q} cert={cert} reveal heading="h3" />
                <Options q={q} order={i.order} answer={i.answer} reveal />
                <Explanation q={q} order={i.order} />
              </li>
            );
          })}
        </ol>
      </section>}
    </main>
  );
}
