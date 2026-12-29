import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { useTitle } from "../components/ui.tsx";
import { LEGAL } from "../legal.ts";
import { useStore, useT } from "../lib/store.ts";

export type LegalDoc = "legal" | "terms" | "privacy";
const Ext = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

export function Legal({ doc }: { doc: LegalDoc }) {
  const t = useT();
  const { lang } = useStore();
  const titles = {
    terms: t("Conditions d'utilisation", "Terms of use"),
    privacy: t("Vos données", "Your data"),
    legal: t("Mentions légales", "Legal notice"),
  };
  useTitle(titles[doc]);
  const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { dateStyle: "long" }).format(new Date(`${LEGAL.updated}T12:00`));
  const Body = { terms: lang === "fr" ? TermsFr : TermsEn, privacy: lang === "fr" ? PrivacyFr : PrivacyEn, legal: lang === "fr" ? NoticeFr : NoticeEn }[doc];
  return (
    <main className="page legal">
      <nav className="tabs" aria-label={t("Informations légales", "Legal information")}>
        <NavLink to="/terms">{t("Conditions", "Terms")}</NavLink>
        <NavLink to="/privacy">{t("Données", "Data")}</NavLink>
        <NavLink to="/legal">{titles.legal}</NavLink>
      </nav>
      <h1>{titles[doc]}</h1>
      <p className="muted">{t(`En vigueur depuis le ${date}`, `In force since ${date}`)}</p>
      <Body />
    </main>
  );
}

const ContactFr = () => <Ext href={LEGAL.contact}>page de contact du projet sur GitHub</Ext>;
const ContactEn = () => <Ext href={LEGAL.contact}>project's contact page on GitHub</Ext>;

function TermsFr() {
  return <>
    <p className="summary">En bref : TrainUp est gratuit et sans compte. Les questions sont originales, elles aident à réviser mais ne garantissent pas la réussite. TrainUp n'est lié à aucun organisme de certification.</p>
    <h2>Objet et acceptation</h2>
    <p>Ces conditions encadrent l'utilisation de TrainUp, un site d'entraînement aux certifications professionnelles et aux tests de langue. En utilisant le site, vous les acceptez. Si vous n'êtes pas d'accord, n'utilisez pas le site.</p>
    <h2>Le service</h2>
    <p>TrainUp propose des questions d'entraînement corrigées, des examens blancs chronométrés, des fiches de révision et du vocabulaire. L'accès est gratuit et ne demande aucune inscription. Votre connexion internet et votre appareil restent à votre charge.</p>
    <p>Le service est fourni en l'état. Il peut évoluer, être interrompu ou s'arrêter, sans engagement de disponibilité.</p>
    <h2>Indépendance vis-à-vis des organismes</h2>
    <p>TrainUp n'est ni affilié, ni agréé, ni recommandé par les organismes cités (PECB, CompTIA, ISC2, ISACA, EC-Council, OffSec, Cisco, Amazon Web Services, Microsoft, Linux Professional Institute, Red Hat, ETS, France Éducation international). Leurs noms et marques leur appartiennent et servent uniquement à désigner l'examen préparé.</p>
    <p>Les questions sont rédigées pour l'entraînement. Elles ne proviennent d'aucun examen réel. Ne publiez pas et ne nous transmettez pas de questions issues d'un véritable examen : les règles des organismes l'interdisent.</p>
    <h2>Limites des contenus et des scores</h2>
    <p>Les contenus sont relus avec soin mais peuvent comporter des erreurs ou ne plus être à jour. Les prix, formats et versions d'examen sont donnés à titre indicatif : seul le site officiel de l'organisme fait foi.</p>
    <p>Un score ou un badge obtenu sur TrainUp mesure votre entraînement. Il n'a aucune valeur de diplôme ou de certification et ne garantit pas la réussite à l'examen officiel.</p>
    <h2>Usage autorisé</h2>
    <p>Vous pouvez utiliser TrainUp pour vos révisions, seul ou en groupe. Il est interdit de :</p>
    <ul>
      <li>pratiquer ou tester sur des systèmes sans autorisation les techniques d'attaque abordées dans les contenus de cybersécurité ;</li>
      <li>perturber le site, le surcharger ou contourner ses protections ;</li>
      <li>revendre les contenus ou les présenter comme des questions d'examen officielles.</li>
    </ul>
    <h2>Propriété intellectuelle</h2>
    <p>Les questions, explications, fiches, l'interface et la mascotte Ginger sont protégées par le droit d'auteur. Leur reproduction en dehors d'un usage personnel ou pédagogique demande une autorisation, sauf exceptions prévues par la loi.</p>
    <h2>Responsabilité</h2>
    <p>Vos progrès sont conservés dans votre navigateur. Pensez à les exporter depuis les <Link to="/settings">réglages</Link> : l'éditeur ne peut pas les récupérer à votre place. L'éditeur ne répond pas d'un échec à un examen, d'une perte de données locales ou d'une décision prise sur la base des contenus. Rien dans ces conditions n'écarte une responsabilité que la loi interdit d'exclure, ni vos droits de consommateur.</p>
    <h2>Modifications</h2>
    <p>Ces conditions peuvent changer. La date en haut de page indique la version en vigueur.</p>
    <h2>Droit applicable et contact</h2>
    <p>Le droit français s'applique, sans vous priver des protections obligatoires de votre pays de résidence. En cas de désaccord, écrivez d'abord par la <ContactFr /> pour chercher une solution amiable. À défaut, les tribunaux compétents sont ceux prévus par la loi.</p>
  </>;
}

