import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { CERTS, certById, type Cert } from "../catalog.ts";
import { Badge } from "../components/Badge.tsx";
import type { Pose } from "../components/Cat.tsx";
import { GoalSheet } from "../components/Goal.tsx";
import { Icon } from "../components/Icon.tsx";
import { Stage } from "../components/Stage.tsx";
import { Explanation, Options, Rich, useTitle } from "../components/ui.tsx";
import { loadBank, useBank } from "../lib/bank.ts";
import type { Bank, Question } from "../lib/parse.ts";
import { dailyQuestions, record, startSession } from "../lib/session.ts";
import { TOTAL, dayKey, doneToday, setState, started, streak, useStore, useT } from "../lib/store.ts";
import { NextBadge } from "../components/NextBadge.tsx";
import { CertRow } from "./Catalog.tsx";

export function Home() {
  const t = useT();
  const s = useStore();
  useTitle(started(s) ? t("Accueil", "Home") : t("Tests d'entraînement aux certifications", "Certification practice tests"));
  return started(s) || s.session ? <Dashboard /> : <Welcome />;
}

/* Première visite */

const SAMPLE: Question = {
  id: "sample", d: 0, q: "How many usable host addresses are available in a /27 IPv4 subnet?",
  a: ["30", "32", "14", "62"],
  why: "A /27 leaves 5 host bits: 2^5 = 32 addresses, minus the network and broadcast addresses.",
  fr: [
    "Un /27 laisse 5 bits d'hôte : 2^5 = 32 adresses, moins l'adresse réseau et la diffusion, soit 30.",
    "32 est le total, sans retirer le réseau et la diffusion.", "14 correspond à un /28.", "62 correspond à un /26.",
  ],
};
const SAMPLE_ORDER = [2, 1, 0, 3];

function Welcome() {
  const t = useT();
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <main className="page home">
      <Stage pose="wave" className="tall">
        <h1>{t("Votre certification, 10 questions par jour", "Your certification, 10 questions a day")}</h1>
        <p>{t(`Moi, c'est Ginger. Je vous entraîne avec ${TOTAL} questions expliquées et des examens blancs chronométrés. C'est gratuit et sans compte.`,
          `I'm Ginger. I'll train you with ${TOTAL} explained questions and timed mock exams. It's free, with no account.`)}</p>
        <a className="btn sun-btn big" href="#choose">{t("Choisir ma certification", "Choose my certification")}</a>
      </Stage>

      <section id="choose">
        <h2>{t("Quelle certification préparez-vous ?", "Which certification are you preparing?")}</h2>
        <ul className="badge-wall">
          {CERTS.map((c) => <li key={c.id}><Link to={`/c/${c.id}`}><Badge cert={c} /><span>{c.name.replace(/ \(.*/, "")}</span></Link></li>)}
        </ul>
      </section>

      <div className="columns">
        <section className="panel sample">
          <h2>{t("Essayez tout de suite", "Try one now")}</h2>
          <p className="muted">{t("Une question du CCNA, en anglais comme à l'examen", "A CCNA question, in English like the exam")}</p>
          <h3 className="stem" lang="en"><Rich text={SAMPLE.q} /></h3>
          <Options q={SAMPLE} order={SAMPLE_ORDER} answer={answer} reveal={answer !== null} onPick={setAnswer} />
          <div aria-live="polite">
            {answer !== null && <>
              <Explanation q={SAMPLE} order={SAMPLE_ORDER} answer={answer} />
              <Link className="btn primary" to="/c/ccna">{t("Continuer avec le CCNA", "Continue with CCNA")}</Link>
            </>}
          </div>
        </section>
        <section className="steps">
          <h2>{t("Comment ça marche", "How it works")}</h2>
          <ol>
            <li><b>{t("Un peu chaque jour", "A little every day")}</b><p>{t("Vous noircissez vos bulles du jour. Pour chaque question, vous savez pourquoi c'est juste et pourquoi le reste est faux.", "Fill in your daily bubbles. For every question, you learn why the answer is right and why the others are wrong.")}</p></li>
            <li><b>{t("Un badge par thème", "A badge for each theme")}</b><p>{t("La maîtrise se suit domaine par domaine, selon le poids réel à l'examen. Vos erreurs reviennent.", "Mastery is tracked domain by domain, by exam weight. Your mistakes come back.")}</p></li>
            <li><b>{t("Un examen blanc pour vérifier", "A mock exam to check")}</b><p>{t("Chronomètre, feuille de réponses, correction complète. Deux bons scores, et le badge premium dit que vous êtes prêt.", "Timer, answer sheet, full review. Two good scores, and the premium badge says you are ready.")}</p></li>
          </ol>
        </section>
      </div>
      <p className="muted">{t("En utilisant TrainUp, vous acceptez les ", "By using TrainUp you accept the ")}<Link to="/terms">{t("conditions d'utilisation", "terms of use")}</Link>
        {t(". Vos réponses restent sur votre appareil : ", ". Your answers stay on your device: ")}<Link to="/privacy">{t("en savoir plus", "learn more")}</Link>.</p>
    </main>
  );
}

/* Tableau de bord */

