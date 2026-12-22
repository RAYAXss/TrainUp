import type { ReactNode } from "react";
import { Cat, type Pose } from "./Cat.tsx";

/** Scène de Ginger : la bulle remplie d'une feuille de réponses devient son soleil. */
export function Stage({ pose, children, className = "", as: As = "section" }: { pose: Pose; children: ReactNode; className?: string; as?: "section" | "div" }) {
  return (
    <As className={`stage ${className}`}>
      <div className="stage-text">{children}</div>
      <div className="stage-cat"><span className="sun" /><Cat pose={pose} /></div>
    </As>
  );
}