function TermsEn() {
  return <>
    <p className="summary">In short: TrainUp is free and needs no account. Questions are original; they help you revise but do not guarantee a pass. TrainUp is not linked to any certification body.</p>
    <h2>Purpose and acceptance</h2>
    <p>These terms govern the use of TrainUp, a practice site for professional certifications and language tests. By using the site you accept them. If you disagree, do not use the site.</p>
    <h2>The service</h2>
    <p>TrainUp offers explained practice questions, timed mock exams, study sheets and vocabulary. Access is free and requires no registration. You remain responsible for your internet connection and device.</p>
    <p>The service is provided as is. It may change, be interrupted or stop, with no commitment on availability.</p>
    <h2>Independence from certification bodies</h2>
    <p>TrainUp is not affiliated with, approved by or endorsed by the organisations named (PECB, CompTIA, ISC2, ISACA, EC-Council, OffSec, Cisco, Amazon Web Services, Microsoft, Linux Professional Institute, Red Hat, ETS, France Éducation international). Their names and trademarks belong to them and are used only to identify the exam being prepared.</p>
    <p>Questions are written for practice. They do not come from any real exam. Do not publish or send us questions taken from a real exam: the bodies' rules forbid it.</p>
    <h2>Limits of content and scores</h2>
    <p>Content is reviewed with care but may contain errors or be out of date. Exam prices, formats and versions are indicative: only the official website is authoritative.</p>
    <p>A score or badge earned on TrainUp measures your practice. It is not a diploma or certification and does not guarantee that you will pass the official exam.</p>
    <h2>Acceptable use</h2>
    <p>You may use TrainUp to study, alone or in a group. You must not:</p>
    <ul>
      <li>use the attack techniques covered in the cybersecurity content on systems without authorisation;</li>
      <li>disrupt or overload the site, or bypass its protections;</li>
      <li>resell the content or present it as official exam questions.</li>
    </ul>
    <h2>Intellectual property</h2>
    <p>The questions, explanations, sheets, interface and Ginger the mascot are protected by copyright. Reproduction beyond personal or educational use requires permission, except where the law allows it.</p>
    <h2>Liability</h2>
    <p>Your progress is kept in your browser. Export it from the <Link to="/settings">settings</Link>: the publisher cannot recover it for you. The publisher is not liable for a failed exam, lost local data or decisions based on the content. Nothing in these terms excludes liability that the law does not allow to be excluded, nor your consumer rights.</p>
    <h2>Changes</h2>
    <p>These terms may change. The date at the top of the page shows the version in force.</p>
    <h2>Governing law and contact</h2>
    <p>French law applies, without depriving you of the mandatory protections of your country of residence. In case of disagreement, please first write through the <ContactEn /> to look for an amicable solution. Failing that, the courts designated by law have jurisdiction. The French version prevails if the two differ.</p>
  </>;
}

