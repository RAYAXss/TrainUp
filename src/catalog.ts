export type Txt = { fr: string; en: string };
import type { IconName } from "./components/icons.ts";

export type TrackId = "cyber" | "net" | "cloud" | "linux" | "lang" | "math";

export interface Domain { name: Txt; weight: number }

export interface Exam {
  id: string;
  name: string;
  /** Domaines évalués (index) et leur poids dans l'examen blanc */
  weights: Record<number, number>;
  /** Taille visée de l'examen blanc et minutes par question */
  size: number;
  pace: number;
  format?: Txt;
}

export interface Cert {
  id: string;
  track: TrackId;
  name: string;
  /** Nom court, pour le badge */
  short: string;
  org: string;
  level: 1 | 2 | 3 | 4;
  desc: Txt;
  jobs: Txt;
  facts: { format: Txt; pass: Txt; price: Txt; validity: Txt; version: Txt };
  /** Changement à connaître avant de s'inscrire */
  notice?: Txt;
  link: string;
  /** Langue des questions */
  content: "en" | "fr" | "both";
  /** Les textes de contexte sont de la prose, pas du code */
  prose?: boolean;
  /** false : l'organisme ne publie pas de pondération, la répartition est la nôtre */
  officialWeights: boolean;
  domains: Domain[];
  exams: Exam[];
}

const x = (fr: string, en: string): Txt => ({ fr, en });
const same = (s: string): Txt => ({ fr: s, en: s });
const D = (...list: [string | Txt, number][]): Domain[] =>
  list.map(([n, weight]) => ({ name: typeof n === "string" ? same(n) : n, weight }));
const single = (domains: Domain[], size: number, pace: number): Exam[] => [
  { id: "main", name: "", weights: Object.fromEntries(domains.map((d, i) => [i, d.weight])), size, pace },
];
const make = (c: Omit<Cert, "exams"> & { exams?: Exam[]; size?: number; pace?: number }): Cert => {
  const { size = 20, pace = 1.5, exams, ...rest } = c;
  return { ...rest, exams: exams ?? single(c.domains, size, pace) };
};
const years = (n: number): Txt => x(`${n} ans`, `${n} years`);

export const TRACKS: { id: TrackId; name: Txt }[] = [
  { id: "cyber", name: x("Cybersécurité", "Cybersecurity") },
  { id: "net", name: x("Réseaux", "Networking") },
  { id: "cloud", name: x("Cloud", "Cloud") },
  { id: "linux", name: x("Linux et systèmes", "Linux and systems") },
  { id: "lang", name: x("Langues", "Languages") },
  { id: "math", name: x("Mathématiques", "Mathematics") },
];

export const LEVELS: Record<Cert["level"], Txt> = {
  1: x("Débutant", "Beginner"),
  2: x("Intermédiaire", "Intermediate"),
  3: x("Avancé", "Advanced"),
  4: x("Expert", "Expert"),
};

