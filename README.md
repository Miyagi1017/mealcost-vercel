# MealCost — Recettes & coût par portion

Site statique de découverte de recettes traditionnelles : histoire, ingrédients authentiques,
variantes locales, difficulté, temps de préparation et coût réel par personne.

**Version pilote : 24 recettes vérifiées, 20 pays, 4 filtres de régime.** Le catalogue est
data-driven : ajouter une recette ne demande aucune nouvelle page HTML.

## Stack

- **Vite** (build multi-pages, sortie statique dans `dist/`)
- **Tailwind CSS 3** compilé au build
- **JavaScript vanilla** (catalogue filtrable, fiches dynamiques, calculateur de portions)
- **API FastAPI** en lecture seule sous `/api` (`backend/app`, `api/index.py`) : recettes, prix et liste de courses. Sa base SQLite est recréée à chaque démarrage.

## Pages

| URL | Contenu |
| --- | --- |
| `/` | Les 32 recettes en cartes ; le plat choisi ouvre ses ingrédients, son guide de cuisson, ses minuteurs et son dressage |
| `/minuteur.html?recette=<slug>` | Minuteurs en parallèle, étapes et dressage. Durées dans `src/data/cuisson.js` |
| `/recette.html?recette=slug` | Fiche recette : histoire, ingrédients ajustables, étapes, variantes, coût par pays |
| `/panier.html` | Panier optimisé multi-magasins (page historique conservée) |

Exemples de fiches :

- `/recette.html?recette=boeuf-bourguignon`
- `/recette.html?recette=ramen-miso-oeuf-mollet`
- `/recette.html?recette=ceviche`

## Architecture des données

```text
src/
  data/
    recipes.js          # 32 recettes + pays + helpers de formatage
    cuisson.js          # minuteurs et dressage de chaque recette
    stores.js           # 4 enseignes, catégories d'ingrédients, prix par magasin
    image-credits.json  # auteurs, licences et sources Wikimedia Commons
  js/
    api.js              # chargement du catalogue et calcul des prix
    accueil.js          # cartes, filtres, plat sélectionné, crédits
    minuteur.js         # page Minuteur
    minuteurs.js        # outils communs aux minuteurs
    recipe.js           # fiche dynamique, calculateur, choix de l'enseigne, JSON-LD Recipe
```

Chaque recette de `RECIPES` contient :

| Champ | Rôle |
| --- | --- |
| `slug` | Identifiant utilisé dans `?recette=` |
| `name`, `countryCode`, `region` | Nom, pays et région d'origine |
| `image` | Chemin local dans `public/images/recipes/` |
| `description`, `history` | Résumé et contexte historique |
| `difficulty` | `Facile`, `Intermédiaire` ou `Avancé` |
| `prep`, `cook` | Temps de préparation et de cuisson, en minutes |
| `servings` | Nombre de portions de la recette de base |
| `diets` | `vegetarien`, `vegan`, `viande`, `poisson`, `sans-gluten` |
| `ingredients` | `[nom, quantité, unité, coût total en EUR]` |
| `variants` | `[lieu, description de la variante]` |
| `steps` | `[titre, texte, astuce]` |

Les totaux (`totalCost`, `costPerServing`, `totalMin`) sont calculés automatiquement au chargement.
Le coût par pays est la moyenne des `costPerServing` des recettes du pays.

### Ajouter une recette

1. Ajouter une photo dans `public/images/recipes/mon-slug.jpg`.
2. Ajouter l'objet recette dans `RAW_RECIPES` (`src/data/recipes.js`).
3. Ajouter la crédit photo correspondant dans `src/data/image-credits.json`.
4. Relancer `npm run build`.

Le filtre par régime, la recherche, le tri, la fiche, les recettes liées et le coût par pays
prennent la nouvelle recette en compte automatiquement.

## Filtres et recherche

- **Régime** : Tous, Végétarien (inclut vegan), Viande, Poisson, Sans gluten.
- **Pays** : liste générée depuis les recettes.
- **Difficulté** : Facile, Intermédiaire, Avancé.
- **Tri** : A → Z, coût croissant/décroissant, temps croissant, difficulté.
- **Recherche** : nom, pays, région, description, régime et ingrédients.

Le calculateur de portions ajuste les quantités et le coût total de 1 à 12 portions ;
le coût par personne reste constant.

## Choix de l'enseigne

Sur chaque fiche, le bloc « Où faire les courses ? » propose :

- **Meilleur prix** : chaque ingrédient est acheté dans l'enseigne la moins chère, avec le nom
  du magasin affiché sous le prix.
- **E.Leclerc, Lidl, Intermarché, Carrefour** : tout le panier est chiffré dans la même enseigne.

Le panneau « Panier complet par enseigne » classe les quatre enseignes pour la recette et affiche
le gain du mode « meilleur prix » par rapport au panier mono-enseigne le plus avantageux.

Le modèle (`src/data/stores.js`) applique un **écart de prix par rayon** (fruits et légumes,
boucherie, poissonnerie, crémerie, boulangerie, épicerie, cave, épices) au coût de référence
de chaque ingrédient. Les montants restent des **estimations** : ils servent à comparer les
enseignes, pas à garantir un prix en caisse. `npm run validate:data` vérifie que le panier
« meilleur prix » ne dépasse jamais l'enseigne la moins chère.

## Méthode des coûts