function PrivacyFr() {
  return <>
    <p className="summary">En bref : pas de compte, pas de publicité, pas de mesure d'audience. Vos réponses et vos scores restent dans votre navigateur, et vous pouvez les exporter ou les effacer à tout moment.</p>
    <h2>Ce qui est enregistré sur votre appareil</h2>
    <div className="scroll"><table>
      <thead><tr><th>Donnée</th><th>Pourquoi</th></tr></thead>
      <tbody>
        <tr><td>Réponses, scores, badges et test en cours</td><td>Afficher vos progrès et reprendre un test</td></tr>
        <tr><td>Certifications suivies, objectif et activité par jour</td><td>Construire votre accueil et votre série</td></tr>
        <tr><td>Thème et langues</td><td>Garder vos préférences</td></tr>
        <tr><td>Fichiers du site</td><td>Ouvrir TrainUp plus vite, et hors connexion</td></tr>
      </tbody>
    </table></div>
    <p>Ces données sont stockées dans le navigateur (stockage local et cache). Elles ne sont jamais envoyées à l'éditeur, qui ne peut pas les consulter. Elles y restent jusqu'à ce que vous les effaciez, ou que votre navigateur le fasse.</p>
    <p>Elles sont strictement nécessaires aux fonctions que vous utilisez. L'article 82 de la loi Informatique et Libertés dispense ce type de stockage de consentement : c'est pourquoi aucun bandeau de cookies ne s'affiche. TrainUp ne dépose aucun cookie publicitaire ni traceur de mesure d'audience.</p>
    <h2>Ce que l'hébergeur reçoit</h2>
    <p>Comme pour tout site, votre appareil se connecte à un serveur. L'hébergeur, {LEGAL.host.name}, traite alors des données techniques : adresse IP, date, page demandée et type de navigateur. Elles servent à livrer le site et à le protéger, ce qui relève de l'intérêt légitime (article 6.1.f du RGPD).</p>
    <p>{LEGAL.host.name} est établie aux États-Unis, où ces données peuvent être traitées. Les durées de conservation et les garanties de transfert figurent dans sa <Ext href={LEGAL.host.privacy}>notice de confidentialité</Ext>.</p>
    <h2>Lecture audio</h2>
    <p>Les exercices d'écoute utilisent la synthèse vocale de votre appareil. Selon le navigateur et la voix choisie, le texte de l'exercice peut être envoyé au service vocal de l'éditeur du navigateur. Vos réponses ne le sont pas.</p>
    <h2>Si vous nous écrivez</h2>
    <p>Le contact passe par GitHub, dont les messages sont publics. N'y mettez pas d'information personnelle. GitHub traite les données de votre compte selon ses propres règles.</p>
    <h2>Vos droits</h2>
    <p>Dans les <Link to="/settings">réglages</Link>, vous pouvez exporter vos données dans un fichier, les réimporter ailleurs et tout effacer, sans demander à personne.</p>
    <p>Le RGPD vous donne aussi un droit d'accès, de rectification, d'effacement, de limitation et d'opposition sur les données techniques. Pour les exercer, passez par la <ContactFr /> ou adressez-vous à l'hébergeur. Vous pouvez également saisir la <Ext href="https://www.cnil.fr/fr/plaintes">CNIL</Ext>.</p>
    <h2>Changements</h2>
    <p>Si TrainUp ajoute un jour des comptes, une mesure d'audience ou un autre prestataire, cette page sera mise à jour avant, et votre consentement demandé quand la loi l'exige.</p>
  </>;
}