export const CERTS: Cert[] = [
  make({
    id: "iso27001", track: "cyber", name: "ISO/IEC 27001", short: "27001", org: "PECB", level: 3, content: "both", prose: true,
    desc: x("La norme de référence pour le management de la sécurité de l'information (SMSI). Trois examens : Foundation, Lead Implementer et Lead Auditor.", "The reference standard for information security management systems (ISMS). Three exams: Foundation, Lead Implementer and Lead Auditor."),
    jobs: x("RSSI, consultant SMSI, auditeur, chef de projet sécurité", "CISO, ISMS consultant, auditor, security project manager"),
    facts: {
      format: x("40 questions en 1 h (Foundation), 80 questions en 3 h (Lead)", "40 questions in 1 h (Foundation), 80 questions in 3 h (Lead)"),
      pass: same("70 %"), price: x("Souvent inclus dans la formation, selon l'organisme", "Often bundled with the course, varies by provider"),
      validity: years(3), version: x("ISO/IEC 27001:2022 et amendement 1:2024", "ISO/IEC 27001:2022 and Amendment 1:2024"),
    },
    link: "https://pecb.com/en/education-and-certification-for-individuals/iso-iec-27001", officialWeights: false,
    domains: D(
      [x("Principes et concepts du SMSI", "ISMS principles and concepts"), 0], [x("Exigences ISO/IEC 27001:2022", "ISO/IEC 27001:2022 requirements"), 0],
      [x("Planifier la mise en œuvre", "Planning the implementation"), 0], [x("Mettre en œuvre le SMSI", "Implementing the ISMS"), 0],
      [x("Surveiller et mesurer", "Monitoring and measurement"), 0], [x("Amélioration continue", "Continual improvement"), 0],
      [x("Se préparer à la certification", "Preparing for certification"), 0], [x("Concepts et principes d'audit", "Audit concepts and principles"), 0],
      [x("Préparer l'audit", "Preparing the audit"), 0], [x("Conduire l'audit", "Conducting the audit"), 0],
      [x("Clôturer l'audit", "Closing the audit"), 0], [x("Gérer un programme d'audit", "Managing an audit programme"), 0]),
    exams: [
      { id: "foundation", name: "Foundation", weights: { 0: 20, 1: 20 }, size: 40, pace: 1.5, format: x("À livre fermé", "Closed book") },
      { id: "implementer", name: "Lead Implementer", weights: { 0: 15, 1: 12, 2: 18, 3: 14, 4: 10, 5: 6, 6: 5 }, size: 80, pace: 2.25, format: x("À livre ouvert", "Open book") },
      { id: "auditor", name: "Lead Auditor", weights: { 0: 13, 1: 8, 7: 14, 8: 12, 9: 18, 10: 7, 11: 8 }, size: 80, pace: 2.25, format: x("À livre ouvert", "Open book") },
    ],
  }),
  make({
    id: "secplus", track: "cyber", name: "Security+", short: "Sec+", org: "CompTIA", level: 1, content: "en", pace: 1,
    desc: x("La porte d'entrée la plus reconnue en cybersécurité, sans lien avec un fournisseur.", "The most recognised entry point into cybersecurity, vendor neutral."),
    jobs: x("Analyste SOC, technicien sécurité, administrateur systèmes", "SOC analyst, security technician, systems administrator"),
    facts: { format: x("90 questions maximum en 90 min, QCM et mises en situation", "Up to 90 questions in 90 min, multiple choice and performance-based"), pass: same("750 / 900"), price: x("Variable selon le pays, voir CompTIA", "Varies by country, see CompTIA"), validity: years(3), version: x("SY0-801 (V8), depuis novembre 2026", "SY0-801 (V8), since November 2026") },
    notice: x("L'ancienne version SY0-701 resterait disponible en anglais jusqu'en juin 2027. Choisissez votre version avant de réviser.", "The previous version, SY0-701, is reported to stay available in English until June 2027. Pick your version before studying."),
    link: "https://www.comptia.org/en/certifications/security/v8/", officialWeights: true,
    domains: D(["General security concepts", 16], ["Threats, vulnerabilities and attacks", 24], ["Security architecture", 19], ["Security operations", 27], ["Security program management and oversight", 14]),
  }),
  make({
    id: "cissp", track: "cyber", name: "CISSP", short: "CISSP", org: "ISC2", level: 4, content: "en", size: 25,
    desc: x("La référence pour les responsables et architectes sécurité. Cinq ans d'expérience sont exigés.", "The benchmark for security managers and architects. Five years of experience are required."),
    jobs: x("RSSI, architecte sécurité, responsable sécurité", "CISO, security architect, security manager"),
    facts: { format: x("100 à 150 questions en 3 h, test adaptatif", "100 to 150 questions in 3 h, adaptive"), pass: same("700 / 1000"), price: same("749 USD"), validity: years(3), version: x("Programme d'avril 2024", "April 2024 outline") },
    notice: x("ISC2 applique un nouveau programme à partir du 15 avril 2027, avec des pondérations mises à jour.", "ISC2 applies a new outline from 15 April 2027, with updated weights."),
    link: "https://www.isc2.org/certifications/cissp/cissp-exam-outline", officialWeights: true,
    domains: D(["Security and risk management", 16], ["Asset security", 10], ["Security architecture and engineering", 13], ["Communication and network security", 13], ["Identity and access management", 13], ["Security assessment and testing", 12], ["Security operations", 13], ["Software development security", 10]),
  }),
  make({
    id: "cism", track: "cyber", name: "CISM", short: "CISM", org: "ISACA", level: 3, content: "en", pace: 1.6,
    desc: x("Le pilotage de la sécurité : gouvernance, risques, programme et incidents. Cinq ans d'expérience sont exigés.", "Running security: governance, risk, programme and incidents. Five years of experience are required."),
    jobs: x("RSSI, responsable sécurité, responsable GRC", "CISO, security manager, GRC manager"),
    facts: { format: x("150 questions en 4 h", "150 questions in 4 h"), pass: same("450 / 800"), price: x("575 USD membre, 760 USD non-membre", "USD 575 member, USD 760 non-member"), validity: years(3), version: x("Programme du 3 novembre 2026", "Outline of 3 November 2026") },
    notice: x("Le programme a changé le 3 novembre 2026 : l'architecture d'entreprise et l'architecture de sécurité y entrent. Évitez les supports plus anciens.", "The outline changed on 3 November 2026 and now covers enterprise and security architecture. Avoid older material."),
    link: "https://www.isaca.org/credentialing/cism/cism-exam-content-outline", officialWeights: true,
    domains: D(["Information security governance", 18], ["Information security risk management", 20], ["Information security program", 33], ["Incident management", 29]),
  }),
  make({
    id: "cisa", track: "cyber", name: "CISA", short: "CISA", org: "ISACA", level: 3, content: "en", pace: 1.6,
    desc: x("La référence de l'audit des systèmes d'information, complémentaire d'ISO 27001 Lead Auditor.", "The benchmark for information systems auditing, a good match for ISO 27001 Lead Auditor."),
    jobs: x("Auditeur SI, responsable des risques, conformité", "IS auditor, risk manager, compliance officer"),
    facts: { format: x("150 questions en 4 h", "150 questions in 4 h"), pass: same("450 / 800"), price: x("575 USD membre, 760 USD non-membre", "USD 575 member, USD 760 non-member"), validity: years(3), version: x("Programme d'août 2024", "August 2024 outline") },
    link: "https://www.isaca.org/credentialing/cisa", officialWeights: true,
    domains: D(["Information system auditing process", 18], ["Governance and management of IT", 18], ["Acquisition, development and implementation", 12], ["Operations and business resilience", 26], ["Protection of information assets", 26]),
  }),
  make({
    id: "ceh", track: "cyber", name: "CEH", short: "CEH", org: "EC-Council", level: 2, content: "en", pace: 1.9,
    desc: x("Les techniques d'attaque et leurs contre-mesures, dans le cadre légal du hacking éthique.", "Attack techniques and their countermeasures, within the legal frame of ethical hacking."),
    jobs: x("Pentesteur, red team, analyste vulnérabilités", "Penetration tester, red team, vulnerability analyst"),
    facts: { format: x("125 questions en 4 h", "125 questions in 4 h"), pass: x("60 à 85 %, selon la version du sujet", "60 to 85%, depending on the exam form"), price: x("950 à 1 199 USD, plus 100 USD de dossier", "USD 950 to 1,199, plus USD 100 application fee"), validity: years(3), version: same("CEH v13 (312-50)") },
    link: "https://www.eccouncil.org/train-certify/certified-ethical-hacker-ceh/", officialWeights: false,
    domains: D(["Ethical hacking fundamentals", 10], ["Reconnaissance and enumeration", 20], ["System hacking and malware", 17], ["Network and session attacks", 17], ["Web application attacks", 14], ["Wireless, mobile and cloud", 13], ["Cryptography", 9]),
  }),
  make({
    id: "oscp", track: "cyber", name: "OSCP+", short: "OSCP", org: "OffSec", level: 4, content: "en",
    desc: x("L'examen pratique de référence en test d'intrusion : 24 heures sur un réseau réel, puis un rapport.", "The reference hands-on penetration testing exam: 24 hours on a live network, then a report."),
    jobs: x("Pentesteur confirmé, red team", "Experienced penetration tester, red team"),
    facts: { format: x("Pratique : 23 h 45, puis 24 h pour le rapport", "Hands-on: 23 h 45, then 24 h for the report"), pass: same("70 / 100"), price: x("Environ 1 749 USD avec le cours", "About USD 1,749 with the course"), validity: x("OSCP sans expiration, OSCP+ 3 ans", "OSCP never expires, OSCP+ 3 years"), version: same("PEN-200") },
    notice: x("Il n'y a pas de QCM à l'examen. Ces questions vérifient vos réflexes ; elles ne remplacent pas la pratique en laboratoire.", "The exam has no multiple choice. These questions check your reflexes; they do not replace lab practice."),
    link: "https://www.offsec.com/courses/pen-200/", officialWeights: false,
    domains: D(["Enumeration", 20], ["Web attacks and exploitation", 20], ["Linux privilege escalation", 20], ["Windows privilege escalation", 13], ["Active Directory and pivoting", 20], ["Reporting", 7]),
  }),
  make({
    id: "ccna", track: "net", name: "CCNA", short: "CCNA", org: "Cisco", level: 2, content: "en", pace: 1.2,
    desc: x("La certification réseau de référence : adressage IP, commutation, routage, services et sécurité.", "The reference networking certification: IP addressing, switching, routing, services and security."),
    jobs: x("Administrateur réseau, ingénieur réseau, technicien NOC", "Network administrator, network engineer, NOC technician"),
    facts: { format: x("120 min, QCM et simulations", "120 min, multiple choice and simulations"), pass: x("Non publié par Cisco", "Not published by Cisco"), price: same("300 USD"), validity: years(3), version: same("200-301 v1.1") },
    notice: x("La v1.1 s'arrête le 2 février 2027. La v2.0 commence le lendemain, avec cinq domaines et plus de dépannage. Ce test suit la v1.1.", "v1.1 ends on 2 February 2027. v2.0 starts the next day, with five domains and more troubleshooting. This test follows v1.1."),
    link: "https://www.cisco.com/go/ccna", officialWeights: true,
    domains: D(["Network fundamentals", 20], ["Network access", 20], ["IP connectivity", 25], ["IP services", 10], ["Security fundamentals", 15], ["Automation and programmability", 10]),
  }),
  make({
    id: "netplus", track: "net", name: "Network+", short: "Net+", org: "CompTIA", level: 1, content: "en", pace: 1,
    desc: x("Les bases du réseau sans dépendre d'un constructeur. Un bon premier pas avant le CCNA.", "Networking basics without vendor lock-in. A good first step before CCNA."),
    jobs: x("Technicien réseau, support informatique", "Network technician, IT support"),
    facts: { format: x("90 questions maximum en 90 min", "Up to 90 questions in 90 min"), pass: same("720 / 900"), price: x("Environ 369 USD", "About USD 369"), validity: years(3), version: same("N10-009") },
    link: "https://www.comptia.org/en/certifications/network/", officialWeights: true,
    domains: D(["Networking concepts", 23], ["Network implementation", 20], ["Network operations", 19], ["Network security", 14], ["Network troubleshooting", 24]),
  }),
  make({
    id: "ccnp", track: "net", name: "CCNP Enterprise", short: "CCNP", org: "Cisco", level: 3, content: "en", pace: 1.2,
    desc: x("Le niveau supérieur au CCNA : l'examen central ENCOR, puis un examen de spécialité au choix.", "The step after CCNA: the ENCOR core exam, then a concentration exam of your choice."),
    jobs: x("Ingénieur réseau confirmé, architecte réseau", "Senior network engineer, network architect"),
    facts: { format: x("ENCOR : 120 min", "ENCOR: 120 min"), pass: x("Non publié par Cisco", "Not published by Cisco"), price: x("400 USD (ENCOR), plus l'examen de spécialité", "USD 400 (ENCOR), plus the concentration exam"), validity: years(3), version: same("350-401 ENCOR v1.2") },
    notice: x("Depuis mars 2026, le sans-fil a quitté ENCOR pour une filière CCNP Wireless distincte.", "Since March 2026, wireless has moved out of ENCOR into a separate CCNP Wireless track."),
    link: "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html", officialWeights: true,
    domains: D(["Architecture", 15], ["Virtualization", 10], ["Infrastructure", 30], ["Network assurance", 10], ["Security", 20], ["Automation and AI", 15]),
  }),
  make({
    id: "aws", track: "cloud", name: "AWS Solutions Architect Associate", short: "AWS", org: "Amazon Web Services", level: 2, content: "en", pace: 2,
    desc: x("Concevoir des architectures AWS sûres, résilientes, performantes et économiques.", "Design AWS architectures that are secure, resilient, high-performing and cost-optimised."),
    jobs: x("Architecte cloud, ingénieur DevOps", "Cloud architect, DevOps engineer"),
    facts: { format: x("65 questions en 130 min", "65 questions in 130 min"), pass: same("720 / 1000"), price: same("150 USD"), validity: years(3), version: same("SAA-C03") },
    link: "https://aws.amazon.com/certification/certified-solutions-architect-associate/", officialWeights: true,
    domains: D(["Design secure architectures", 30], ["Design resilient architectures", 26], ["Design high-performing architectures", 24], ["Design cost-optimized architectures", 20]),
  }),
  make({
    id: "az900", track: "cloud", name: "Azure Fundamentals (AZ-900)", short: "AZ-900", org: "Microsoft", level: 1, content: "en", pace: 1,
    desc: x("Découvrir le cloud et les services Azure, sans prérequis technique.", "Discover cloud and Azure services, with no technical prerequisite."),
    jobs: x("Tout métier qui touche au cloud", "Any role that touches the cloud"),
    facts: { format: x("40 à 60 questions environ", "Around 40 to 60 questions"), pass: same("700 / 1000"), price: x("Selon le pays, voir Microsoft", "Depends on country, see Microsoft"), validity: x("Sans expiration", "Does not expire"), version: same("AZ-900, 2026") },
    link: "https://learn.microsoft.com/credentials/certifications/resources/study-guides/az-900", officialWeights: true,
    domains: D(["Cloud concepts", 28], ["Azure architecture and services", 38], ["Azure management and governance", 34]),
  }),
  make({
    id: "lpic1", track: "linux", name: "LPIC-1", short: "LPIC-1", org: "Linux Professional Institute", level: 1, content: "en",
    desc: x("L'administration Linux de base, toutes distributions confondues. Deux examens à réussir.", "Basic Linux administration across distributions. Two exams to pass."),
    jobs: x("Administrateur Linux, DevOps junior", "Linux administrator, junior DevOps"),
    facts: { format: x("Deux examens de 60 questions en 90 min", "Two exams of 60 questions in 90 min"), pass: same("500 / 800"), price: x("Environ 200 USD par examen", "About USD 200 per exam"), validity: years(5), version: same("101-500, 102-500") },
    link: "https://www.lpi.org/our-certifications/lpic-1-overview/", officialWeights: true,
    domains: D(["System architecture", 8], ["Installation and package management", 12], ["GNU and Unix commands", 26], ["Devices, filesystems and FHS", 14], ["Shells and shell scripting", 8], ["User interfaces and desktops", 4], ["Administrative tasks", 12], ["Essential system services", 12], ["Networking fundamentals", 14], ["Security", 10]),
    exams: [
      { id: "101", name: "101-500", weights: { 0: 8, 1: 12, 2: 26, 3: 14 }, size: 16, pace: 1.5 },
      { id: "102", name: "102-500", weights: { 4: 8, 5: 4, 6: 12, 7: 12, 8: 14, 9: 10 }, size: 16, pace: 1.5 },
    ],
  }),
  make({
    id: "rhcsa", track: "linux", name: "RHCSA", short: "RHCSA", org: "Red Hat", level: 2, content: "en",
    desc: x("L'administration de Red Hat Enterprise Linux, évaluée uniquement en conditions réelles.", "Red Hat Enterprise Linux administration, assessed entirely on live systems."),
    jobs: x("Administrateur RHEL, administrateur systèmes", "RHEL administrator, systems administrator"),
    facts: { format: x("Pratique, 2 h 30 environ, aucun QCM", "Hands-on, about 2 h 30, no multiple choice"), pass: same("210 / 300"), price: x("Environ 500 USD, selon la région", "About USD 500, varies by region"), validity: years(3), version: same("EX200, RHEL 10") },
    notice: x("L'examen se passe entièrement en ligne de commande. Refaites chaque manipulation sur une machine virtuelle et vérifiez-la après un redémarrage.", "The exam is entirely on the command line. Repeat each task on a virtual machine and check it after a reboot."),
    link: "https://www.redhat.com/en/services/training/ex200-red-hat-certified-system-administrator-rhcsa-exam", officialWeights: false,
    domains: D(["Essential tools", 11], ["Software management", 11], ["Shell scripts", 8], ["Running systems", 15], ["Storage and file systems", 15], ["Deployment and networking", 12], ["Users and groups", 12], ["Security and SELinux", 16]),
  }),
  make({
    id: "toeic", track: "lang", name: "TOEIC Listening & Reading", short: "TOEIC", org: "ETS", level: 2, content: "en", prose: true, size: 30, pace: 0.6,
    desc: x("Le test d'anglais professionnel le plus demandé en France. Ici avec des questions d'écoute lues à voix haute.", "The business English test most requested in France, here with listening questions read aloud."),
    jobs: x("Tous métiers, diplômes d'ingénieur et de commerce", "All jobs, engineering and business degrees"),
    facts: { format: x("200 questions en 2 h, écoute puis lecture", "200 questions in 2 h, listening then reading"), pass: x("Score de 10 à 990, sans échec", "Score from 10 to 990, no fail"), price: x("Environ 180 à 190 €", "About €180 to €190"), validity: x("2 ans en général", "2 years in general"), version: same("Listening & Reading") },
    link: "https://www.etsglobal.org/fr/fr/test-type-family/toeic-listening-and-reading-test", officialWeights: true,
    domains: D([x("Compréhension orale (parties 1 à 4)", "Listening (Parts 1 to 4)"), 50], [x("Grammaire et vocabulaire (parties 5 et 6)", "Grammar and vocabulary (Parts 5 and 6)"), 23], [x("Lecture (partie 7)", "Reading (Part 7)"), 27]),
  }),
  make({
    id: "delf", track: "lang", name: "DELF B2", short: "DELF", org: "France Éducation international", level: 2, content: "fr", prose: true,
    desc: x("Le diplôme officiel de français, demandé pour étudier ou travailler en France. Questions en français.", "The official French diploma, required to study or work in France. Questions are in French."),
    jobs: x("Études et emploi en France, naturalisation", "Study and work in France, citizenship"),
    facts: { format: x("Quatre épreuves : écoute, lecture, écrit, oral", "Four papers: listening, reading, writing, speaking"), pass: x("50 / 100, avec 5 / 25 minimum par épreuve", "50 / 100, with at least 5 / 25 per paper"), price: x("Selon le centre d'examen", "Set by each test centre"), validity: x("Sans expiration", "Does not expire"), version: x("DELF tout public B2", "DELF tout public B2") },
    link: "https://www.france-education-international.fr/diplome/delf-tout-public/niveau-b2", officialWeights: true,
    domains: D([x("Compréhension de l'oral", "Listening"), 25], [x("Compréhension des écrits", "Reading"), 25], [x("Production écrite", "Writing"), 25], [x("Production orale", "Speaking"), 25]),
  }),
  make({
    id: "gre", track: "math", name: "GRE Quantitative", short: "GRE", org: "ETS", level: 2, content: "en", pace: 1.75,
    desc: x("La partie mathématiques du GRE, demandée par de nombreux masters et doctorats anglophones.", "The maths part of the GRE, required by many English-speaking master's and PhD programmes."),
    jobs: x("Candidature en master ou doctorat", "Master's or PhD application"),
    facts: { format: x("27 questions en 47 min, en deux sections", "27 questions in 47 min, two sections"), pass: x("Score de 130 à 170, sans échec", "Score from 130 to 170, no fail"), price: same("249 USD"), validity: years(5), version: same("GRE General Test") },
    link: "https://www.ets.org/gre/test-takers/general-test/about.html", officialWeights: false,
    domains: D(["Arithmetic", 25], ["Algebra", 25], ["Geometry", 25], ["Data analysis", 25]),
  }),
];