Les prix sont des **estimations indicatives en euros, sur la base de supermarchés en France**,
hors énergie et assaisonnement de base. Ils varient selon la saison, la ville et la qualité
des produits. Le coût par pays compare les recettes du catalogue entre elles ; il ne mesure
pas le niveau de vie local.

## Photos et licences

Les 24 photos viennent de **Wikimedia Commons**. Chaque fiche affiche l'auteur, la licence
et un lien vers la page source. La liste complète est disponible sur l'accueil, section
« Crédits photos ».

Les licences utilisées sont principalement CC BY, CC BY-SA, CC0 et KOGL Type 1. Toute
réutilisation doit conserver l'attribution et, pour les licences SA, le partage dans les
mêmes conditions.

## Développement local

```bash
npm install
npm run dev
```

## Build et vérification

```bash
npm run validate:data   # slugs, champs, images, crédits, coûts, régimes
npm run build
npm run preview
```

Le build doit produire `dist/index.html`, `dist/panier.html`, `dist/recette.html` et les
assets hachés dans `dist/assets/`. `validate:data` vérifie aussi que chaque image locale
existe et que chaque recette possède une crédit photo.

## Déploiement Vercel

1. Pousser le dépôt sur GitHub/GitLab/Bitbucket.
2. Sur Vercel : **Add New → Project**, importer le dépôt.
3. Vercel détecte Vite grâce à `vercel.json` :
   - Build command : `npm run build`
   - Output directory : `dist`
   - Install command : `npm install`
4. Déployer, puis renseigner les variables ci-dessous.

### Variables d'environnement

| Variable | Valeur production | Rôle |
| --- | --- | --- |
| `VITE_SITE_URL` | `https://mealcost-vercel.vercel.app` | URL publique canonique, utilisée pour `canonical`, Open Graph et Twitter Card. En preview, laisser vide : l'URL Vercel du déploiement est utilisée automatiquement. |
| `VITE_INDEXABLE` | `true` | Autorise ou bloque l'indexation (`index, follow` / `noindex, nofollow`). Mettre `false` sur les previews. |

`.env.example` documente ces variables. `.gitignore` exclut `.env` et `.env.*` (sauf `.env.example`).

### Base de données / Marketplace

Le projet ne contient ni SQLite ni serveur permanent : **aucun Postgres n'est nécessaire**.
Le Marketplace Vercel ne se justifierait que pour ajouter plus tard des comptes utilisateurs,
des recettes persistées ou un cache de prix.

## SEO

- Métadonnées injectées au build : `canonical`, description, Open Graph, Twitter Card.
- Chaque fiche met à jour dynamiquement son titre, sa description, son `canonical` et ses
  balises Open Graph.
- Un objet **JSON-LD `Recipe`** est généré par fiche (ingrédients, étapes, temps, rendement).
- Les fiches inconnues passent en `noindex, nofollow`.

## Changements effectués

1. **Suppression du CDN Tailwind** au profit de Tailwind compilé par PostCSS.
2. **Build Vite multi-pages** : `index.html`, `panier.html`, `recette.html`.
3. **Images réparées** : remplacement des URLs Google cassées par des photos locales.
4. **Catalogue encyclopédique** : 32 recettes, 21 pays, recherche, filtres et tri.
5. **Fiches dynamiques** : histoire, ingrédients authentiques, variantes, étapes, coût par pays.
6. **Calculateur de portions** de 1 à 12, avec recalcul des quantités et du total.
7. **Photos Wikimedia Commons** avec attribution auteur/licence/source sur chaque fiche.
8. **JSON-LD Recipe** et métadonnées sociales par fiche.
9. **Configuration Vercel** (`vercel.json`) : framework Vite, dossier `dist`, cache long.
10. **`.gitignore`** : `node_modules/`, `dist/`, `build/`, `.vercel/`, `.env`, `.env.*`, logs.
11. **Node fixé** (`.nvmrc` = 22, `engines` dans `package.json`).
12. **Variables SEO** `VITE_SITE_URL` et `VITE_INDEXABLE` ajoutées au projet Vercel.
13. **Choix de l'enseigne** sur chaque fiche : panier mono-magasin (E.Leclerc, Lidl,
    Intermarché, Carrefour) ou meilleur prix ingrédient par ingrédient, avec comparatif des
    paniers et économie affichée.

## Crédits images

Photos : Wikimedia Commons, stockées localement dans `public/images/recipes/`.
Auteurs, licences et pages sources : `src/data/image-credits.json` et section « Crédits photos »
de l'accueil.

## API

Les pages lisent leurs recettes et leurs prix sur l'API FastAPI de `backend/app/main.py`, servie sous `/api` par `api/index.py`.

- `src/data/recipes.js` reste la source des recettes. `npm run export:data` (lancé par le build) génère `backend/app/catalogue.json`, que l'API charge au démarrage. Committez les deux fichiers ensemble.
- Les prix du catalogue sont des estimations par enseigne. Les relevés de `/api/live/tang-freres` et `/api/live/paris-store` viennent d'Open Prices (ODbL).
- L'API publique est en lecture seule : elle n'a pas de comptes utilisateurs et sa base est recréée à chaque démarrage.

En local :

    pip install -r requirements.txt uvicorn
    python -m uvicorn index:app --app-dir api --port 8000
    npm run build && npm run preview
