import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import vercel from "./vercel.json" with { type: "json" };

/** Écrit dist/sw.js avec la liste des fichiers à garder hors connexion. */
const offline = (): Plugin => ({
  name: "trainup-offline",
  apply: "build",
  generateBundle(_, bundle) {
    const hash = createHash("sha256");
    for (const f of Object.values(bundle)) hash.update(f.fileName).update(f.type === "chunk" ? f.code : f.source);
    const shared = readdirSync("public").filter((f) => f !== "og.png");
    for (const f of shared) hash.update(readFileSync(`public/${f}`));
    const files = [...new Set(["index.html", ...Object.keys(bundle), ...shared])].map((f) => `/${f}`);
    const source = readFileSync("scripts/sw.js", "utf8")
      .replace(/^\/\/ __VERSION__.*\n/m, "").replace("__VERSION__", hash.digest("hex").slice(0, 12)).replace("__FILES__", JSON.stringify(files));
    this.emitFile({ type: "asset", fileName: "sw.js", source });
  },
});

/** Image de partage : les réseaux sociaux exigent une adresse complète, connue seulement chez Vercel. */
const share = (): Plugin => ({
  name: "trainup-share",
  transformIndexHtml() {
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    if (!host) return [];
    return [
      { tag: "meta", attrs: { property: "og:url", content: `https://${host}/` }, injectTo: "head" as const },
      { tag: "meta", attrs: { property: "og:image", content: `https://${host}/og.png` }, injectTo: "head" as const },
      { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" }, injectTo: "head" as const },
    ];
  },
});

export default defineConfig({
  plugins: [react(), offline(), share()],
  // `npm run preview` applique les mêmes en-têtes de sécurité que Vercel
  preview: { headers: Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value])) },
});
