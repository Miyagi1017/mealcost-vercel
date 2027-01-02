import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { RECIPES } from './src/data/recipes.js';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));

const PAGES = {
  '/index.html': {
    path: '/',
    title: 'MealCost — Recettes & coût par portion',
    description:
      '529 recettes du monde avec leur coût par portion, leurs ingrédients, un guide de cuisson et des minuteurs.',
  },
  '/minuteur.html': {
    path: '/minuteur.html',
    title: 'MealCost — Guide & minuteur de cuisson',
    description: 'Minuteurs, étapes et conseils de dressage pour 529 recettes du monde.',
  },
  '/recette.html': {
    path: '/recette.html',
    title: 'MealCost — Fiche recette',
    description:
      'Histoire, ingrédients authentiques, variantes locales, étapes et coût par portion d’une recette traditionnelle.',
  },
};

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

// JSON-LD sûr à insérer dans une balise <script> (échappe le '<' qui pourrait fermer la balise).
const jsonLdScript = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

// SEO complet d'une page recette, baké au build (prérendu pour les robots sans JS).
// Reprend la même logique que src/js/recipe.js (title, canonical, OG, JSON-LD Recipe).
function recipeSeoHead(recipe, siteUrl) {
  const url = `${siteUrl}/recette/${recipe.slug}.html`;
  const title = `${recipe.name} — ${recipe.country} | MealCost`;
  const desc = recipe.description ?? '';
  const image = `${siteUrl}${recipe.image}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.name,
    image: [image],
    description: desc,
    recipeCuisine: recipe.country,
    recipeCategory: (recipe.diets ?? []).join(', '),
    keywords: [recipe.name, recipe.country, recipe.region, ...(recipe.diets ?? [])]
      .filter(Boolean)
      .join(', '),
    prepTime: `PT${recipe.prep}M`,
    cookTime: `PT${recipe.cook}M`,
    totalTime: `PT${recipe.totalMin}M`,
    recipeYield: `${recipe.servings} portions`,
    recipeIngredient: (recipe.ingredients ?? []).map(
      (ing) => `${ing.qty} ${ing.unit} ${ing.name}`,
    ),
    recipeInstructions: (recipe.steps ?? []).map(([stepTitle, text], i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: stepTitle,
      text,
    })),
    author: { '@type': 'Organization', name: 'MealCost' },
  };
  const tags = [
    `<meta name="description" content="${escapeHtml(desc)}">`,
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta name="robots" content="index, follow">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="MealCost">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(desc)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    `<meta property="og:image:alt" content="${escapeHtml(recipe.name)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(desc)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
    jsonLdScript(jsonLd),
    // Permet à recipe.js d'afficher la bonne recette sur l'URL propre /recette/<slug>.html.
    // Balise meta plutôt qu'un script en ligne : la CSP (script-src 'self') bloque les scripts en ligne.
    `<meta name="mealcost-slug" content="${escapeHtml(recipe.slug)}">`,
  ].join('\n    ');
  return { title, tags };
}

function siteMetaPlugin(env) {
  const configuredUrl = env.VITE_SITE_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  const fallback =
    process.env.VERCEL_ENV === 'production'
      ? 'https://mealcost.vercel.app'
      : 'http://localhost:5173';
  const siteUrl = (configuredUrl || vercelUrl || fallback).replace(/\/+$/, '');

  const indexable =
    env.VITE_INDEXABLE === undefined
      ? process.env.VERCEL_ENV !== 'preview'
      : env.VITE_INDEXABLE !== 'false';

  return {
    name: 'mealcost-site-meta',
    generateBundle() {
      const paths = [
        '/',
        '/minuteur.html',
        '/mentions-legales.html',
        '/confidentialite.html',
        '/contact.html',
        ...RECIPES.map(({ slug }) => `/recette/${slug}.html`),
      ];
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((path) => `  <url><loc>${escapeHtml(siteUrl + path)}</loc></url>`).join('\n')}\n</urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: indexable ? `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n',
      });
    },

    // Prérendu SEO : une page statique par recette (/recette/<slug>.html) avec title,
    // meta, canonical, OG et JSON-LD Recipe déjà en dur, pour les robots qui n'exécutent
    // pas le JavaScript. Les pages chargent le même bundle et s'hydratent via la balise meta mealcost-slug.
    // writeBundle (après écriture sur disque) : recette.html y est garanti présent.
    writeBundle(options) {
      const outDir = options.dir ?? 'dist';
      const basePath = join(outDir, 'recette.html');
      if (!existsSync(basePath)) return;
      const base = readFileSync(basePath, 'utf8');
      const recetteDir = join(outDir, 'recette');
      mkdirSync(recetteDir, { recursive: true });
      for (const recipe of RECIPES) {
        const { title, tags } = recipeSeoHead(recipe, siteUrl);
        const html = base
          .replace('<title>MealCost — Fiche recette</title>', `<title>${escapeHtml(title)}</title>`)
          .replace(/\s*<meta name="description"[^>]*>/, '')
          .replace('</head>', `    ${tags}\n  </head>`);
        writeFileSync(join(recetteDir, `${recipe.slug}.html`), html);
      }
    },
    transformIndexHtml(html, ctx) {
      // recette.html : le SEO par recette est baké au build (voir generateBundle →
      // /recette/<slug>.html). On laisse la page de base sobre, sans meta générique trompeuse.
      if (ctx.path === '/recette.html') return html;

      const page = PAGES[ctx.path] ?? PAGES['/index.html'];
      const canonical = `${siteUrl}${page.path}`;
      const image = `${siteUrl}/images/ramen-miso.jpg`;

      const tags = [
        `<link rel="canonical" href="${escapeHtml(canonical)}">`,
        `<meta name="description" content="${escapeHtml(page.description)}">`,
        `<meta name="robots" content="${indexable ? 'index, follow' : 'noindex, nofollow'}">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:site_name" content="MealCost">`,
        `<meta property="og:title" content="${escapeHtml(page.title)}">`,
        `<meta property="og:description" content="${escapeHtml(page.description)}">`,
        `<meta property="og:url" content="${escapeHtml(canonical)}">`,
        `<meta property="og:image" content="${escapeHtml(image)}">`,
        `<meta property="og:image:alt" content="Ramen miso et œuf mollet">`,
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:title" content="${escapeHtml(page.title)}">`,
        `<meta name="twitter:description" content="${escapeHtml(page.description)}">`,
        `<meta name="twitter:image" content="${escapeHtml(image)}">`,
        // JSON-LD WebSite sur l'accueil (contexte du site + barre de recherche Google).
        ctx.path === '/index.html'
          ? jsonLdScript({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'MealCost',
              url: `${siteUrl}/`,
              description: PAGES['/index.html'].description,
              inLanguage: 'fr',
              potentialAction: {
                '@type': 'SearchAction',
                target: `${siteUrl}/?q={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            })
          : '',
      ]
        .filter(Boolean)
        .join('\n    ');

      return html.replace('</head>', `    ${tags}\n  </head>`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [siteMetaPlugin(env)],
    server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
    preview: { proxy: { '/api': 'http://127.0.0.1:8000' } },
    build: {
      rollupOptions: {
        input: {
          main: here('./index.html'),
          minuteur: here('./minuteur.html'),
          recette: here('./recette.html'),
        },
      },
    },
  };
});
