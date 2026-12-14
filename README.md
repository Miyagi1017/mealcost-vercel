# MealCost

Recettes, coût par portion et minuteur de cuisson. Mise en page exportée depuis Google Stitch.

- `/` : accueil, 3 recettes, coûts, ingrédients et guide de cuisson
- `/minuteur.html` : minuteurs par élément et conseils de dressage
- `docs/mealcost_design_system.md` : design system

Site statique : Vite et Tailwind CSS 3, aucune base de données.

```bash
npm install
npm run dev
npm run build
```

Vercel publie `main` automatiquement. Variables : voir `.env.example`.

L'encyclopédie précédente (24 recettes, fiches, liste de courses) est conservée sous le tag
`avant-mise-en-page-stitch`.
