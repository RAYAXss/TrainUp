# TrainUp

Tests d'entraînement aux certifications IT, avec examens blancs chronométrés, questions expliquées, fiches de révision et vocabulaire anglais/français. Ginger, le chat roux à lunettes de soleil, suit l'objectif du jour, la série et les badges. Interface en français et en anglais, thèmes clair et sombre, installable sur mobile et utilisable hors connexion.

## Développer

Node 22.18 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` valide le contenu, vérifie les types et produit `dist/`.

## Déployer sur Vercel

Importez le dépôt dans Vercel. `vercel.json` contient déjà toute la configuration ; il n'y a aucune variable d'environnement. Chaque push sur la branche de production redéploie le site.

## Ajouter des questions

Chaque certification a son fichier dans `content/`. Le premier caractère de la ligne donne son rôle :

```text
## 0                      domaine (index dans src/catalog.ts)
* Point de la fiche
? Question
| Contexte affiché avec la question (une ligne par paragraphe)
@ Texte lu à voix haute (écoute, tours de parole séparés par " — ")
+ Bonne réponse (toujours en premier, l'ordre est mélangé à l'affichage)
> Pourquoi elle est juste, en français
- Mauvaise réponse (trois au total)
> Pourquoi elle est fausse, en français
= Explication dans la langue de l'examen
~ terme :: traduction
```

Chaque réponse doit avoir sa justification `>` : `npm run check` refuse une question incomplète (sauf la bonne réponse du DELF, dont l'explication `=` est déjà en français).

`|=` reprend le contexte de la question précédente. Le code se met entre accents graves.

`npm run check` signale les erreurs et met à jour `src/counts.json`. ISO 27001 est bilingue et se trouve dans `content/iso27001.json`.

Ne changez pas l'énoncé, l'audio ou la bonne réponse d'une question sans raison : ils forment son identifiant, et les progrès enregistrés dessus seraient perdus.

Pour ajouter une certification, créez son fichier, puis son entrée et ses pictogrammes de thème (`THEME_ICONS`) dans `src/catalog.ts`.

## Badges

Les règles sont dans `src/lib/awards.ts` :

- un badge par thème, avec 80 % de ses questions maîtrisées (dernière réponse juste) ;
- un badge premium par examen, avec tous les thèmes et deux examens blancs à 80 % deux jours différents ;
- des succès pour la régularité et le volume.

Un badge gagné reste acquis. Si vous ajoutez des questions, il n'est pas retiré.

## Pages légales

Les textes sont dans `src/pages/Legal.tsx`, l'éditeur, le contact et l'hébergeur dans `src/legal.ts`. Mettez à jour `updated` à chaque changement. Si le site devient professionnel (vente, publicité, entreprise), la loi impose de publier l'identité et les coordonnées de l'éditeur : renseignez `identity`.

Si vous ajoutez un outil de mesure d'audience, des comptes ou un autre service, modifiez d'abord la page « Vos données », puis la règle `Content-Security-Policy` de `vercel.json`, qui bloque tout service externe.

## Mascotte et application

Ginger est un composant SVG, `src/components/Cat.tsx`, avec huit poses. Les icônes de `public/` en sont tirées. `scripts/sw.js` est le modèle du service worker : la construction y inscrit la liste des fichiers à garder hors connexion.

## Données

Les progrès restent dans le navigateur (`localStorage`) et s'exportent depuis les réglages. Les questions sont originales. TrainUp n'est affilié à aucun organisme de certification.

## Avant de publier

Vérifiez les pages dans Safari ou un autre navigateur WebKit, pas seulement dans Chrome : un SVG sans largeur y prend toute la place disponible. Tout nouvel emplacement de badge doit donc fixer sa largeur dans `src/styles.css`.
