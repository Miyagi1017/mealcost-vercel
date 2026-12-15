import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { RECIPES } from './src/data/recipes.js';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));

const PAGES = {
  '/index.html': {
    path: '/',
    title: 'MealCost — Recettes & coût par portion',
    description:
      '180 recettes du monde avec leur coût par portion, leurs ingrédients, un guide de cuisson et des minuteurs.',
  },
  '/minuteur.html': {
    path: '/minuteur.html',
    title: 'MealCost — Guide & minuteur de cuisson',
    description: 'Minuteurs, étapes et conseils de dressage pour 180 recettes du monde.',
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
      const paths = ['/', '/minuteur.html', ...RECIPES.map(({ slug }) => `/recette.html?recette=${slug}`)];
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
    transformIndexHtml(html, ctx) {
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
      ].join('\n    ');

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
