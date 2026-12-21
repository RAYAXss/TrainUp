import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/atkinson-hyperlegible-mono";
import "./styles.css";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from "react-router";
import { applyTheme, setState, useStore, useT, type Theme } from "./lib/store.ts";
import { Home } from "./pages/Home.tsx";
import { CertPage } from "./pages/Cert.tsx";
import { Run } from "./pages/Run.tsx";
import { Progress } from "./pages/Progress.tsx";
import { useTitle } from "./components/ui.tsx";

applyTheme();

function Header() {
  const t = useT();
  const { lang, theme } = useStore();
  return (
    <header className="top">
      <div className="wrap">
        <Link to="/" className="logo">
          <svg viewBox="0 0 34 20" aria-hidden="true"><circle cx="5" cy="15" r="3.6" /><circle cx="16" cy="10" r="3.6" /><circle cx="28" cy="6" r="5" className="on" /></svg>
          TrainUp
        </Link>
        <nav aria-label={t("Navigation principale", "Main navigation")}>
          <NavLink to="/" end>{t("Certifications", "Certifications")}</NavLink>
          <NavLink to="/progress">{t("Mes progrès", "My progress")}</NavLink>
        </nav>
        <div className="prefs">
          <label><span className="sr">{t("Thème", "Theme")}</span>
            <select value={theme} onChange={(e) => setState({ theme: e.target.value as Theme })}>
              <option value="system">{t("Thème auto", "Auto theme")}</option>
              <option value="light">{t("Clair", "Light")}</option>
              <option value="dark">{t("Sombre", "Dark")}</option>
            </select>
          </label>
          <button className="lang" lang={lang === "fr" ? "en" : "fr"} onClick={() => setState({ lang: lang === "fr" ? "en" : "fr" })}
            aria-label={lang === "fr" ? "Switch interface to English" : "Passer l'interface en français"}>
            {lang === "fr" ? "EN" : "FR"}
          </button>
        </div>
      </div>
    </header>
  );
}

function NotFound() {
  const t = useT();
  useTitle(t("Page introuvable", "Page not found"));
  return (
    <main className="wrap narrow">
      <h1>{t("Cette page n'existe pas", "This page does not exist")}</h1>
      <p><Link to="/">{t("Voir toutes les certifications", "See all certifications")}</Link></p>
    </main>
  );
}

function App() {
  const t = useT();
  const { pathname } = useLocation();
  const running = pathname.endsWith("/test");
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return (
    <>
      {!running && <Header />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/test" element={<Run />} />
        <Route path="/c/:id" element={<CertPage tab="train" />} />
        <Route path="/c/:id/sheets" element={<CertPage tab="sheets" />} />
        <Route path="/c/:id/vocabulary" element={<CertPage tab="vocabulary" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!running && (
        <footer className="wrap">
          <p>{t(
            "TrainUp est un outil d'entraînement indépendant, sans lien avec les organismes de certification. Les questions sont originales et ne proviennent d'aucun examen réel. Les marques appartiennent à leurs propriétaires.",
            "TrainUp is an independent practice tool, not affiliated with any certification body. Questions are original and do not come from any real exam. Trademarks belong to their owners.")}</p>
        </footer>
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>,
);
