import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { GoalPicker } from "../components/Goal.tsx";
import { Icon } from "../components/Icon.tsx";
import { ContentLang, useTitle } from "../components/ui.tsx";
import { checkAwards } from "../lib/awards.ts";
import { installed, isIos, useInstall } from "../lib/install.ts";
import { EMPTY, dayKey, exportData, importData, setState, useStore, useT } from "../lib/store.ts";

function Row({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return <div className="setting"><div><h3>{title}</h3>{help && <p className="muted">{help}</p>}</div>{children}</div>;
}

export function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, name]) => <button key={v} aria-pressed={v === value} onClick={() => onPick(v)}>{name}</button>)}
    </div>
  );
}

export function Settings() {
  const t = useT();
  const s = useStore();
  const install = useInstall();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  useTitle(t("Réglages", "Settings"));

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `trainup-${dayKey()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg(t("Sauvegarde téléchargée.", "Backup downloaded."));
  };
  const restore = async (f?: File) => {
    if (!f) return;
    if (!confirm(t("Remplacer vos progrès actuels par ceux de ce fichier ?", "Replace your current progress with this file?"))) return;
    const ok = importData(await f.text());
    if (ok) checkAwards(true);
    setMsg(ok ? t("Progrès importés.", "Progress imported.") : t("Ce fichier n'est pas une sauvegarde TrainUp. Choisissez un fichier trainup-….json.", "This file is not a TrainUp backup. Choose a trainup-….json file."));
  };

  return (
    <main className="page settings">
      <h1>{t("Réglages", "Settings")}</h1>

      <section>
        <h2>{t("Affichage", "Display")}</h2>
        <Row title={t("Thème", "Theme")}>
          <Choice label={t("Thème", "Theme")} value={s.theme} onPick={(theme) => setState({ theme })}
            options={[["system", t("Auto", "Auto")], ["light", t("Clair", "Light")], ["dark", t("Sombre", "Dark")]]} />
        </Row>
        <Row title={t("Langue de l'interface", "Interface language")}>
          <Choice label={t("Langue de l'interface", "Interface language")} value={s.lang} onPick={(lang) => setState({ lang })} options={[["fr", "Français"], ["en", "English"]]} />
        </Row>
      </section>

      <section>
        <h2>{t("Entraînement", "Practice")}</h2>
        <Row title={t("Objectif quotidien", "Daily goal")} help={t("Nombre de questions par jour", "Number of questions per day")}><GoalPicker /></Row>
        <Row title={t("Langue des questions ISO 27001", "ISO 27001 question language")} help={t("Les autres certifications suivent la langue de l'examen", "Other certifications follow the exam's language")}><ContentLang short /></Row>
      </section>

      <section>
        <h2>{t("Application", "App")}</h2>
        <Row title={t("Installer TrainUp", "Install TrainUp")} help={installed() ? t("TrainUp est installé sur cet appareil.", "TrainUp is installed on this device.")
          : install ? t("Une icône sur votre écran d'accueil, et vos révisions même hors connexion.", "An icon on your home screen, and practice even offline.")
          : isIos ? t("Dans Safari, touchez Partager, puis « Sur l'écran d'accueil ».", "In Safari, tap Share, then \"Add to Home Screen\".")
          : t("Ouvrez le menu de votre navigateur, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».", "Open your browser menu, then \"Install app\" or \"Add to Home screen\".")}>
          {install && !installed() && <button className="btn primary" onClick={install}>{t("Installer", "Install")}</button>}
        </Row>
      </section>

      <section>
        <h2>{t("Vos données", "Your data")}</h2>
        <Row title={t("Sauvegarder", "Back up")} help={t("Un fichier à garder, ou à importer sur un autre appareil", "A file to keep, or to import on another device")}>
          <div className="row">
            <button className="btn" onClick={download}>{t("Exporter", "Export")}</button>
            <button className="btn" onClick={() => file.current?.click()}>{t("Importer", "Import")}</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        </Row>
        <Row title={t("Tout effacer", "Erase everything")} help={t("Progrès, scores, badges, série et certifications suivies", "Progress, scores, badges, streak and followed certifications")}>
          <button className="btn danger" onClick={() => {
            if (!confirm(t("Effacer tous vos progrès et vos scores ? Cette action est définitive.", "Erase all your progress and scores? This cannot be undone."))) return;
            setState(EMPTY); setMsg(t("Vos données ont été effacées.", "Your data has been erased."));
          }}>{t("Effacer mes données", "Erase my data")}</button>
        </Row>
        <p role="status" className="status">{msg}</p>
      </section>

      <section>
        <h2>{t("Informations légales", "Legal information")}</h2>
        <ul className="links">
          {([["/terms", t("Conditions d'utilisation", "Terms of use")], ["/privacy", t("Vos données", "Your data")], ["/legal", t("Mentions légales", "Legal notice")]] as const).map(([to, name]) =>
            <li key={to}><Link to={to}>{name}<Icon name="next" /></Link></li>)}
        </ul>
      </section>
    </main>
  );
}
