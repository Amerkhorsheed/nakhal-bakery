// لكل مسار وثيقة قابلة للمشاركة وقائمة تعمل أيضاً عندما يعطّل الزائر JavaScript.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { categories, categoryUrl, products, productUrl, shelfItems } from '../src/data/catalog.js';
import {
  catalogueTitle,
  editions,
  shopDescription,
  shopPhoto,
  shopTitle,
  shotOf,
} from '../src/data/editions.js';
import { captions } from '../src/data/product-text.js';
import { site } from '../src/data/site.js';
import { brand, contactBlock, cut } from '../src/ui.js';
import { catalogueHtml, shopHeader } from '../src/pages/counter.js';
import { bakeHtml } from '../src/pages/bake-view.js';
import { storefrontHtml } from '../src/pages/storefront-view.js';

const template = readFileSync('dist/index.html', 'utf8');
const files = readdirSync('dist/assets');
const origin = process.env.SITE_ORIGIN ? new URL(process.env.SITE_ORIGIN).origin : '';
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const href = (path) => (origin ? new URL(path, origin).href : path);
const homeModule = files.find((f) => /^home-[\w-]+\.js$/.test(f));
const fontFor = (prefix) => files.find((f) => f.startsWith(prefix) && f.endsWith('.woff2'));
const titleFont = fontFor('aref-ruqaa-arabic-700-');
const kitchen = '/assets/hero/still.webp';
const common = `<a class="paper-brand" href="/">${brand()}</a>`;
const menu = categories.map((c) => `<a href="${categoryUrl(c)}">${c.name}</a>`).join('');

function fallback(title, description, body) {
  return `<section class="paper-view">
    <div>${common}<nav aria-label="الأصناف">${menu}</nav></div>
    <h1>${title}</h1><p>${description}</p>${body}
    ${contactBlock()}
  </section>`;
}
const grid = (cards) => `<div class="paper-grid">${cards.join('')}</div>`;
const card = (name, path, key) => `<a href="${path}">${cut(key, '', '', true)}<strong>${name}</strong></a>`;

let n = 0;
function page({
  path,
  file = path + 'index.html',
  title,
  description,
  image,
  primary,
  content,
  rendered,
  name = 'catalogue',
}) {
  const story = path === '/story/';
  const font = fontFor(story ? 'marhey-arabic-700-' : 'alexandria-arabic-');
  const fullTitle = path === '/' ? `${site.fullName} | ${title}` : `${title} | ${site.fullName}`;
  const meta = [
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${site.fullName}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:image:alt" content="${escape(title)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    origin && path && `<link rel="canonical" href="${href(path)}" />`,
    origin && path && `<meta property="og:url" content="${href(path)}" />`,
    font && `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${font}" />`,
    path === '/' &&
      titleFont &&
      `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${titleFont}" />`,
    story && homeModule && `<link rel="modulepreload" crossorigin href="/assets/${homeModule}" />`,
    primary && `<link rel="preload" as="image" fetchpriority="high" href="${primary}" />`,
  ].filter(Boolean);
  let html = template
    .replace(/<title>.*?<\/title>/, `<title>${escape(fullTitle)}</title>`)
    .replace(/(name="description"\s+content=")[^"]*/, (_, prefix) => prefix + escape(description))
    .replace(/(property="og:title" content=")[^"]*/, (_, prefix) => prefix + escape(fullTitle))
    .replace(/(property="og:image" content=")[^"]*/, (_, prefix) => prefix + href(image))
    .replace('</head>', '  ' + meta.join('\n    ') + '\n  </head>');
  // ترسل الرئيسية والقائمة كمحتوى فعلي، ويضيف المتصفح التفاعل بعد الرسم الأول.
  if (rendered) {
    html = html
      .replace('<body>', `<body data-boutique data-page="${name}">`)
      .replace(
        '<header class="bar">',
        () => `<header class="shop-header">${shopHeader()}</header><header class="bar" hidden>`,
      )
      .replace(/<div class="baking"[\s\S]*?<\/div>/, '')
      .replace('<main id="main"', `<main data-static-${name} id="main"`)
      .replace(/<noscript>[^<]*<\/noscript>/, () => rendered)
      .replace(
        '</head>',
        `<noscript><style>
        .shop-tools,.edition-switch,button[data-menu],.save-item,.bake-actions{display:none!important}
        .top-line{display:flex;justify-content:space-between}
        .top-line nav{display:flex;gap:3.2vw;font-size:clamp(11px,3vw,16px)}
      </style></noscript></head>`,
      );
  } else {
    html = html.replace(
      /<noscript>[^<]*<\/noscript>/,
      () =>
        `<noscript><style>.baking,.bar{display:none}</style>${fallback(title, description, content)}</noscript>`,
    );
  }
  const target = 'dist' + file;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
  n++;
}

const all = grid(categories.map((c) => card(c.name, categoryUrl(c), shelfItems(c)[0].key)));
page({
  path: '/',
  title: shopTitle,
  description: shopDescription,
  image: editions[0].photo,
  primary: editions[0].photo,
  rendered: storefrontHtml(),
  name: 'store',
});
page({
  path: '/menu/',
  title: catalogueTitle,
  description: shopDescription,
  image: editions[1].photo,
  primary: shotOf(products[0]),
  rendered: catalogueHtml(),
});
page({
  path: '/story/',
  title: site.hero.title.join(' '),
  description: 'اكتشف خبز نخال والكروسان والكاتو والكعك والحلويات في رحلة من العجّانة إلى الفرن.',
  image: kitchen,
  primary: kitchen,
  content: all,
});
for (const c of categories) {
  const items = shelfItems(c);
  page({
    path: categoryUrl(c),
    title: c.world,
    description: c.line,
    image: c.image,
    primary: shotOf(items[0]),
    rendered: catalogueHtml(c),
  });
  for (const p of c.products) {
    const variants = items.filter((x) => x.p === p);
    for (const [i, item] of variants.entries()) {
      const path = productUrl(c, p);
      const alternate = i > 0;
      page({
        path: alternate ? item.url : path,
        file: alternate ? `${path}${item.v.slug}.html` : undefined,
        title: item.title,
        description: captions[item.key] ?? c.line,
        image: shopPhoto(item),
        primary: shopPhoto(item),
        name: 'bake',
        rendered: bakeHtml(item, items),
      });
    }
  }
}
page({
  path: null,
  file: '/404.html',
  title: 'هذا الرفّ فارغ',
  description: 'الصفحة غير موجودة. اختر أحد أرفف المخبز.',
  image: kitchen,
  content: all,
});
console.log(`${n} وثيقة ثابتة تشمل المنتجات والأنواع وصفحة الروابط غير الموجودة`);