function Dashboard() {
  const t = useT();
  const s = useStore();
  const go = useNavigate();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const mine = s.targets.map(certById).filter((c) => c !== undefined);
  const main = mine[0];
  const session = s.session && !s.session.finished ? s.session : null;
  const active = certById(session?.cert);
  const done = doneToday(s), left = Math.max(0, s.goal - done), days = streak(s);
  const size = left || s.goal;

  const start = async () => {
    if (!main) return;
    setBusy(true); setFailed(false);
    try {
      const bank = await loadBank(main.id, s.contentLang);
      startSession(main, main.exams[0], bank, "practice", dailyQuestions(main, bank, size));
      go("/test");
    } catch { setFailed(true); setBusy(false); }
  };

  let pose: Pose = "wave", title: string, text: string;
  if (session && active) {
    pose = "read"; title = t("On reprend où vous en étiez ?", "Pick up where you left off?");
    text = t(`${active.name}, question ${session.index + 1} sur ${session.items.length}.`, `${active.name}, question ${session.index + 1} of ${session.items.length}.`);
  } else if (!left) {
    pose = "sleep"; title = t("Objectif atteint, bravo", "Goal reached, well done");
    text = t("Vous pouvez aller faire la sieste. Moi, c'est déjà prévu.", "You can go and take a nap. I already plan to.");
  } else if (done) {
    pose = "cool"; title = t(`Plus que ${left} question${left > 1 ? "s" : ""}`, `Only ${left} question${left > 1 ? "s" : ""} left`);
    text = t("C'est bien parti, on termine l'objectif du jour ?", "Good start. Shall we finish today's goal?");
  } else if (days) {
    title = t("On continue la série ?", "Ready to keep the streak going?");
    text = t(`${days} jour${days > 1 ? "s" : ""} de suite. Une question suffit pour ne pas la perdre.`, `${days} day${days > 1 ? "s" : ""} in a row. One question is enough to keep it.`);
  } else {
    title = t("Content de vous revoir", "Good to see you again");
    text = t(`${s.goal} questions, quelques minutes, et la journée est réussie.`, `${s.goal} questions, a few minutes, and the day is a success.`);
  }

  return (
    <main className="page home">
      <Stage pose={pose}>
        <h1>{title}</h1>
        <p>{text}</p>
        {session
          ? <Link className="btn sun-btn big" to="/test">{t("Reprendre le test", "Resume test")}</Link>
          : main
            ? <button className="btn sun-btn big" disabled={busy} onClick={start}>{t(`Commencer ${size} question${size > 1 ? "s" : ""} ${main.short}`, `Start ${size} ${main.short} question${size > 1 ? "s" : ""}`)}</button>
            : <Link className="btn sun-btn big" to="/certifications">{t("Choisir une certification", "Choose a certification")}</Link>}
        {failed && <p role="alert">{t("Les questions n'ont pas pu être chargées. Vérifiez votre connexion, puis réessayez.", "Questions could not be loaded. Check your connection, then try again.")}</p>}
      </Stage>

      <section>
        <div className="row between">
          <h2>{t("Mes certifications", "My certifications")}</h2>
          <Link className="more" to="/certifications">{t("Tout voir", "See all")}<Icon name="next" /></Link>
        </div>
        {mine.length
          ? <ul className="cert-list">{mine.map((c) => <CertRow key={c.id} cert={c} />)}</ul>
          : <p className="muted">{t("Vous ne suivez aucune certification pour l'instant.", "You are not following any certification yet.")}</p>}
      </section>

      {main && <NextBadge cert={main} />}

      <div className="columns">
        <div className="panel"><GoalSheet /></div>
        <QuestionOfTheDay certs={mine} />
      </div>
    </main>
  );
}

/** La même question toute la journée, prise dans une des certifications suivies */
function QuestionOfTheDay({ certs }: { certs: Cert[] }) {
  const { daily } = useStore();
  const today = dayKey();
  const seed = Math.floor(Date.parse(today) / 86_400_000);
  const cert = (daily?.date === today && certById(daily.cert)) || certs[seed % (certs.length || 1)] || certById("secplus")!;
  const { bank } = useBank(cert);
  return <section className="panel">{bank && <Daily key={cert.id} cert={cert} bank={bank} seed={seed} />}</section>;
}

function Daily({ cert, bank, seed }: { cert: Cert; bank: Bank; seed: number }) {
  const t = useT();
  const { daily, contentLang } = useStore();
  const today = dayKey();
  const pool = bank.questions.filter((q) => !q.context && !q.audio && !q.scenario);
  const saved = daily?.date === today ? daily : null;
  const q = pool.find((x) => x.id === saved?.id) ?? pool[(seed * 7) % pool.length];
  const order = q.a.map((_, i) => (i + seed) % q.a.length);
  const answer = saved && saved.id === q.id ? saved.answer : null;
  return <>
    <h2>{t("Question du jour", "Question of the day")}</h2>
    <p className="muted">{cert.name}</p>
    <h3 className="stem" lang={cert.content === "both" ? contentLang : cert.content}><Rich text={q.q} /></h3>
    <Options q={q} order={order} answer={answer} reveal={answer !== null} onPick={(a) => {
      setState({ daily: { date: today, cert: cert.id, id: q.id, answer: a } });
      record(cert.id, [{ id: q.id, ok: a === 0, d: q.d }]);
    }} />
    <div aria-live="polite">{answer !== null && <Explanation q={q} order={order} answer={answer} points={bank.sheets[q.d]?.flatMap((x) => x.points)} />}</div>
  </>;
}