function PrivacyEn() {
  return <>
    <p className="summary">In short: no account, no ads, no analytics. Your answers and scores stay in your browser, and you can export or erase them at any time.</p>
    <h2>What is stored on your device</h2>
    <div className="scroll"><table>
      <thead><tr><th>Data</th><th>Why</th></tr></thead>
      <tbody>
        <tr><td>Answers, scores, badges and test in progress</td><td>Show your progress and resume a test</td></tr>
        <tr><td>Followed certifications, goal and daily activity</td><td>Build your home page and streak</td></tr>
        <tr><td>Theme and languages</td><td>Keep your preferences</td></tr>
        <tr><td>Site files</td><td>Open TrainUp faster, and offline</td></tr>
      </tbody>
    </table></div>
    <p>This data is kept in the browser (local storage and cache). It is never sent to the publisher, who cannot see it. It stays there until you, or your browser, erase it.</p>
    <p>It is strictly necessary for the features you use. Article 82 of the French Data Protection Act exempts this kind of storage from consent, which is why there is no cookie banner. TrainUp sets no advertising cookie or analytics tracker.</p>
    <h2>What the host receives</h2>
    <p>As with any website, your device connects to a server. The host, {LEGAL.host.name}, then processes technical data: IP address, date, requested page and browser type. It is used to deliver and protect the site, on the basis of legitimate interest (Article 6(1)(f) GDPR).</p>
    <p>{LEGAL.host.name} is based in the United States, where this data may be processed. Retention periods and transfer safeguards are described in its <Ext href={LEGAL.host.privacy}>privacy notice</Ext>.</p>
    <h2>Audio playback</h2>
    <p>Listening exercises use your device's speech synthesis. Depending on the browser and voice, the exercise text may be sent to the browser vendor's speech service. Your answers are not.</p>
    <h2>If you write to us</h2>
    <p>Contact goes through GitHub, where messages are public. Do not include personal information. GitHub processes your account data under its own rules.</p>
    <h2>Your rights</h2>
    <p>In the <Link to="/settings">settings</Link> you can export your data to a file, import it elsewhere and erase everything, without asking anyone.</p>
    <p>The GDPR also gives you rights of access, rectification, erasure, restriction and objection over technical data. To exercise them, use the <ContactEn /> or contact the host. You may also lodge a complaint with the <Ext href="https://www.cnil.fr/en">CNIL</Ext>, the French authority.</p>
    <h2>Changes</h2>
    <p>If TrainUp ever adds accounts, analytics or another provider, this page will be updated first, and your consent requested where the law requires it.</p>
  </>;
}

function NoticeFr() {
  return <>
    <h2>Éditeur</h2>
    {LEGAL.identity ? <p>{LEGAL.identity}</p> : <p>TrainUp est édité à titre non professionnel par {LEGAL.publisher}. Conformément à l'article 1-1, II de la loi n° 2004-575 du 21 juin 2004 (LCEN), l'éditeur a choisi de ne pas publier son identité ; seules les coordonnées de l'hébergeur sont indiquées ci-dessous.</p>}
    <h2>Hébergeur</h2>
    <p>{LEGAL.host.name}<br />{LEGAL.host.address}<br /><Ext href={LEGAL.host.site}>vercel.com</Ext></p>
    <h2>Contact et signalement</h2>
    <p>Pour signaler une erreur, un contenu illicite ou poser une question, utilisez la <ContactFr />. Les messages y sont publics.</p>
    <h2>Crédits</h2>
    <p>Police de caractères : Atkinson Hyperlegible Next et Mono, du Braille Institute, sous licence SIL Open Font. Le <Ext href={LEGAL.repo}>code source</Ext> est consultable en ligne.</p>
  </>;
}

function NoticeEn() {
  return <>
    <h2>Publisher</h2>
    {LEGAL.identity ? <p>{LEGAL.identity}</p> : <p>TrainUp is published on a non-professional basis by {LEGAL.publisher}. Under article 1-1, II of French law no. 2004-575 of 21 June 2004 (LCEN), the publisher has chosen not to disclose their identity; only the host's details are given below.</p>}
    <h2>Host</h2>
    <p>{LEGAL.host.name}<br />{LEGAL.host.address.replace("États-Unis", "United States")}<br /><Ext href={LEGAL.host.site}>vercel.com</Ext></p>
    <h2>Contact and reporting</h2>
    <p>To report an error or unlawful content, or to ask a question, use the <ContactEn />. Messages there are public.</p>
    <h2>Credits</h2>
    <p>Typeface: Atkinson Hyperlegible Next and Mono, by the Braille Institute, under the SIL Open Font License. The <Ext href={LEGAL.repo}>source code</Ext> can be viewed online.</p>
  </>;
}
