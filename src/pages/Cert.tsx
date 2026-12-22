import { useState } from "react";
import { Link, NavLink, useNavigate, useParams } from "react-router";
import { LEVELS, certById, type Cert, type Exam } from "../catalog.ts";
import counts from "../counts.json";
import { Badge } from "../components/Badge.tsx";
import { Icon } from "../components/Icon.tsx";
import { Blueprint, ContentLang, Rich, useTitle } from "../components/ui.tsx";
import { useBank } from "../lib/bank.ts";
import type { Bank } from "../lib/parse.ts";
import { mockQuestions, mockSize, shuffle, startSession } from "../lib/session.ts";
import { follow, masteryOf, unfollow, useStore, useT } from "../lib/store.ts";

type Tab = "train" | "sheets" | "vocabulary";
const COUNTS = counts as Record<string, number[]>;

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

function Detail({ cert, tab }: { cert: Cert; tab: Tab }) {
  const t = useT();
  const { bank, error } = useBank(cert);
  const [examId, setExam] = useState(cert.exams[0].id);
  const exam = cert.exams.find((e) => e.id === examId)!;
  const base = `/c/${cert.id}`;
  const f = cert.facts;
  const followed = useStore().targets.includes(cert.id);
  return (
    <main className="page cert">
      <Link to="/certifications" className="back">{t("Toutes les certifications", "All certifications")}</Link>
      <div className="cert-head">
        <Badge cert={cert} />
        <div className="cert-title">
          <h1>{cert.name}</h1>
          <p className="lead">{t(cert.desc)}</p>
          <button className="btn small follow" aria-pressed={followed} onClick={() => (followed ? unfollow : follow)(cert.id)}>
            <Icon name="star" fill={followed} />{followed ? t("Suivie", "Following") : t("Suivre", "Follow")}
          </button>
        </div>
        {cert.exams.length > 1 && (
          <div className="segmented" role="group" aria-label={t("Examen préparé", "Exam")}>
            {cert.exams.map((e) => <button key={e.id} aria-pressed={e.id === examId} onClick={() => setExam(e.id)}>{e.name}</button>)}
          </div>
        )}
      </div>

      <div className="cert-grid">
        <div className="cert-main">
          <nav className="tabs" aria-label={cert.name}>
            <NavLink to={base} end>{t("S'entraîner", "Practice")}</NavLink>
            <NavLink to={`${base}/sheets`}>{t("Fiches", "Study sheets")}</NavLink>
            <NavLink to={`${base}/vocabulary`}>{t("Vocabulaire", "Vocabulary")}</NavLink>
          </nav>
          {error && <p className="notice">{t("Les questions n'ont pas pu être chargées. Vérifiez votre connexion, puis rechargez la page.", "Questions could not be loaded. Check your connection, then reload the page.")}</p>}
          {!bank && !error && <p className="muted" aria-busy="true">{t("Chargement des questions", "Loading questions")}</p>}
          {bank && tab === "train" && <Train cert={cert} exam={exam} bank={bank} />}
          {bank && tab === "sheets" && <Sheets cert={cert} exam={exam} bank={bank} />}
          {bank && tab === "vocabulary" && <Vocabulary bank={bank} cert={cert} />}
        </div>

        <aside className="facts">
          <h2>{t("L'examen officiel", "The official exam")}</h2>
          {cert.notice && <p className="notice">{t(cert.notice)}</p>}
          <dl>
            <dt>{t("Organisme", "Body")}</dt><dd>{cert.org}</dd>
            <dt>{t("Version", "Version")}</dt><dd>{t(f.version)}</dd>
            <dt>{t("Format", "Format")}</dt><dd>{t(f.format)}{exam.format && <>. {t(exam.format)}</>}</dd>
            <dt>{t("Réussite", "Pass mark")}</dt><dd>{t(f.pass)}</dd>
            <dt>{t("Prix", "Price")}</dt><dd>{t(f.price)}</dd>
            <dt>{t("Validité", "Validity")}</dt><dd>{t(f.validity)}</dd>
            <dt>{t("Niveau", "Level")}</dt><dd>{t(LEVELS[cert.level])}</dd>
            <dt>{t("Pour qui", "Who for")}</dt><dd>{t(cert.jobs)}</dd>
          </dl>
          <p className="muted">{t("Informations relevées en décembre 2026. Confirmez le prix et la version sur le ", "Collected in December 2026. Confirm price and version on the ")}
            <a href={cert.link} target="_blank" rel="noreferrer">{t("site officiel", "official site")}</a>.</p>
        </aside>
      </div>
    </main>
  );
}

