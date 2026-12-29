import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/atkinson-hyperlegible-mono";
import "./styles.css";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from "react-router";
import { checkAwards } from "./lib/awards.ts";
import { applyTheme, useT } from "./lib/store.ts";
import { Shell } from "./components/Shell.tsx";
import { Stage } from "./components/Stage.tsx";
import { useTitle } from "./components/ui.tsx";
import { Home } from "./pages/Home.tsx";
import { Catalog } from "./pages/Catalog.tsx";
import { CertPage } from "./pages/Cert.tsx";
import { Run } from "./pages/Run.tsx";
import { Badges } from "./pages/Badges.tsx";
import { Progress } from "./pages/Progress.tsx";
import { Settings } from "./pages/Settings.tsx";
import { Legal } from "./pages/Legal.tsx";

applyTheme();
// Progrès d'une version précédente : les badges déjà mérités sont ajoutés sans bruit
checkAwards(true);

function NotFound() {
  const t = useT();
  useTitle(t("Page introuvable", "Page not found"));
  return (
    <main className="page">
      <Stage pose="oops">
        <h1>{t("Cette page n'existe pas", "This page does not exist")}</h1>
        <p>{t("Ginger a cherché partout, même sous le canapé.", "Ginger looked everywhere, even under the sofa.")}</p>
        <Link className="btn sun-btn" to="/">{t("Revenir à l'accueil", "Back to home")}</Link>
      </Stage>
    </main>
  );
}

function App() {
  const { pathname } = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return (
    <Routes>
      <Route path="/test" element={<Run />} />
      <Route element={<Shell><Outlet /></Shell>}>
        <Route path="/" element={<Home />} />
        <Route path="/certifications" element={<Catalog />} />
        <Route path="/badges" element={<Badges />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/terms" element={<Legal doc="terms" />} />
        <Route path="/privacy" element={<Legal doc="privacy" />} />
        <Route path="/legal" element={<Legal doc="legal" />} />
        <Route path="/c/:id" element={<CertPage tab="train" />} />
        <Route path="/c/:id/progress" element={<CertPage tab="progress" />} />
        <Route path="/c/:id/sheets" element={<CertPage tab="sheets" />} />
        <Route path="/c/:id/vocabulary" element={<CertPage tab="vocabulary" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>,
);

// Hors connexion et installation : seulement sur le site construit
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => { /* le site fonctionne sans */ }); });
}
