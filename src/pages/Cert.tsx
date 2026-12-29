import { useState } from "react";
import { Link, NavLink, useNavigate, useParams } from "react-router";
import { LEVELS, certById, type Cert, type Exam } from "../catalog.ts";
import { Badge, PremiumBadge, ThemeBadge } from "../components/Badge.tsx";
import { Cat } from "../components/Cat.tsx";
import { Icon } from "../components/Icon.tsx";
import { ThemeList, nextTheme } from "../components/NextBadge.tsx";
import { ScoreChart } from "../components/ScoreChart.tsx";
import { ContentLang, Rich, pct, useTitle } from "../components/ui.tsx";
import { PREMIUM_DAYS, PREMIUM_SCORE, examDomains, pathOf } from "../lib/awards.ts";
import { useBank } from "../lib/bank.ts";
import type { Bank } from "../lib/parse.ts";
import { dailyQuestions, mockQuestions, mockSize, shuffle, startSession } from "../lib/session.ts";
import { countFor, countIn, follow, unfollow, useStore, useT } from "../lib/store.ts";

type Tab = "train" | "progress" | "sheets" | "vocabulary";

export function CertPage({ tab }: { tab: Tab }) {
  const t = useT();
  const { id } = useParams();
  const cert = certById(id);
  useTitle(cert?.name ?? "");
  if (!cert) return (
    <main className="page">
      <h1>{t("Certification introuvable", "Certification not found")}</h1>
      <p><Link to="/certifications">{t("Voir toutes les certifications", "See all certifications")}</Link></p>
    </main>
  );
  return <Detail key={cert.id} cert={cert} tab={tab} />;
}

/** Dernier examen choisi par certification, pour le garder d'un onglet à l'autre */
const chosen = new Map<string, string>();

function Detail({ cert, tab }: { cert: Cert; tab: Tab }) {
  const t = useT();
  const s = useStore();
  const { bank, error } = useBank(cert);
  const [examId, pickExam] = useState(chosen.get(cert.id) ?? s.history.find((h) => h.cert === cert.id)?.exam ?? cert.exams[0].id);
  const setExam = (id: string) => { chosen.set(cert.id, id); pickExam(id); };
  const exam = cert.exams.find((e) => e.id === examId) ?? cert.exams[0];
  const base = `/c/${cert.id}`;
  const f = cert.facts;
  const followed = s.targets.includes(cert.id);
  return (
    <main className="page cert">
      <Link to="/certifications" className="back">{t("Toutes les certifications", "All certifications")}</Link>
      <div className="cert-head">
        <Badge cert={cert} />
        <div className="cert-title">
          <h1>{cert.name}</h1>
          <p className="muted">{cert.org}, {t(LEVELS[cert.level]).toLowerCase()}, {t(`${countFor(cert)} questions`, `${countFor(cert)} questions`)}</p>
        </div>
        <button className="btn small follow" aria-pressed={followed} onClick={() => (followed ? unfollow : follow)(cert.id)}>
          <Icon name="star" fill={followed} /><span>{followed ? t("Suivie", "Following") : t("Suivre", "Follow")}</span>
        </button>
      </div>
      <p className="lead">{t(cert.desc)}</p>
      {cert.exams.length > 1 && (
        <div className="segmented exams" role="group" aria-label={t("Examen préparé", "Exam")}>
          {cert.exams.map((e) => <button key={e.id} aria-pressed={e.id === exam.id} onClick={() => setExam(e.id)}>{e.name}</button>)}
        </div>
      )}

      <nav className="tabs" aria-label={cert.name}>
        <NavLink to={base} end>{t("Parcours", "Path")}</NavLink>
        <NavLink to={`${base}/progress`}>{t("Stats", "Stats")}</NavLink>
        <NavLink to={`${base}/sheets`}>{t("Fiches", "Sheets")}</NavLink>
        <NavLink to={`${base}/vocabulary`}>{t("Vocabulaire", "Vocabulary")}</NavLink>
      </nav>
      <div className="cert-grid">
        <div className="cert-main">
          {error && <p className="notice">{t("Les questions n'ont pas pu être chargées. Vérifiez votre connexion, puis rechargez la page.", "Questions could not be loaded. Check your connection, then reload the page.")}</p>}
          {!bank && !error && <p className="muted" aria-busy="true">{t("Chargement des questions", "Loading questions")}</p>}
          {bank && tab === "train" && <Train key={exam.id} cert={cert} exam={exam} bank={bank} />}
          {bank && tab === "progress" && <Stats cert={cert} exam={exam} />}
          {bank && tab === "sheets" && <Sheets cert={cert} exam={exam} bank={bank} />}
          {bank && tab === "vocabulary" && <Vocabulary bank={bank} cert={cert} />}
        </div>

        <details className="facts" open={matchMedia("(min-width: 961px)").matches}>
          <summary><h2>{t("L'examen officiel", "The official exam")}</h2></summary>
          {cert.notice && <p className="notice">{t(cert.notice)}</p>}
          <dl>
            <dt>{t("Version", "Version")}</dt><dd>{t(f.version)}</dd>
            <dt>{t("Format", "Format")}</dt><dd>{t(f.format)}{exam.format && <>. {t(exam.format)}</>}</dd>
            <dt>{t("Réussite", "Pass mark")}</dt><dd>{t(f.pass)}</dd>
            <dt>{t("Prix", "Price")}</dt><dd>{t(f.price)}</dd>
            <dt>{t("Validité", "Validity")}</dt><dd>{t(f.validity)}</dd>
            <dt>{t("Pour qui", "Who for")}</dt><dd>{t(cert.jobs)}</dd>
          </dl>
          <p className="muted">{t("Informations relevées en décembre 2026. Confirmez le prix et la version sur le ", "Collected in December 2026. Confirm price and version on the ")}
            <a href={cert.link} target="_blank" rel="noreferrer">{t("site officiel", "official site")}</a>.</p>
        </details>
      </div>
    </main>
  );
}

