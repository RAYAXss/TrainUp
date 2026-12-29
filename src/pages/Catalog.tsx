import { useMemo, useState } from "react";
import { Link } from "react-router";
import { CERTS, LEVELS, TRACKS, type Cert, type TrackId } from "../catalog.ts";
import { Badge } from "../components/Badge.tsx";
import { Cat } from "../components/Cat.tsx";
import { Blueprint, allWeights, useTitle } from "../components/ui.tsx";
import { themeId } from "../lib/awards.ts";
import { TOTAL, bestScore, countFor, masteredCount, masteryOf, useStore, useT } from "../lib/store.ts";

export function CertRow({ cert, desc }: { cert: Cert; desc?: boolean }) {
  const t = useT();
  const s = useStore();
  const n = countFor(cert);
  const done = masteredCount(s, cert);
  const best = bestScore(s, cert.id);
  const won = cert.domains.filter((_, d) => themeId(cert.id, d) in s.awards).length;
  return (
    <li>
      <Link to={`/c/${cert.id}`} className="cert-row">
        <Badge cert={cert} />
        <span className="cert-text">
          <b>{cert.name}</b>
          {desc && <span className="cert-desc">{t(cert.desc)}</span>}
          <span className="cert-meta">
            {!done && <span>{t(LEVELS[cert.level])}</span>}
            <span>{done ? t(`${done} sur ${n} maîtrisées`, `${done} of ${n} mastered`) : t(`${n} questions`, `${n} questions`)}</span>
            {won > 0 && <span>{t(`${won} badge${won > 1 ? "s" : ""} sur ${cert.domains.length}`, `${won} of ${cert.domains.length} badges`)}</span>}
            {best >= 0 && <span>{t(`Meilleur score ${best} %`, `Best score ${best}%`)}</span>}
          </span>
          <Blueprint cert={cert} fill={masteryOf(s, cert)} weights={allWeights(cert)}
            label={t(`${cert.domains.length} domaines, ${done} questions maîtrisées sur ${n}`, `${cert.domains.length} domains, ${done} of ${n} questions mastered`)} />
        </span>
      </Link>
    </li>
  );
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Catalog() {
  const t = useT();
  const [track, setTrack] = useState<TrackId | "all">("all");
  const [query, setQuery] = useState("");
  useTitle(t("Certifications", "Certifications"));

  const found = useMemo(() => {
    const words = norm(query).split(/\s+/).filter(Boolean);
    return CERTS.filter((c) => {
      if (track !== "all" && c.track !== track) return false;
      const text = norm([c.name, c.org, c.desc.fr, c.desc.en, c.jobs.fr, c.jobs.en].join(" "));
      return words.every((w) => text.includes(w));
    });
  }, [track, query]);

  return (
    <main className="page">
      <h1>{t("Certifications", "Certifications")}</h1>
      <p className="lead">{t(`${CERTS.length} certifications, ${TOTAL} questions corrigées et expliquées.`, `${CERTS.length} certifications, ${TOTAL} explained questions.`)}</p>
      <div className="filters">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} enterKeyHint="search"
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
            <h2>{t(k.name)}</h2>
            <ul className="cert-list">{list.map((c) => <CertRow key={c.id} cert={c} desc />)}</ul>
          </section>
        );
      })}
      {!found.length && (
        <div className="empty">
          <Cat pose="oops" />
          <p>{query ? t(`Aucune certification ne correspond à « ${query} ».`, `No certification matches "${query}".`) : t("Aucune certification ici.", "No certification here.")}</p>
          <button className="btn" onClick={() => { setQuery(""); setTrack("all"); }}>{t("Afficher toutes les certifications", "Show all certifications")}</button>
        </div>
      )}
      <p className="muted legend">{t(
        "Chaque barre représente le programme de l'examen : un segment par domaine, large comme son poids. Elle se remplit avec les questions que vous maîtrisez. Le sceau est cerclé d'or quand vous réussissez un examen blanc, et tout en or avec le badge premium.",
        "Each bar shows the exam outline: one segment per domain, as wide as its weight. It fills with the questions you have mastered. The seal gets a gold ring when you pass a mock exam, and turns all gold with the premium badge.")}</p>
    </main>
  );
}
