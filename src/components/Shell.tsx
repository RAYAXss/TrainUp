import type { ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { certById } from "../catalog.ts";
import { countFor, masteredCount, setState, streak, useStore, useT } from "../lib/store.ts";
import { Badge } from "./Badge.tsx";
import { Celebrate } from "./Celebrate.tsx";
import { CatHead } from "./Cat.tsx";
import { Icon, type IconName } from "./Icon.tsx";
import { pct } from "./ui.tsx";

export function Shell({ children }: { children: ReactNode }) {
  const t = useT();
  const s = useStore();
  const { pathname } = useLocation();
  const days = streak(s);
  const dark = document.documentElement.dataset.theme === "dark";
  const tabs: [string, IconName, string][] = [
    ["/", "home", t("Accueil", "Home")],
    ["/certifications", "certs", t("Certifications", "Certifications")],
    ["/badges", "badge", t("Badges", "Badges")],
    ["/progress", "progress", t("Progrès", "Progress")],
    ["/settings", "settings", t("Réglages", "Settings")],
  ];
  // Une page certification appartient à l'onglet Certifications
  const isActive = (to: string) => pathname === to || (to === "/certifications" && pathname.startsWith("/c/"));
  const legal = /^\/(terms|privacy|legal)$/.test(pathname);
  const parent = pathname.startsWith("/c/") ? tabs[1] : legal ? tabs[4] : null;
  const mine = s.targets.map(certById).filter((c) => c !== undefined);

  const nav = (className: string, items = tabs) => (
    <nav className={className} aria-label={t("Navigation principale", "Main navigation")}>
      {items.map(([to, icon, name]) => (
        <Link key={to} to={to} aria-current={isActive(to) ? "page" : undefined} title={name}><Icon name={icon} /><span>{name}</span></Link>
      ))}
    </nav>
  );

  return (
    <div className="shell">
      <a className="skip" href="#content">{t("Aller au contenu", "Skip to content")}</a>
      <aside className="sidebar">
        <Link to="/" className="logo" aria-label={t("TrainUp, accueil", "TrainUp, home")}><CatHead /><span>TrainUp</span></Link>
        {nav("side-nav")}
        {mine.length > 0 && (
          <div className="side-certs">
            <h2>{t("Mes certifications", "My certifications")}</h2>
            <ul>
              {mine.slice(0, 5).map((c) => (
                <li key={c.id}><NavLink to={`/c/${c.id}`} title={c.name}><Badge cert={c} /><span>{c.name}</span><small>{pct(masteredCount(s, c), countFor(c))} %</small></NavLink></li>
              ))}
            </ul>
          </div>
        )}
        <div className="side-end">
          <button onClick={() => setState({ theme: dark ? "light" : "dark" })}>{dark ? t("Thème clair", "Light theme") : t("Thème sombre", "Dark theme")}</button>
          <button className="lang" lang={s.lang === "fr" ? "en" : "fr"} onClick={() => setState({ lang: s.lang === "fr" ? "en" : "fr" })}
            aria-label={s.lang === "fr" ? "Switch interface to English" : "Passer l'interface en français"}>{s.lang === "fr" ? "EN" : "FR"}</button>
        </div>
      </aside>

      <header className="appbar">
        {parent
          ? <Link to={parent[0]} className="up"><Icon name="back" />{parent[2]}</Link>
          : <><Link to="/" className="logo" aria-label={t("TrainUp, accueil", "TrainUp, home")}><CatHead /><span>TrainUp</span></Link>
            <span className="appbar-end">{days > 0 && <Link to="/progress" className="streak on" aria-label={t(`Série de ${days} jours`, `${days}-day streak`)}><Icon name="flame" fill />{days}</Link>}
              <Link to="/settings" className="icon-btn" aria-current={pathname === "/settings" ? "page" : undefined} aria-label={tabs[4][2]}><Icon name="settings" /></Link></span></>}
      </header>

      <div className="content" id="content" tabIndex={-1}>
        {children}
        <footer>
          <p>{t(
            "TrainUp est un outil d'entraînement indépendant, sans lien avec les organismes de certification. Les questions sont originales et ne proviennent d'aucun examen réel. Les marques appartiennent à leurs propriétaires.",
            "TrainUp is an independent practice tool, not affiliated with any certification body. Questions are original and do not come from any real exam. Trademarks belong to their owners.")}</p>
          <ul>
            <li><Link to="/terms">{t("Conditions d'utilisation", "Terms of use")}</Link></li>
            <li><Link to="/privacy">{t("Vos données", "Your data")}</Link></li>
            <li><Link to="/legal">{t("Mentions légales", "Legal notice")}</Link></li>
          </ul>
        </footer>
      </div>
      {/* « Certifs » : le mot entier déborde quand le texte du téléphone est agrandi */}
      {nav("tabbar", tabs.slice(0, 4).map(([to, icon, name]) => [to, icon, to === "/certifications" ? t("Certifs", "Certs") : name]))}
      <Celebrate />
    </div>
  );
}
