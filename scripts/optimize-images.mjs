// Crée deux versions WebP légères de chaque photo locale (480 et 960 px de large),
// à côté du JPEG d'origine. Le site les sert selon la taille d'affichage (voir photo() dans src/js/format.js).
// À relancer après l'ajout de photos : npm run images
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const FOLDERS = ['public/images', 'public/images/recipes'];
const WIDTHS = [480, 960];

let created = 0;
for (const folder of FOLDERS) {
  for (const file of await readdir(folder)) {
    if (!/\.jpe?g$/i.test(file)) continue;
    const source = path.join(folder, file);
    const base = source.replace(/\.jpe?g$/i, '');
    for (const width of WIDTHS) {
      const target = `${base}-${width}.webp`;
      if (existsSync(target)) continue;
      await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 72 }).toFile(target);
      created += 1;
    }
  }
}
console.log(`${created} images WebP créées.`);
