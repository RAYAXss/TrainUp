/** Valide les banques de questions et écrit src/counts.json (questions par domaine). */
import { readFileSync, writeFileSync } from "node:fs";
import { CERTS } from "../src/catalog.ts";
import { parseBank, parseIso, type Bank } from "../src/lib/parse.ts";

const root = new URL("..", import.meta.url);
const counts: Record<string, number[]> = {};
const errors: string[] = [];
let total = 0;

for (const cert of CERTS) {
  try {
    const bank: Bank = cert.id === "iso27001"
      ? parseIso(JSON.parse(readFileSync(new URL("content/iso27001.json", root), "utf8")), "en")
      : parseBank(readFileSync(new URL(`content/${cert.id}.txt`, root), "utf8"));
    const expected = cert.id === "iso27001" ? 3 : 4;
    const ids = new Set<string>();
    const c = cert.domains.map(() => 0);
    for (const q of bank.questions) {
      const where = `${cert.id} « ${q.q.slice(0, 60)} »`;
      if (!cert.domains[q.d]) { errors.push(`${where} : domaine ${q.d} inconnu`); continue; }
      c[q.d]++;
      if (ids.has(q.id)) errors.push(`${where} : question en double`);
      ids.add(q.id);
      if (q.a.length !== expected) errors.push(`${where} : ${q.a.length} réponses au lieu de ${expected}`);
      if (new Set(q.a).size !== q.a.length) errors.push(`${where} : réponses identiques`);
      if (!q.why) errors.push(`${where} : explication manquante`);
      // DELF : l'explication « = » est déjà en français
      q.a.forEach((a, i) => { if (!q.fr?.[i] && !(i === 0 && cert.content === "fr")) errors.push(`${where} : justification manquante pour « ${a} »`); });
    }
    c.forEach((n, i) => {
      if (!n) errors.push(`${cert.id} : aucune question dans le domaine ${i}`);
      if (!bank.sheets[i]?.some((s) => s.points.length)) errors.push(`${cert.id} : fiche ${i} vide`);
    });
    counts[cert.id] = c;
    total += bank.questions.length;
  } catch (e) { errors.push(`${cert.id} : ${(e as Error).message}`); }
}

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
writeFileSync(new URL("src/counts.json", root), JSON.stringify(counts, null, 1) + "\n");
console.log(`${total} questions valides, ${CERTS.length} certifications.`);
