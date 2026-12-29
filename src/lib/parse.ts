/** Lecture des banques de questions `content/*.txt` (format décrit dans README.md). */

export interface Question {
  id: string;
  /** Index du domaine dans le catalogue */
  d: number;
  q: string;
  /** La première réponse est toujours la bonne ; l'ordre est mélangé à l'affichage. */
  a: string[];
  why: string;
  /** Pourquoi chaque mauvaise réponse est fausse (facultatif) */
  whyNot?: string[];
  /** Justification en français de chaque réponse, dans l'ordre de `a` */
  fr?: (string | undefined)[];
  context?: string;
  audio?: string;
  ref?: string;
  scenario?: { title: string; text: string };
}

export interface SheetSection { title?: string; points: string[] }

export interface Bank {
  questions: Question[];
  /** Fiches, indexées par domaine */
  sheets: SheetSection[][];
  glossary: [term: string, translation: string][];
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function parseBank(src: string): Bank {
  const bank: Bank = { questions: [], sheets: [], glossary: [] };
  let d = -1;
  let cur: Question | null = null;
  let lastContext = "";

  src.split(/\r?\n/).forEach((line, n) => {
    const fail = (msg: string): never => { throw new Error(`ligne ${n + 1} : ${msg}`); };
    if (!line.trim()) return;
    const tag = line[0];
    const text = line.slice(1).replace(/^ /, "").trimEnd();
    if (line.startsWith("## ")) { d = Number(line.slice(3)); bank.sheets[d] ??= [{ points: [] }]; cur = null; return; }
    if (tag === "~") {
      const [term, translation] = text.split(" :: ");
      if (!translation) fail("séparateur « :: » manquant");
      bank.glossary.push([term, translation]);
      return;
    }
    if (d < 0) fail("domaine « ## n » attendu avant le contenu");
    if (tag === "*") { bank.sheets[d][0].points.push(text); return; }
    if (tag === "?") { cur = { id: "", d, q: text, a: [], why: "" }; bank.questions.push(cur); return; }
    if (!cur) return fail("contenu hors question");
    const q: Question = cur;
    if (line === "|=") q.context = lastContext;
    else if (tag === "|") { q.context = q.context === undefined ? text : `${q.context}\n${text}`; lastContext = q.context; }
    else if (tag === "@") q.audio = text;
    else if (tag === "+") { if (q.a.length) fail("la bonne réponse doit venir en premier"); q.a.push(text); }
    else if (tag === "-") { if (!q.a.length) fail("la bonne réponse doit venir en premier"); q.a.push(text); }
    else if (tag === ">") { if (!q.a.length) fail("justification sans réponse"); (q.fr ??= [])[q.a.length - 1] = text; }
    else if (tag === "=") q.why = text;
    else fail(`préfixe inconnu « ${tag} »`);
  });

  for (const q of bank.questions) q.id = hash([q.q, q.audio ?? "", q.a[0]].join("|"));
  return bank;
}

type Pair<T> = { fr: T; en: T };
export interface IsoFile {
  domains: { id: string; name: Pair<string>; sheet: Pair<[string, string[]][]> }[];
  scenarios: Record<string, { title: Pair<string>; text: Pair<string> }>;
  questions: ({ id: string; d: number; ref: string; sc?: string } & Pair<{ q: string; a: string[]; why: string; whyNot: string[] }>)[];
}

/** La banque ISO 27001 est bilingue et vient de l'application d'origine. */
export function parseIso(file: IsoFile, lang: "fr" | "en"): Bank {
  return {
    questions: file.questions.map((q) => {
      const sc = q.sc ? file.scenarios[q.sc] : undefined;
      return {
        id: q.id, d: q.d, ref: q.ref, ...q[lang], fr: [q.fr.why, ...q.fr.whyNot],
        scenario: sc && { title: sc.title[lang], text: sc.text[lang] },
      };
    }),
    sheets: file.domains.map((x) => x.sheet[lang].map(([title, points]) => ({ title, points }))),
    glossary: [
      ["ISMS", "SMSI (système de management de la sécurité de l'information)"],
      ["Statement of Applicability (SoA)", "déclaration d'applicabilité (DdA)"],
      ["risk owner", "propriétaire du risque"],
      ["interested parties", "parties intéressées"],
      ["scope", "domaine d'application"],
      ["nonconformity", "non-conformité"],
      ["corrective action", "action corrective"],
      ["management review", "revue de direction"],
      ["audit evidence / finding", "preuve / constat d'audit"],
      ["segregation of duties", "séparation des tâches"],
      ["clause", "article (de la norme)"],
      ["control", "mesure de sécurité (faux ami : pas « contrôle »)"],
    ],
  };
}