/** Pictogramme de chaque badge de thème, dans l'ordre des domaines */
export const THEME_ICONS: Record<string, IconName[]> = {
  iso27001: ["layers", "doc", "target", "gear", "eye", "refresh", "check", "search", "calendar", "chat", "flag", "users"],
  secplus: ["shield", "bug", "layers", "eye", "doc"],
  cissp: ["target", "box", "layers", "network", "key", "check", "eye", "code"],
  cism: ["flag", "target", "gear", "alert"],
  cisa: ["search", "flag", "code", "server", "shield"],
  ceh: ["shield", "search", "bug", "network", "globe", "wifi", "lock"],
  oscp: ["search", "globe", "terminal", "window", "network", "doc"],
  ccna: ["network", "layers", "route", "gear", "shield", "code"],
  netplus: ["network", "wifi", "eye", "shield", "wrench"],
  ccnp: ["layers", "box", "route", "eye", "shield", "code"],
  aws: ["shield", "refresh", "bolt", "coins"],
  az900: ["cloud", "server", "flag"],
  lpic1: ["server", "box", "terminal", "disk", "code", "window", "calendar", "gear", "network", "key"],
  rhcsa: ["terminal", "box", "code", "gear", "disk", "network", "users", "lock"],
  toeic: ["ear", "pen", "book"],
  delf: ["ear", "book", "pen", "chat"],
  gre: ["percent", "function", "shape", "chart"],
};

/** Pictogramme du sceau de chaque certification : à cette taille, un sigle serait illisible */
export const CERT_ICONS: Record<string, IconName> = {
  iso27001: "doc", secplus: "shield", cissp: "lock", cism: "flag", cisa: "search", ceh: "bug", oscp: "terminal",
  ccna: "route", netplus: "network", ccnp: "globe", aws: "layers", az900: "cloud", lpic1: "server", rhcsa: "box",
  toeic: "chat", delf: "pen", gre: "percent",
};

export const certById = (id?: string) => CERTS.find((c) => c.id === id);