const SESSION = 10;

function Train({ cert, exam, bank }: { cert: Cert; exam: Exam; bank: Bank }) {
  const t = useT();
  const s = useStore();
  const go = useNavigate();
  const ds = examDomains(exam);
  const pool = bank.questions.filter((q) => ds.includes(q.d));
  const last = s.last[cert.id] ?? {};
  const wrong = pool.filter((q) => last[q.id]?.[0] === 0);
  const fresh = pool.filter((q) => !last[q.id]);
  const scen = pool.filter((q) => q.scenario);
  const n = mockSize(exam, (d) => countIn(cert, d));
  const minutes = Math.round(n * exam.pace);
  const sum = ds.reduce((a, d) => a + exam.weights[d], 0);
  const p = pathOf(s, cert, exam);
  const next = nextTheme(p);
  const active = s.session && !s.session.finished ? s.session : null;

  const start = (mode: "practice" | "exam", list: typeof pool) => {
    if (active && !confirm(t("Un test est déjà en cours. Le remplacer par celui-ci ?", "A test is already in progress. Replace it with this one?"))) return;
    startSession(cert, exam, bank, mode, list);
    go("/test");
  };
  const startMock = () => start("exam", mockQuestions(exam, bank));
  // Une seule action principale : le thème suivant, puis l'examen blanc
  const examFirst = !next;
  const stepHead = (num: number, done: boolean, title: string, count: string) => (
    <div className="step-head"><span className={done ? "bubble good" : "bubble"} aria-hidden="true">{done ? "✓" : num}</span><h2>{title}</h2><span className={done ? "earned-text" : "muted"}>{count}</span></div>
  );
  const advice = p.premium ? t("Vous êtes prêt. Gardez le rythme jusqu'au jour J avec un examen blanc de temps en temps.", "You are ready. Keep in shape until the big day with a mock exam now and then.")
    : !Object.keys(last).length ? t("On commence par 10 questions pour voir où vous en êtes.", "Let's start with 10 questions to see where you stand.")
      : next ? t(`Prochain badge : ${cert.domains[next.d].name.fr}, encore ${next.need - next.done} à maîtriser.`, `Next badge: ${cert.domains[next.d].name.en}, ${next.need - next.done} more to master.`)
        : t(`Tous les thèmes sont acquis. Il reste l'examen blanc à ${PREMIUM_SCORE} %, sur ${PREMIUM_DAYS} jours différents.`, `Every theme is done. What remains is a mock exam at ${PREMIUM_SCORE}%, on ${PREMIUM_DAYS} different days.`);

  return (
    <div className="stack">
      <section className="path-card">
        <PremiumBadge cert={cert} earned={p.premium} />
        <div>
          <h2>{p.premium ? t("Prêt pour l'examen", "Ready for the exam") : t(`${p.progress} % du parcours`, `${p.progress}% of the way`)}</h2>
          <div className="meter" role="img" aria-label={t(`${p.progress} % du parcours vers le badge premium`, `${p.progress}% of the way to the premium badge`)}><span style={{ width: `${p.progress}%` }} /></div>
          <p>{advice}</p>
        </div>
        {active?.cert === cert.id
          ? <Link className="btn sun-btn big" to="/test">{t("Reprendre le test en cours", "Resume current test")}</Link>
          : examFirst ? <button className="btn sun-btn big" onClick={startMock}>{t("Commencer un examen blanc", "Start a mock exam")}</button>
          : <button className="btn sun-btn big" onClick={() => start("practice", dailyQuestions(cert, bank, SESSION, exam))}>{t(`S'entraîner, ${SESSION} questions`, `Practise ${SESSION} questions`)}</button>}
      </section>

      <section className="step">
        {stepHead(1, p.premium || p.earned === p.themes.length, t("Gagner les badges de thème", "Earn the theme badges"), t(`${p.earned} sur ${p.themes.length}`, `${p.earned} of ${p.themes.length}`))}
        <p className="muted">{t("Touchez un thème pour vous entraîner. Le badge s'obtient avec 80 % de questions maîtrisées.", "Tap a theme to practise it. Master 80% of its questions to earn the badge.")}</p>
        <ThemeList cert={cert} domains={ds} weight={cert.officialWeights ? (d) => Math.round((exam.weights[d] / sum) * 100) : undefined} />
      </section>

      <section className="step">
        {stepHead(2, p.premium || p.days >= PREMIUM_DAYS, t("Réussir deux examens blancs", "Pass two mock exams"), t(`${p.days} sur ${PREMIUM_DAYS}`, `${p.days} of ${PREMIUM_DAYS}`))}
        <p className="muted">{t(`${n} questions en ${minutes} minutes, comme le jour J. Il faut ${PREMIUM_SCORE} %, sur deux jours différents.`, `${n} questions in ${minutes} minutes, like the real day. You need ${PREMIUM_SCORE}%, on two different days.`)}</p>
        <button className={examFirst ? "btn primary big" : "btn big"} onClick={startMock}>{t("Commencer un examen blanc", "Start a mock exam")}</button>
      </section>

      <section className="step">
        {stepHead(3, p.premium, t("Décrocher le badge premium", "Get the premium badge"), p.premium ? t("Obtenu", "Earned") : t("À venir", "To come"))}
        <p className="muted">{t("Il arrive tout seul quand les deux premières étapes sont terminées. Il veut dire : vous êtes prêt.", "It arrives by itself once the first two steps are done. It means: you are ready.")}</p>
      </section>

      <section>
        <h2>{t("Autres entraînements", "Other practice")}</h2>
        {cert.content === "both" && <p><ContentLang /></p>}
        <div className="row sets">
          {wrong.length > 0 && <button className="btn" onClick={() => start("practice", shuffle(wrong))}>{t(`Mes erreurs (${wrong.length})`, `My mistakes (${wrong.length})`)}</button>}
          {fresh.length > 0 && fresh.length < pool.length && <button className="btn" onClick={() => start("practice", shuffle(fresh))}>{t(`Jamais vues (${fresh.length})`, `Never seen (${fresh.length})`)}</button>}
          {scen.length > 0 && <button className="btn" onClick={() => start("practice", shuffle(scen))}>{t(`Études de cas (${scen.length})`, `Case studies (${scen.length})`)}</button>}
          <button className="btn" onClick={() => start("practice", shuffle(pool))}>{t(`Toutes les questions (${pool.length})`, `All questions (${pool.length})`)}</button>
        </div>
      </section>
    </div>
  );
}

