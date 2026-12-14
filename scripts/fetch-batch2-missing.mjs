// Complète les 6 photos manquantes du lot 2.
// Usage : node scripts/fetch-batch2-missing.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const UA = {
  'User-Agent': 'MealCost/1.0 (recipe catalogue; https://mealcost-vercel.vercel.app)',
};
const FILES = [
  ['kottbullar', 'Köttbullar', 'Kottbullar.jpg'],
  ['smorrebrod', 'Smørrebrød', 'Smørrebrød. Rejemad på franskbrød fra Hallernes Smørrebrød. Torvehallerne i København. Foto Hans Christian Hansen.jpg'],
  ['svickova', 'Svíčková', 'Svíčková na smetaně.JPG'],
  ['crni-rizot', 'Crni rižot', 'Risotto al nero di seppia.jpg'],
  ['ojja', 'Ojja', 'Ojja merguez, Tunisie, avril 2019.jpg'],
  ['kabuli-pulao', 'Kabuli pulao', 'Kabuli Pulao.JPG'],
];

const strip = (html = '') =>
  String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const creditsPath = fileURLToPath(new URL('../src/data/image-credits-batch2.json', import.meta.url));
const credits = JSON.parse(readFileSync(creditsPath, 'utf8'));
const known = new Set(credits.map((credit) => credit.slug));

for (const [slug, title, file] of FILES) {
  if (known.has(slug)) {
    console.log(`= ${slug}: déjà présent`);
    continue;
  }
  const data = await (
    await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
        `File:${file}`,
      )}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1400&format=json`,
      { headers: UA },
    )
  ).json();
  const info = Object.values(data.query?.pages ?? {})[0]?.imageinfo?.[0];
  if (!info) {
    console.log(`✗ ${slug}: introuvable`);
    continue;
  }
  const url = info.thumburl || info.url;
  const response = await fetch(url, { headers: UA });
  if (!response.ok) {
    console.log(`✗ ${slug}: téléchargement ${response.status}`);
    continue;
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(fileURLToPath(new URL(`../public/images/recipes/${slug}.jpg`, import.meta.url)), buffer);
  credits.push({
    license: strip(info.extmetadata?.LicenseShortName?.value) || 'Wikimedia Commons',
    file: file.replace(/ /g, '_'),
    title,
    source: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`,
    slug,
    licenseUrl: strip(info.extmetadata?.LicenseUrl?.value) || '',
    descriptionUrl: info.descriptionurl,
    artist: strip(info.extmetadata?.Artist?.value) || 'Wikimedia Commons',
  });
  console.log(`✓ ${slug} · ${file} · ${Math.round(buffer.length / 1024)} Ko`);
}

writeFileSync(creditsPath, `${JSON.stringify(credits, null, 2)}\n`);
console.log(`${credits.length} crédits lot 2.`);
