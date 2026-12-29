// بعد البناء: نسخة index.html لكل صنف ومنتج، كي تعمل الروابط المباشرة على أي استضافة ثابتة.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { categories, categoryUrl, productUrl } from '../src/data/catalog.js';
import { site } from '../src/data/site.js';

const html = readFileSync('dist/index.html', 'utf8');
const page = (url, title, image) => {
  mkdirSync(`dist${url}`, { recursive: true });
  writeFileSync(
    `dist${url}index.html`,
    html
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/(property="og:title" content=")[^"]*/, `$1${title}`)
      .replace(/(property="og:image" content=")[^"]*/, `$1${image}`)
  );
};
let n = 0;
for (const c of categories) {
  page(categoryUrl(c), `${c.world} | ${site.fullName}`, c.image);
  n++;
  for (const p of c.products) {
    page(productUrl(c, p), `${p.name}، ${c.name} | ${site.fullName}`, p.image);
    n++;
  }
}
writeFileSync('dist/404.html', html);
console.log(`${n} صفحة برابط مباشر`);
