import { useMemo, useState } from "react";
import { Link } from "react-router";
import { CERTS, LEVELS, TRACKS, certById, type Cert, type TrackId } from "../catalog.ts";
import { Blueprint, Explanation, Options, Rich, pct, useTitle } from "../components/ui.tsx";
import type { Question } from "../lib/parse.ts";
import { TOTAL, countFor, masteredCount, masteryOf, useStore, useT } from "../lib/store.ts";

const SAMPLE: Question = {
  id: "sample", d: 0, q: "How many usable host addresses are available in a /27 IPv4 subnet?",
  a: ["30", "32", "14", "62"],
  why: "A /27 leaves 5 host bits: 2^5 = 32 addresses, minus the network and broadcast addresses.",
};
const SAMPLE_ORDER = [2, 1, 0, 3];

function Sample() {
  const t = useT();
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <section className="sample" aria-label={t("Question d'exemple", "Sample question")}>
      <p className="muted">{t("Essayez : une question du CCNA", "Try it: a CCNA question")}</p>
      <h2 className="stem" lang="en"><Rich text={SAMPLE.q} /></h2>
      <Options q={SAMPLE} order={SAMPLE_ORDER} answer={answer} reveal={answer !== null} onPick={setAnswer} />
      <div aria-live="polite">
        {answer !== null && <>
          <Explanation q={SAMPLE} order={SAMPLE_ORDER} />
          <Link className="btn primary" to="/c/ccna">{t("Continuer avec le CCNA", "Continue with CCNA")}</Link>
        </>}
      </div>
    </section>
  );
}

function CertRow({ cert }: { cert: Cert }) {
  const t = useT();
  const s = useStore();
  const n = countFor(cert);
  const done = masteredCount(s, cert);
  const best = s.history.filter((h) => h.cert === cert.id).reduce((m, h) => Math.max(m, pct(h.ok, h.n)), -1);
  const fill = masteryOf(s, cert);
  return (
    <li>
      <Link to={`/c/${cert.id}`} className="cert-row">
        <span className="cert-name"><b>{cert.name}</b><span className="muted">{cert.org}</span></span>
        <span className="cert-desc">{t(cert.desc)}</span>
        <span className="cert-side">
          <Blueprint cert={cert} fill={fill} weights={allWeights(cert)}
            label={t(`${cert.domains.length} domaines, ${done} questions maîtrisées sur ${n}`, `${cert.domains.length} domains, ${done} of ${n} questions mastered`)} />
          <span className="cert-meta">
            <span>{t(LEVELS[cert.level])}</span>
            <span>{done ? t(`${done} sur ${n} maîtrisées`, `${done} of ${n} mastered`) : t(`${n} questions`, `${n} questions`)}</span>
            {best >= 0 && <span>{t(`Meilleur score ${best} %`, `Best score ${best}%`)}</span>}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Tous les domaines de la certification, y compris répartis sur plusieurs examens */
export const allWeights = (cert: Cert) =>
  Object.fromEntries(cert.domains.map((_, d) => [d, Math.max(...cert.exams.map((e) => e.weights[d] ?? 0))]));

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Home() {
  const t = useT();
  const { session } = useStore();
  const [track, setTrack] = useState<TrackId | "all">("all");
  const [query, setQuery] = useState("");
  useTitle(t("Tests d'entraînement aux certifications", "Certification practice tests"));

  const found = useMemo(() => {
    const words = norm(query).split(/\s+/).filter(Boolean);
    return CERTS.filter((c) => {
      if (track !== "all" && c.track !== track) return false;
      const text = norm([c.name, c.org, c.desc.fr, c.desc.en, c.jobs.fr, c.jobs.en].join(" "));
      return words.every((w) => text.includes(w));
    });
  }, [track, query]);

  const active = session && !session.finished ? certById(session.cert) : undefined;

  return (
    <main>
      <div className="wrap hero">
        <div>
          <h1>{t("Entraînez-vous en anglais, avant le jour de l'examen", "Practise in English, before exam day")}</h1>
          <p className="lead">{t(
            `${TOTAL} questions corrigées et expliquées pour ${CERTS.length} certifications, avec des examens blancs chronométrés, des fiches et le vocabulaire à connaître.`,
            `${TOTAL} explained questions for ${CERTS.length} certifications, with timed mock exams, study sheets and the vocabulary you need.`)}</p>
          {active && session && (
            <p className="resume">
              <span>{t(`Test en cours : ${active.name}, question ${session.index + 1} sur ${session.items.length}`, `Test in progress: ${active.name}, question ${session.index + 1} of ${session.items.length}`)}</span>
              <Link className="btn primary" to="/test">{t("Reprendre le test", "Resume test")}</Link>
            </p>
          )}
        </div>
        <Sample />
      </div>

      <div className="wrap" id="catalogue">
        <div className="filters">
          <h2>{t("Choisissez votre certification", "Choose your certification")}</h2>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Rechercher un nom ou un métier", "Search a name or a job")} aria-label={t("Rechercher une certification", "Search certifications")} />
          <div className="chips" role="group" aria-label={t("Domaine", "Field")}>
            <button aria-pressed={track === "all"} onClick={() => setTrack("all")}>{t("Toutes", "All")}</button>
            {TRACKS.map((k) => <button key={k.id} aria-pressed={track === k.id} onClick={() => setTrack(k.id)}>{t(k.name)}</button>)}
          </div>
        </div>
        {TRACKS.map((k) => {
          const list = found.filter((c) => c.track === k.id);
          return list.length > 0 && (
            <section key={k.id} className="track">
              <h3>{t(k.name)}</h3>
              <ul>{list.map((c) => <CertRow key={c.id} cert={c} />)}</ul>
            </section>
          );
        })}
        {!found.length && (
          <div className="empty">
            <p>{t(`Aucune certification ne correspond à « ${query} ».`, `No certification matches "${query}".`)}</p>
            <button className="btn" onClick={() => { setQuery(""); setTrack("all"); }}>{t("Afficher toutes les certifications", "Show all certifications")}</button>
          </div>
        )}
        <p className="muted legend">{t(
          "Chaque barre représente le programme de l'examen : un segment par domaine, large comme son poids. Elle se remplit avec les questions que vous maîtrisez.",
          "Each bar shows the exam outline: one segment per domain, as wide as its weight. It fills with the questions you have mastered.")}</p>
      </div>
    </main>
  );
}
