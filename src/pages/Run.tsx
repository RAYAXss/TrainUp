import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { certById, type Cert } from "../catalog.ts";
import { Blueprint, ContentLang, Explanation, Options, Stem, pct, useTitle } from "../components/ui.tsx";
import { Cat, type Pose } from "../components/Cat.tsx";
import { useAward } from "../components/Badge.tsx";
import { Celebrate } from "../components/Celebrate.tsx";
import { Icon } from "../components/Icon.tsx";
import { Stage } from "../components/Stage.tsx";
import { PREMIUM_DAYS, PREMIUM_SCORE, pathOf } from "../lib/awards.ts";
import { useBank } from "../lib/bank.ts";
import type { Bank, Question } from "../lib/parse.ts";
import { finishSession, record, shuffle, startSession } from "../lib/session.ts";
import { PASS, doneToday, getState, setState, streak, useStore, useT, type Session } from "../lib/store.ts";

export function Run() {
  const t = useT();
  const { session } = useStore();
  const cert = certById(session?.cert);
  const { bank, error } = useBank(cert);
  useTitle(cert ? cert.name : t("Test", "Test"));
  if (!session || !cert) return (
    <main className="wrap results">
      <Stage pose="read">
        <h1>{t("Aucun test en cours", "No test in progress")}</h1>
        <p>{t("Choisissez une certification pour en commencer un.", "Choose a certification to start one.")}</p>
        <Link className="btn sun-btn" to="/certifications">{t("Voir les certifications", "See certifications")}</Link>
      </Stage>
    </main>
  );
  if (!bank) return <main className="wrap results"><p aria-busy={!error}>{error ? t("Les questions n'ont pas pu être chargées. Rechargez la page.", "Questions could not be loaded. Reload the page.") : t("Chargement des questions", "Loading questions")}</p></main>;
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  // Une question peut avoir été modifiée depuis le début du test
  if (session.items.some((i) => !byId.has(i.id))) return (
    <main className="wrap results">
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
  const [sheet, setSheet] = useState(false);
  /** Badges gagnés sur la question affichée */
  const [won, setWon] = useState<{ id: string; ids: string[] }>({ id: "", ids: [] });
  const dialog = useRef<HTMLDialogElement>(null);
  const sheetDialog = useRef<HTMLDialogElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const store = useStore();
  const answered = s.items.length - unanswered;

  const patch = useCallback((p: Partial<Session>) => {
    const cur = getState().session;
    if (cur) setState({ session: { ...cur, ...p } });
  }, []);
  const move = (i: number) => { setSheet(false); if (i >= 0 && i < s.items.length) { patch({ index: i }); scrollTo(0, 0); } };
  const edit = (change: Partial<typeof item>) =>
    patch({ items: s.items.map((x, i) => i === s.index ? { ...x, ...change } : x) });
  const pick = (a: number) => {
    if (reveal) return;
    edit({ answer: a });
    if (exam) return;
    const before = getState().fresh.length;
    record(cert.id, [{ id: q.id, ok: a === 0, d: q.d }]);
    setWon({ id: q.id, ids: getState().fresh.slice(before) });
    // Amène l'explication à l'écran, sans masquer la réponse choisie
    requestAnimationFrame(() => {
      const hidden = (feedback.current?.getBoundingClientRect().top ?? 0) - innerHeight * 0.45;
      if (hidden > 0) scrollBy({ top: hidden, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  };
  const finish = () => { const cur = getState().session; if (cur) finishSession(cur, bank); scrollTo(0, 0); };
  const askFinish = () => { setSheet(false); if (exam || unanswered) setAsking(true); else finish(); };

  useEffect(() => { if (asking) dialog.current?.showModal(); }, [asking]);
  useEffect(() => { if (sheet) sheetDialog.current?.showModal(); }, [sheet]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (asking || sheet || e.ctrlKey || e.metaKey || e.altKey) return;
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

  const goalJustReached = reveal && doneToday(store) === store.goal;
  const answerSheet = <>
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
  </>;

  return (
    <div className="player">
      <header className="player-top">
        <div className="wrap">
          <button className="icon-btn" onClick={() => go(`/c/${cert.id}`)} aria-label={t("Quitter, le test reste en attente", "Leave, the test stays saved")}><Icon name="close" /></button>
          <span className="player-name"><b>{cert.name}</b> <span className="muted">{exam ? t("Examen blanc", "Mock exam") : t("Entraînement", "Practice")}</span></span>
          <span className="count">{s.index + 1} / {s.items.length}</span>
          {s.end && <Clock end={s.end} onEnd={finish} />}
        </div>
        <div className="bar" role="progressbar" aria-label={t("Questions répondues", "Questions answered")} aria-valuemin={0} aria-valuemax={s.items.length} aria-valuenow={answered}>
          <span style={{ transform: `scaleX(${answered / s.items.length})` }} />
        </div>
      </header>
      <div className="wrap player-grid">
        <main>
          <p className="muted">{t(`Question ${s.index + 1} sur ${s.items.length}`, `Question ${s.index + 1} of ${s.items.length}`)}{!exam && <>, {t(cert.domains[q.d].name)}</>}</p>
          <Stem q={q} cert={cert} reveal={reveal} />
          <Options q={q} order={item.order} answer={item.answer} reveal={reveal} onPick={pick} />
          <div aria-live="polite" ref={feedback}>
            {reveal && <div className={`feedback ${item.answer === 0 ? "is-ok" : "is-ko"}`}>
              <Cat pose={item.answer === 0 ? "cheer" : "oops"} />
              <div>
                <p className={item.answer === 0 ? "verdict ok" : "verdict ko"}>{item.answer === 0 ? t("Bonne réponse", "Correct") : t("Mauvaise réponse", "Incorrect")}</p>
                <p className="ginger-says">{gingerSays(s, item.answer === 0, t)}</p>
                {won.id === q.id && won.ids.map((id) => <Unlocked key={id} id={id} />)}
                {goalJustReached && <p className="reached"><Icon name="flame" fill />{t(`Objectif du jour atteint, ${streak(store)} jour${streak(store) > 1 ? "s" : ""} de suite`, `Daily goal reached, ${streak(store)} day${streak(store) > 1 ? "s" : ""} in a row`)}</p>}
              </div>
              <Explanation key={q.id} q={q} order={item.order} answer={item.answer} points={bank.sheets[q.d]?.flatMap((x) => x.points)} />
            </div>}
          </div>
        </main>
        <aside className="answer-sheet">
          {answerSheet}
          <p className="muted keys">{exam
            ? t("Clavier : A à D pour répondre, flèches pour naviguer, F pour marquer.", "Keyboard: A to D to answer, arrows to move, F to flag.")
            : t("Clavier : A à D pour répondre, flèches pour naviguer.", "Keyboard: A to D to answer, arrows to move.")}</p>
        </aside>
      </div>
      <div className="player-nav"><div className="wrap">
        <button className="btn prev" disabled={s.index === 0} onClick={() => move(s.index - 1)}><Icon name="back" /><span>{t("Précédente", "Previous")}</span></button>
        <button className="btn open-sheet" onClick={() => setSheet(true)}><Icon name="sheet" /><span>{t("Feuille", "Sheet")}</span></button>
        {exam && <button className="btn flag" aria-pressed={item.flag} onClick={() => edit({ flag: !item.flag })}><Icon name="flag" fill={item.flag} /><span>{item.flag ? t("Retirer la marque", "Remove flag") : t("Marquer pour relire", "Flag for review")}</span></button>}
        {lastOne
          ? <button className="btn primary" onClick={askFinish}>{t("Terminer le test", "Finish test")}</button>
          : <button className="btn primary" onClick={() => move(s.index + 1)}>{t("Suivante", "Next")}</button>}
      </div></div>
      {sheet && (
        <dialog ref={sheetDialog} className="bottom-sheet answer-sheet-dialog" onClose={() => setSheet(false)} aria-label={t("Feuille de réponses", "Answer sheet")}
          onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <div className="answer-sheet-body">
            <button className="icon-btn" onClick={() => sheetDialog.current?.close()} aria-label={t("Fermer", "Close")}><Icon name="close" /></button>
            {answerSheet}
          </div>
        </dialog>
      )}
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

/** Un mot de Ginger, stable pour une question donnée */
function gingerSays(s: Session, ok: boolean, t: ReturnType<typeof useT>): string {
  let row = 0;
  for (let i = s.index; i >= 0 && s.items[i].answer === 0; i--) row++;
  if (row >= 3) return t(`${row} d'affilée ! Je garde mes lunettes, vous brillez.`, `${row} in a row! Keeping my shades on, you're shining.`);
  const lines = ok
    ? [t("Bien vu. Lisez quand même pourquoi les autres sont fausses.", "Nice. Still, check why the others are wrong."), t("Pile dessus.", "Spot on."), t("Ça, c'est acquis. On continue ?", "That one is in the bag. Shall we go on?")]
    : [t("Pas grave, c'est ici qu'on apprend. Regardez la différence.", "No worries, this is where you learn. Look at the difference."), t("Un piège classique. Voici comment l'éviter.", "A classic trap. Here is how to avoid it."), t("On la reverra ensemble plus tard.", "We'll come back to this one later.")];
  return lines[s.index % lines.length];
}

function Unlocked({ id }: { id: string }) {
  const t = useT();
  const a = useAward(id);
  return a && <p className="unlocked">{a.art}<span>{t("Badge gagné :", "Badge earned:")} <b>{a.name}</b></span></p>;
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
  const pass = score >= PASS;
  const path = pathOf(useStore(), cert, exam);
  const pose: Pose = !items.length ? "read" : all && score >= PREMIUM_SCORE ? "grad" : pass ? "cheer" : score >= 50 ? "think" : "oops";
  const title = !items.length ? t("Aucune réponse donnée", "No answers given")
    : pass ? (all ? t("Examen blanc réussi", "Mock exam passed") : t("Vous êtes au-dessus de l'objectif de 70 %", "You are above the 70% target"))
      : score >= 50 ? t("Vous y êtes presque, visez 70 %", "Almost there, aim for 70%") : t("On reprend les bases ensemble, objectif 70 %", "Let's go over the basics, aiming for 70%");
  const restart = (list: Question[]) => { startSession(cert, exam, bank, "practice", shuffle(list)); scrollTo(0, 0); };

  return (
    <main className="wrap results">
      <Link to={`/c/${cert.id}`} className="back up"><Icon name="back" />{cert.name}</Link>
      <Stage pose={pose} className="score">
        <p className="figure">{score} %</p>
        <h1>{title}</h1>
        <p>{t(`${ok} bonne${ok > 1 ? "s" : ""} réponse${ok > 1 ? "s" : ""} sur ${items.length}`, `${ok} correct out of ${items.length}`)}{all && t(`, en ${minutes} min`, `, in ${minutes} min`)}.
          {weakest && weakest.ok < weakest.n && <> {t("À retravailler en priorité :", "Work on this first:")} {t(cert.domains[weakest.d].name)}.</>}</p>
        {all && !path.premium && <p>{score >= PREMIUM_SCORE
          ? t(`Ce score compte pour le badge premium : ${path.days} jour${path.days > 1 ? "s" : ""} sur ${PREMIUM_DAYS}, ${path.earned} thème${path.earned > 1 ? "s" : ""} sur ${path.themes.length}.`, `This score counts towards the premium badge: ${path.days} of ${PREMIUM_DAYS} days, ${path.earned} of ${path.themes.length} themes.`)
          : t(`À partir de ${PREMIUM_SCORE} %, l'examen blanc compte pour le badge premium.`, `From ${PREMIUM_SCORE}%, a mock exam counts towards the premium badge.`)}</p>}
        <div className="row">
          {wrong.length > 0 && <button className="btn sun-btn" onClick={() => restart(wrong.map((i) => byId.get(i.id)!))}>{t(`Refaire mes erreurs (${wrong.length})`, `Retry my mistakes (${wrong.length})`)}</button>}
          <button className="btn ghost" onClick={() => { setState({ session: null }); go(`/c/${cert.id}`); }}>{t("Revenir au parcours", "Back to my path")}</button>
        </div>
      </Stage>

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
                <Explanation q={q} order={i.order} answer={i.answer} />
              </li>
            );
          })}
        </ol>
      </section>}
      <Celebrate />
    </main>
  );
}
