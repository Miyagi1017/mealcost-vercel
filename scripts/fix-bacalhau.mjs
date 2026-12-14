// Remplace la photo de bacalhau à Brás (l'ancienne montrait un carnaval).
import { readFileSync, writeFileSync } from 'node:fs';

const UA = {
  'User-Agent': 'MealCost/1.0 (recipe catalogue; https://mealcost-vercel.vercel.app)',
};
const file = 'Bacalhau a Bras.jpg';
const data = await (
  await fetch(
    `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      `File:${file}`,
    )}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1400&format=json`,
    { headers: UA },
  )
).json();
const info = Object.values(data.query?.pages ?? {})[0]?.imageinfo?.[0];
const response = await fetch(info.thumburl || info.url, { headers: UA });
writeFileSync('public/images/recipes/bacalhau-a-bras.jpg', Buffer.from(await response.arrayBuffer()));

const strip = (html = '') =>
  String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const path = 'src/data/image-credits-batch2.json';
const credits = JSON.parse(readFileSync(path, 'utf8'));
const index = credits.findIndex((credit) => credit.slug === 'bacalhau-a-bras');
credits[index] = {
  license: strip(info.extmetadata?.LicenseShortName?.value),
  file: file.replace(/ /g, '_'),
  title: 'Bacalhau à Brás',
  source: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`,
  slug: 'bacalhau-a-bras',
  licenseUrl: strip(info.extmetadata?.LicenseUrl?.value),
  descriptionUrl: info.descriptionurl,
  artist: strip(info.extmetadata?.Artist?.value),
};
writeFileSync(path, `${JSON.stringify(credits, null, 2)}\n`);
console.log('updated', credits[index].license, credits[index].artist.slice(0, 60));