function Stats({ cert, exam }: { cert: Cert; exam: Exam }) {
  const t = useT();
  const s = useStore();
  const p = pathOf(s, cert, exam);
  const ds = examDomains(exam);
  const seen = Object.values(s.last[cert.id] ?? {}).filter(([, d]) => ds.includes(d)).length;
  const total = countFor(cert, ds);
  const stats = s.stats[cert.id] ?? {};
  const [n, ok] = ds.reduce(([a, b], d) => [a + (stats[d]?.[0] ?? 0), b + (stats[d]?.[1] ?? 0)], [0, 0]);
  const mocks = s.history.filter((h) => h.cert === cert.id && h.exam === exam.id && h.n);
  const best = mocks.reduce((m, h) => Math.max(m, pct(h.ok, h.n)), 0);
  const timed = mocks.filter((h) => h.sec);
  const pace = timed.length ? Math.round(timed.reduce((a, h) => a + h.sec!, 0) / timed.reduce((a, h) => a + h.n, 0)) : 0;
  const date = new Intl.DateTimeFormat(s.lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short" });
  if (!seen && !mocks.length) return (
    <div className="empty">
      <Cat pose="think" />
      <p>{t("Pas encore de statistiques ici. Répondez à une première série et je vous dirai où vous en êtes, thème par thème.", "No statistics here yet. Answer a first set and I'll tell you where you stand, theme by theme.")}</p>
      <Link className="btn primary" to={`/c/${cert.id}`}>{t("Commencer le parcours", "Start the path")}</Link>
    </div>
  );
  const step = (done: boolean, text: string) => <li className={done ? "done" : undefined}><span className="bubble" aria-hidden="true">{done ? "✓" : ""}</span>{text}{done && <span className="sr"> {t("(fait)", "(done)")}</span>}</li>;
  return (
    <div className="stack">
      <section className="panel ready">
        <PremiumBadge cert={cert} earned={p.premium} />
        <div>
          <h2>{p.premium ? t("Badge premium obtenu", "Premium badge earned") : t(`${p.progress} % vers le badge premium`, `${p.progress}% to the premium badge`)}</h2>
          <div className="meter" aria-hidden="true"><span style={{ width: `${p.progress}%` }} /></div>
          <ul className="checklist">
            {step(p.premium || p.earned === p.themes.length, t(`Badges de thème : ${p.earned} sur ${p.themes.length}`, `Theme badges: ${p.earned} of ${p.themes.length}`))}
            {step(p.premium || p.days >= PREMIUM_DAYS, t(`Examens blancs à ${PREMIUM_SCORE} %, jours différents : ${p.days} sur ${PREMIUM_DAYS}`, `Mock exams at ${PREMIUM_SCORE}%, different days: ${p.days} of ${PREMIUM_DAYS}`))}
          </ul>
        </div>
      </section>

      <dl className="tiles">
        <div><dt>{t("Questions vues", "Questions seen")}</dt><dd>{Math.min(seen, total)}<small> / {total}</small></dd></div>
        <div><dt>{t("Réponses justes", "Correct answers")}</dt><dd>{n ? `${pct(ok, n)} %` : "–"}</dd></div>
        <div><dt>{t("Meilleur examen blanc", "Best mock exam")}</dt><dd>{mocks.length ? `${best} %` : "–"}</dd></div>
        <div><dt>{t("Temps par question", "Time per question")}</dt><dd>{pace ? `${pace} s` : "–"}</dd></div>
      </dl>

      {mocks.length > 0 && <section>
        <h2>{t("Examens blancs", "Mock exams")}</h2>
        <ScoreChart list={mocks} />
        <details><summary>{t("Voir le détail", "See details")}</summary>
          <table>
            <thead><tr><th>{t("Date", "Date")}</th><th className="num">{t("Réponses", "Answers")}</th><th className="num">{t("Score", "Score")}</th></tr></thead>
            <tbody>{mocks.map((h, i) => <tr key={i}><td>{date.format(new Date(h.date))}</td><td className="num">{h.ok} / {h.n}</td><td className="num">{pct(h.ok, h.n)} %</td></tr>)}</tbody>
          </table>
        </details>
      </section>}

      <section>
        <h2>{t("Thème par thème", "Theme by theme")}</h2>
        <p className="muted">{t("Maîtrisée : votre dernière réponse à la question était juste.", "Mastered: your latest answer to the question was correct.")}</p>
        <ul className="theme-stats">
          {p.themes.map((x) => {
            const [a, b] = stats[x.d] ?? [0, 0];
            return (
              <li key={x.d}>
                <ThemeBadge cert={cert} d={x.d} />
                <div>
                  <p><b>{t(cert.domains[x.d].name)}</b><span>{x.done} / {x.total}</span></p>
                  <div className="meter" aria-hidden="true"><span style={{ width: `${pct(x.done, x.total)}%` }} /></div>
                  {/* Les réponses d'une ancienne version comptent dans la maîtrise, sans détail */}
                  {(a > 0 || !x.done) && <p className="muted">{a ? t(`${pct(b, a)} % de réponses justes sur ${a}`, `${pct(b, a)}% correct out of ${a}`) : t("Pas encore travaillé", "Not practised yet")}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Sheets({ cert, exam, bank }: { cert: Cert; exam: Exam; bank: Bank }) {
  const t = useT();
  const lang = useStore().contentLang;
  const ds = Object.keys(exam.weights).map(Number);
  return (
    <div className="stack">
      {cert.content === "both" ? <ContentLang /> : cert.content === "en" &&
        <p className="muted">{t("Les fiches sont en anglais, comme l'examen. Les mots difficiles sont traduits dans l'onglet Vocabulaire.", "Sheets are in English, like the exam. Difficult words are translated in the Vocabulary tab.")}</p>}
      {ds.map((d) => (
        <section key={d} className="sheet" lang={cert.content === "both" ? lang : cert.content}>
          <h2>{cert.domains[d].name[cert.content === "both" ? lang : cert.content]}</h2>
          {bank.sheets[d].map((sec, i) => (
            <div key={i}>
              {sec.title && <h3>{sec.title}</h3>}
              <ul>{sec.points.map((p, j) => <li key={j}><Rich text={p} /></li>)}</ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function Vocabulary({ bank, cert }: { bank: Bank; cert: Cert }) {
  const t = useT();
  const [hidden, setHidden] = useState(false);
  const [shown, setShown] = useState<Set<number>>(new Set());
  const french = cert.content === "fr";
  return (
    <div className="stack">
      <div className="row between">
        <p>{french ? t("Les expressions utiles à l'examen, avec leur équivalent anglais.", "Useful exam expressions, with their English equivalent.") : t("Les mots anglais qui reviennent dans les questions, avec leur traduction.", "English words that keep coming up in questions, with their French translation.")}</p>
        <button className="btn small" aria-pressed={hidden} onClick={() => { setHidden(!hidden); setShown(new Set()); }}>
          {hidden ? t("Afficher les traductions", "Show translations") : t("Cacher les traductions", "Hide translations")}
        </button>
      </div>
      <dl className="glossary">
        {bank.glossary.map(([term, tr], i) => (
          <div key={term}>
            <dt lang={french ? "fr" : "en"}>{term}</dt>
            <dd lang={french ? "en" : "fr"}>{hidden && !shown.has(i)
              ? <button className="link" onClick={() => setShown(new Set(shown).add(i))}>{t("Révéler", "Reveal")}</button> : tr}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
