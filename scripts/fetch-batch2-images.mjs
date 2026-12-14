// Télécharge les photos Wikimedia Commons du lot 2 et prépare leurs crédits.
// Usage : node scripts/fetch-batch2-images.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const UA = {
  'User-Agent': 'MealCost/1.0 (recipe catalogue; https://mealcost-vercel.vercel.app)',
};
const DISHES = [
  ['sauerbraten', 'Sauerbraten', 'Sauerbraten'],
  ['wiener-schnitzel', 'Wiener Schnitzel', 'Wiener Schnitzel'],
  ['moules-frites', 'Moules-frites', 'Moules-frites'],
  ['bacalhau-a-bras', 'Bacalhau à Brás', 'Bacalhau à Brás'],
  ['stamppot', 'Stamppot', 'Stamppot'],
  ['kottbullar', 'Köttbullar', 'Swedish meatballs'],
  ['smorrebrod', 'Smørrebrød', 'Smørrebrød'],
  ['lohikeitto', 'Lohikeitto', 'Lohikeitto salmon soup'],
  ['bortsch', 'Borscht', 'Borscht'],
  ['svickova', 'Svícková', 'Svícková'],
  ['sarmale', 'Sarma (food)', 'Sarmale'],
  ['shopska', 'Shopska salad', 'Shopska salad'],
  ['cevapi', 'Cevapi', 'Cevapi'],
  ['crni-rizot', 'Black risotto', 'Crni rižot'],
  ['iskender-kebab', 'Iskender kebap', 'Iskender kebap'],
  ['ghormeh-sabzi', 'Ghormeh sabzi', 'Ghormeh sabzi'],
  ['shakshuka', 'Shakshouka', 'Shakshouka'],
  ['kibbeh', 'Kibbeh', 'Kibbeh'],
  ['mansaf', 'Mansaf', 'Mansaf'],
  ['koshari', 'Kushari', 'Koshari'],
  ['ojja', 'Ojja', 'Ojja tunisienne'],
  ['chorba-frik', 'Chorba', 'Chorba frik'],
  ['nkatenkwan', 'Nkatenkwan', 'Groundnut soup Ghana'],
  ['nyama-choma', 'Nyama choma', 'Nyama choma'],
  ['bobotie', 'Bobotie', 'Bobotie'],
  ['empanadas', 'Empanada', 'Empanadas argentinas'],
  ['pastel-de-choclo', 'Pastel de choclo', 'Pastel de choclo'],
  ['bandeja-paisa', 'Bandeja paisa', 'Bandeja paisa'],
  ['arepas', 'Arepa', 'Arepas'],
  ['ropa-vieja', 'Ropa vieja', 'Ropa vieja'],
  ['jerk-chicken', 'Jerk (cooking)', 'Jerk chicken'],
  ['griot', 'Griot (food)', 'Griot haïtien'],
  ['gumbo', 'Gumbo', 'Gumbo'],
  ['poutine', 'Poutine', 'Poutine'],
  ['meat-pie', 'Meat pie (Australia and New Zealand)', 'Australian meat pie'],
  ['pavlova', 'Pavlova (food)', 'Pavlova dessert'],
  ['mapo-tofu', 'Mapo doufu', 'Mapo tofu'],
  ['beef-noodle-soup', 'Beef noodle soup', 'Taiwanese beef noodle soup'],
  ['adobo', 'Philippine adobo', 'Philippine adobo'],
  ['nasi-lemak', 'Nasi lemak', 'Nasi lemak'],
  ['rendang', 'Rendang', 'Rendang'],
  ['hainanese-chicken-rice', 'Hainanese chicken rice', 'Hainanese chicken rice'],
  ['mohinga', 'Mohinga', 'Mohinga'],
  ['amok', 'Amok (dish)', 'Amok cambodian'],
  ['momos', 'Momo (food)', 'Momos'],
  ['biryani', 'Biryani', 'Biryani'],
  ['kabuli-pulao', 'Kabuli pulao', 'Kabuli pulao'],
  ['khachapuri', 'Khachapuri', 'Khachapuri'],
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

const api = async (url) => {
  const response = await fetch(url, { headers: UA });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

const commonsInfo = async (file) => {
  const data = await api(
    `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      `File:${file}`,
    )}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1400&format=json`,
  );
  return Object.values(data.query.pages)[0]?.imageinfo?.[0] ?? null;
};

const searchFile = async (query) => {
  const data = await api(
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      `filetype:bitmap ${query}`,
    )}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1400&format=json`,
  );
  return Object.values(data.query?.pages ?? {}).map((page) => ({ page, info: page.imageinfo?.[0] }));
};

const usable = (info) => {
  const license = strip(info?.extmetadata?.LicenseShortName?.value ?? '');
  const width = info?.width ?? 0;
  return width >= 700 && !/fair use|copyright|non-free/i.test(license) && license.length > 0;
};

const results = [];
for (const [slug, wikiTitle, searchQuery] of DISHES) {
  let file = null;
  let info = null;
  try {
    const data = await api(
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
        wikiTitle,
      )}&prop=pageimages&pithumbsize=1400&format=json&redirects=1`,
    );
    const page = Object.values(data.query?.pages ?? {})[0];
    if (page?.pageimage) {
      info = await commonsInfo(page.pageimage);
      if (info && usable(info)) file = page.pageimage;
    }
  } catch (error) {
    console.log(`${slug}: wikipedia ${error.message}`);
  }

  if (!file) {
    try {
      const candidates = await searchFile(searchQuery);
      const match = candidates.find(({ info }) => info && usable(info));
      if (match) {
        file = match.page.title.replace(/^File:/, '');
        info = match.info;
      }
    } catch (error) {
      console.log(`${slug}: commons ${error.message}`);
    }
  }

  if (!file || !info) {
    console.log(`? ${slug}: aucune image`);
    continue;
  }

  const url = info.thumburl || info.url;
  const response = await fetch(url, { headers: UA });
  if (!response.ok) {
    console.log(`? ${slug}: téléchargement ${response.status}`);
    continue;
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(fileURLToPath(new URL(`../public/images/recipes/${slug}.jpg`, import.meta.url)), buffer);
  const credit = {
    license: strip(info.extmetadata?.LicenseShortName?.value) || 'Wikimedia Commons',
    file: file.replace(/ /g, '_'),
    title: wikiTitle,
    source: `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle.replace(/ /g, '_'))}`,
    slug,
    licenseUrl: strip(info.extmetadata?.LicenseUrl?.value) || '',
    descriptionUrl: info.descriptionurl,
    artist: strip(info.extmetadata?.Artist?.value) || 'Wikimedia Commons',
  };
  results.push(credit);
  console.log(`? ${slug} · ${file} · ${credit.license} · ${Math.round(buffer.length / 1024)} Ko`);
}

mkdirSync(fileURLToPath(new URL('../src/data', import.meta.url)), { recursive: true });
writeFileSync(
  fileURLToPath(new URL('../src/data/image-credits-batch2.json', import.meta.url)),
  `${JSON.stringify(results, null, 2)}\n`,
);
console.log(`\n${results.length}/${DISHES.length} images prêtes.`);
