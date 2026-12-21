# TrainUp

Tests d'entraînement aux certifications IT, avec examens blancs chronométrés, questions expliquées, fiches de révision et vocabulaire anglais/français. Interface en français et en anglais, thèmes clair et sombre.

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
- Mauvaise réponse (trois au total)
= Explication
~ terme :: traduction
```

`|=` reprend le contexte de la question précédente. Le code se met entre accents graves.

`npm run check` signale les erreurs et met à jour `src/counts.json`. ISO 27001 est bilingue et se trouve dans `content/iso27001.json`.

Pour ajouter une certification, créez son fichier puis son entrée dans `src/catalog.ts`.

## Données

Les progrès restent dans le navigateur (`localStorage`). Les questions sont originales. TrainUp n'est affilié à aucun organisme de certification.
