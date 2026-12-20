# MealCost

Recettes, coût par portion et minuteur de cuisson. Mise en page exportée depuis Google Stitch.

- `/` : accueil, 440 recettes, coûts, ingrédients et guide de cuisson
- `/recette.html?recette=<slug>` : fiche complète (histoire, variantes, portions ajustables, prix par enseigne)
- `/minuteur.html` : minuteurs par élément et conseils de dressage
- `docs/mealcost_design_system.md` : design system

Les pages sont celles de l'export Stitch. Leurs 3 plats sont écrits dans le HTML ; les 77 autres
viennent de l'API FastAPI `/api/catalogue` (`backend/app`, `api/index.py`, lecture seule) et sont
ajoutés par `src/js/accueil.js` et `src/js/minuteur.js`.

- `src/data/recipes.js`, `src/data/recipes-batch2.js` : recettes
- `src/data/cuisson.js` : minuteurs et dressage
- `src/data/stores.js` : 6 enseignes et écarts de prix par rayon (estimations)

Les enseignes comparées sont Lidl, E.Leclerc, Intermarché, Carrefour, Tang Frères et
Paris Store. Les deux dernières sont des épiceries asiatiques, modélisées comme moins
chères sur l'épicerie, les nouilles, le riz, les sauces, les épices et les légumes, et
plus chères sur la crémerie, la boulangerie et la cave.

Après une modification : `npm run validate:data`. `npm run build` régénère `backend/app/catalogue.json`.
En local, l'API doit tourner sur le port 8000 : `uvicorn index:app --app-dir api --port 8000`.

Pages : Vite et Tailwind CSS 3.

```bash
npm install
npm run dev
npm run build
```

Vercel publie `main` automatiquement. Variables : voir `.env.example`.

L'encyclopédie précédente (24 recettes, fiches, liste de courses) est conservée sous le tag
`avant-mise-en-page-stitch`.
