# MealCost

Site vitrine / démo de calcul du coût par portion de recettes, prêt à déployer sur Vercel.

## Stack

- **Vite** (build multi-pages, sortie statique dans `dist/`)
- **Tailwind CSS 3** compilé au build (plus de CDN)
- **HTML + JavaScript vanilla** (calcul du coût par portion, navigation, animations CSS)

Aucune base de données, aucun serveur Node persistant, aucune API : le site est entièrement statique.

## Pages

| URL | Contenu |
| --- | --- |
| `/` | Accueil et liste des recettes |
| `/panier.html` | Panier optimisé multi-magasins |
| `/recette.html` | Recette étape par étape avec calculateur de portions |

## Développement local

```bash
npm install
npm run dev
```

## Build et vérification

```bash
npm run build
npm run preview
```

Le build doit produire `dist/index.html`, `dist/panier.html`, `dist/recette.html` et les assets hachés dans `dist/assets/`.

## Déploiement Vercel

1. Pousser le dossier dans un dépôt Git (GitHub/GitLab/Bitbucket).
2. Sur Vercel : **Add New → Project**, importer le dépôt.
3. Vercel détecte Vite grâce à `vercel.json` :
   - Build command : `npm run build`
   - Output directory : `dist`
   - Install command : `npm install`
4. Déployer, puis renseigner les deux variables d'environnement ci-dessous.

### Variables d'environnement

| Variable | Valeur production | Rôle |
| --- | --- | --- |
| `VITE_SITE_URL` | `https://mealcost-vercel.vercel.app` | URL publique canonique, utilisée pour `canonical`, Open Graph et Twitter Card. En preview, laisser vide : l'URL Vercel du déploiement est utilisée automatiquement. |
| `VITE_INDEXABLE` | `true` | Autorise ou bloque l'indexation (`index, follow` / `noindex, nofollow`). Mettre `false` sur les previews pour éviter le contenu dupliqué. |

`.env.example` documente ces variables. `.gitignore` exclut `.env` et `.env.*` (sauf `.env.example`).

### Base de données / Marketplace

Le projet d'origine ne contient ni SQLite ni serveur permanent : il n'y a donc **pas de Postgres à provisionner**. Le passage au Marketplace Vercel ne se justifierait que pour ajouter plus tard des comptes utilisateurs, des recettes persistées ou un cache de prix.

## Changements effectués pour le déploiement

1. **Suppression du CDN Tailwind** (`cdn.tailwindcss.com`) au profit de Tailwind compilé par PostCSS. Le CDN est réservé au prototypage et affiche un avertissement en production.
2. **Ajout d'un vrai build Vite multi-pages** : les trois fichiers `code.html` imbriqués ont été remontés à la racine (`index.html`, `panier.html`, `recette.html`) pour qu'ils soient servis aux bonnes URL.
3. **Images réparées** : les URLs `lh3.googleusercontent.com` du ZIP renvoyaient une page de connexion Google (images cassées). Elles sont remplacées par des photos locales dans `public/images/` (Unsplash).
4. **Navigation corrigée** : les liens morts `#home`, `#shopping` et `#recipes` pointent désormais vers les vraies pages ; le titre de la recette Ramen mène à `/recette.html`.
5. **Configuration Vercel** (`vercel.json`) : framework Vite, dossier `dist`, cache long pour les assets.
6. **`.gitignore`** : `node_modules/`, `dist/`, `build/`, `.vercel/`, `.env`, `.env.*`, logs et fichiers système.
7. **Version Node fixée** (`.nvmrc` = 22, `engines` dans `package.json`) pour des builds reproductibles.
8. **Métadonnées SEO/partage** injectées au build : `canonical`, Open Graph et Twitter Card, pilotées par `VITE_SITE_URL` et `VITE_INDEXABLE`.

## Crédits images

Photos : Unsplash (licence Unsplash), stockées localement dans `public/images/`.
