# Louer ou acheter

Simulateur français de résidence principale. Il compare l’effort mensuel et le patrimoine de l’acheteur et du locataire à un horizon de 1 à 40 ans.

- `/` ouvre la simulation complète. `/form` utilise les mêmes champs dans un questionnaire en trois étapes.
- `/scenarios` permet d’enregistrer, de retrouver et de comparer jusqu’à trois scénarios en plus du projet en cours.
- `/methodologie` explique le calcul et les données conservées côté navigateur.

## Calcul

Le modèle alloue le même capital au départ et le même budget logement chaque mois. Chaque option place son capital disponible, puis sa propre économie mensuelle. À l’horizon, le modèle additionne l’épargne et, côté propriétaire, la valeur nette de revente après dette et frais. Il ajoute le dépôt récupéré côté locataire.

`src/inputs.js` valide les entrées et calcule les totaux à partir du mode de saisie choisi. `src/model.js` projette les flux mensuels, le bilan patrimonial et les variantes. Les cas de référence de l’audit sont testés avec `node --test`.

## Scénarios et liens

La version 2 reprend les anciens scénarios d’IndexedDB, avec reprise de la sauvegarde locale quand nécessaire. Chaque sauvegarde V2 est une entrée distincte. La conservation est liée à l’adresse dans le navigateur.

Les liens V2 contiennent les paramètres dans le fragment d’URL et excluent le nom. Les anciens liens sont redirigés vers un fragment, puis ouverts sans import automatique en bibliothèque. Le site ne transmet aucun scénario à Cloudflare. L’ancien point de collecte retourne 410.

## Exécution et déploiement

Node.js 22 ou version compatible requise. Installer les dépendances avec `npm ci`, lancer avec `npm run dev` et vérifier avec `npm run check`. Utiliser `npm run deploy:dry-run` pour contrôler le paquet Cloudflare et `npm run deploy` pour déployer avec Wrangler.

Les deux domaines personnalisés restent actifs pour garder l’accès aux scénarios locaux. L’adresse canonique est [acheter-ou-louer.morelpouliquen.com](https://acheter-ou-louer.morelpouliquen.com/).


## Crédit photographique

[Immeuble haussmannien](https://commons.wikimedia.org/wiki/File:Immeuble_haussmannien_(34321494015).jpg) par Dale Cruse, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Le site utilise des versions WebP et un recadrage adapté à l’écran.
