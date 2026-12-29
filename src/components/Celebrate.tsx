import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { setState, useStore, useT } from "../lib/store.ts";
import { useAward } from "./Badge.tsx";
import { Cat } from "./Cat.tsx";

function Won({ id }: { id: string }) {
  const a = useAward(id);
  return a && <li className={a.premium ? "won-premium" : undefined}>{a.art}<b>{a.name}</b><span className="muted">{a.detail}</span></li>;
}

/** Fenêtre affichée quand des badges viennent d'être gagnés */
export function Celebrate() {
  const { fresh } = useStore();
  return fresh.length ? <Party key={fresh.join()} ids={fresh} /> : null;
}

function Party({ ids }: { ids: string[] }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) { d.showModal(); d.scrollTop = 0; } }, []);
  const premium = ids.some((id) => id.includes(":") && !id.startsWith("feat:"));
  const sorted = [...ids].sort((a, b) => rank(a) - rank(b));
  const close = () => setState({ fresh: [] });
  return (
    <dialog ref={ref} className="party" onClose={close} aria-labelledby="party-title">
      <div className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} />)}</div>
      <Cat pose={premium ? "grad" : "cheer"} />
      <h2 id="party-title">{premium ? t("Vous êtes prêt !", "You are ready!") : ids.length > 1 ? t(`${ids.length} badges gagnés`, `${ids.length} badges earned`) : t("Badge gagné", "Badge earned")}</h2>
      <ul>{sorted.map((id) => <Won key={id} id={id} />)}</ul>
      <div className="row">
        <button className="btn primary" onClick={() => ref.current?.close()}>{t("Continuer", "Continue")}</button>
        <Link className="btn" to="/badges" onClick={close}>{t("Voir ma collection", "See my collection")}</Link>
      </div>
    </dialog>
  );
}
const rank = (id: string) => (id.startsWith("feat:") ? 2 : id.includes(":") ? 0 : 1);