function Train({ cert, exam, bank }: { cert: Cert; exam: Exam; bank: Bank }) {
  const t = useT();
  const s = useStore();
  const go = useNavigate();
  const ds = Object.keys(exam.weights).map(Number);
  const pool = bank.questions.filter((q) => ds.includes(q.d));
  const last = s.last[cert.id] ?? {};
  const wrong = pool.filter((q) => last[q.id]?.[0] === 0);
  const fresh = pool.filter((q) => !last[q.id]);
  const scen = pool.filter((q) => q.scenario);
  const n = mockSize(exam, (d) => COUNTS[cert.id][d]);
  const minutes = Math.round(n * exam.pace);
  const fill = masteryOf(s, cert);
  const sum = ds.reduce((a, d) => a + exam.weights[d], 0);
  const active = s.session && !s.session.finished;

  const start = (mode: "practice" | "exam", list: typeof pool) => {
    if (active && !confirm(t("Un test est déjà en cours. Le remplacer par celui-ci ?", "A test is already in progress. Replace it with this one?"))) return;
    startSession(cert, exam, bank, mode, list);
    go("/test");
  };

  return (
    <div className="stack">
      {cert.content === "both" && <ContentLang />}
      <section className="launch">
        <div>
          <h2>{t("Examen blanc", "Mock exam")}</h2>
          <p>{t(`${n} questions en ${minutes} minutes, réparties entre les domaines du programme. La correction arrive à la fin.`, `${n} questions in ${minutes} minutes, spread across the outline's domains. Answers come at the end.`)}</p>
        </div>
        <button className="btn primary big" onClick={() => start("exam", mockQuestions(exam, bank))}>{t("Commencer l'examen blanc", "Start mock exam")}</button>
      </section>
      <section>
        <h2>{t("Entraînement libre", "Free practice")}</h2>
        <p>{t("Chaque réponse est corrigée et expliquée tout de suite, sans chronomètre.", "Each answer is marked and explained straight away, with no timer.")}</p>
        <div className="row">
          <button className="btn" onClick={() => start("practice", shuffle(pool))}>{t(`Toutes les questions (${pool.length})`, `All questions (${pool.length})`)}</button>
          {fresh.length > 0 && fresh.length < pool.length && <button className="btn" onClick={() => start("practice", shuffle(fresh))}>{t(`Jamais vues (${fresh.length})`, `Never seen (${fresh.length})`)}</button>}
          {wrong.length > 0 && <button className="btn" onClick={() => start("practice", shuffle(wrong))}>{t(`Mes erreurs (${wrong.length})`, `My mistakes (${wrong.length})`)}</button>}
          {scen.length > 0 && <button className="btn" onClick={() => start("practice", shuffle(scen))}>{t(`Études de cas (${scen.length})`, `Case studies (${scen.length})`)}</button>}
        </div>
      </section>
      <section>
        <h2>{t("Par domaine", "By domain")}</h2>
        <Blueprint tall cert={cert} weights={exam.weights} fill={fill} label={t("Maîtrise par domaine", "Mastery by domain")} />
        <ul className="domains">
          {ds.map((d) => (
            <li key={d}>
              <span className="weight">{cert.officialWeights && `${Math.round((exam.weights[d] / sum) * 100)} %`}</span>
              <span>{t(cert.domains[d].name)}<span className="muted"> {t(`${Math.round(fill[d] * COUNTS[cert.id][d])} sur ${COUNTS[cert.id][d]} maîtrisées`, `${Math.round(fill[d] * COUNTS[cert.id][d])} of ${COUNTS[cert.id][d]} mastered`)}</span></span>
              <button className="btn small" onClick={() => start("practice", shuffle(pool.filter((q) => q.d === d)))}
                aria-label={t(`Réviser : ${cert.domains[d].name.fr}`, `Practise: ${cert.domains[d].name.en}`)}>{t("Réviser", "Practise")}</button>
            </li>
          ))}
        </ul>
        {!cert.officialWeights && <p className="muted">{t("La largeur des segments suit la répartition de nos examens blancs, faute de pondération officielle détaillée.", "Segment widths follow our mock exams, as no detailed official weighting is available.")}</p>}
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
