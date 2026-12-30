import { saveButton } from '../collection.js';
import { categories, categoryUrl, products, shelfItems } from '../data/catalog.js';
import { captions } from '../data/product-text.js';
import { shotOf } from '../data/editions.js';
import { icon, wheat } from '../icons.js';
import { brand, contactBlock } from '../ui.js';

export const logo = () =>
  `<a class="shop-logo" data-link href="/" aria-label="مخبز نخال، الرئيسية">${brand()}</a>`;
export const shopHeader = () => `
  <div class="shop-width top-line">
    ${logo()}
    <nav aria-label="القائمة الرئيسية">
      <a data-link href="/">الرئيسية</a>
      <a data-link href="/menu/">المخبوزات</a>
      <a data-link href="/story/">حكاية نخال</a>
    </nav>
    <div class="shop-tools">
      <button class="shop-search" data-menu="search" aria-label="البحث في المخبوزات" aria-controls="catalog" aria-haspopup="dialog">
        ${icon('search')}<span>ابحث عن قطعة</span><kbd aria-hidden="true">/</kbd>
      </button>
      <button class="shop-saved" data-menu="saved" aria-label="المفضلة" aria-controls="catalog" aria-haspopup="dialog">
        ${icon('heart')}<b data-saved-count hidden></b>
      </button>
      <button class="shop-drawer" data-menu aria-controls="catalog" aria-haspopup="dialog" aria-label="فتح القائمة">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 5h20M2 12h20M8 19h14"/></svg>
      </button>
    </div>
  </div>`;

function tile(item, heading, eager) {
  return `<article class="pastry-tile" data-key="${item.key}" data-kind="${item.c.slug}">
    <a data-link href="${item.url}">
      <div class="tile-plate"><img src="${shotOf(item)}" alt="" width="1080" height="1080" draggable="false" ${eager ? '' : 'loading="lazy"'} decoding="async"></div>
      <div class="tile-line"><${heading} class="tile-name">${item.title}</${heading}>${icon('arrow')}</div>
      <p>${captions[item.key] ?? item.c.line}</p>
    </a>
    ${saveButton(item)}
  </article>`;
}

export const tiled = (list, { primary = false } = {}) =>
  `<div class="pastry-grid">${list.map((item, i) => tile(item, primary ? 'h2' : 'h3', primary && i < 4)).join('')}</div>`;

// نختار للرفوف صوراً متباينة حتى تظل الأقسام واضحة على الشاشة الضيقة.
const first = [
  'sandwich-brioche',
  'croissant-cheese',
  'cake-chocolate-fruit',
  'kaak-sesame',
  'sweet-cinnamon-roll',
];
const thumbnail = (key) => `/assets/families/${key}.webp`;
export const families = (selected = null, all = false) => `<nav class="families" aria-label="أصناف المخبز">
  ${
    all
      ? `<a href="/menu/" data-link ${!selected ? 'aria-current="page"' : ''}>
    <span class="family-set">${icon('grid')}</span><strong>الكل</strong></a>`
      : ''
  }
  ${categories
    .map(
      (c, i) => `<a data-link href="${categoryUrl(c)}" ${c === selected ? 'aria-current="page"' : ''}>
    <img class="family-picture" src="${thumbnail(first[i])}" alt="" width="240" height="240" draggable="false" decoding="async">
    <strong>${c.name}</strong>${icon('arrow')}
  </a>`,
    )
    .join('')}
</nav>`;

export const bakeryStory = () => `<section class="baker-film shop-width" aria-labelledby="film-head">
    <a href="/story/" data-link class="film-still" aria-label="شاهد حكاية نخال">
      <img src="/assets/hero/still.webp" alt="" loading="lazy" width="1350" height="760">
      <span>${icon('play')}</span>
    </a>
    <div>
      <span class="shop-kicker">${wheat} حكاية نخال</span>
      <h2 id="film-head">من العجين إلى أوّل لقمة</h2>
      <p>شغّل العجّانة، اركب المنطاد مع خبّازنا، وشوف شو خبّى إلك بالفرن.</p>
      <a data-link href="/story/" class="ink-link">ابدأ الحكاية ${icon('arrow')}</a>
    </div>
  </section>`;

export const storeFooter = () => `<footer class="bakery-footer">
    <div class="shop-width">
      <div class="foot-top">${logo()}
        <nav aria-label="روابط المخبز">
          <a data-link href="/menu/">كل المخبوزات</a>
          <a data-link href="/story/">حكاية نخال</a>
          <button data-menu="saved" aria-haspopup="dialog">المفضّلة</button>
          <button data-menu="search" aria-haspopup="dialog">البحث</button>
        </nav>
        <a class="to-start" href="#main" data-start>للأعلى ${icon('arrow')}</a>
      </div>
      ${contactBlock()}
      <div class="foot-note">© مخبز نخال</div>
    </div>
  </footer>`;

export const crumbs = (c, item) => `<nav class="shop-crumb" aria-label="مسار التصفح">
  <a href="/" data-link>الرئيسية</a>${icon('down')}
  ${c ? `<a href="/menu/" data-link>المخبوزات</a>${icon('down')}` : ''}
  ${item ? `<a href="${categoryUrl(c)}" data-link>${c.name}</a>${icon('down')}` : ''}
  <span aria-current="page">${item?.title ?? c?.name ?? 'المخبوزات'}</span>
</nav>`;

export function catalogueHtml(c) {
  const list = c ? shelfItems(c) : products;
  return `<section class="shop-width all-bakes">
    ${crumbs(c)}
    <div class="list-heading">
      <h1>${c?.name ?? 'كل المخبوزات'}<sup>${list.length}</sup></h1>
      <button type="button" class="ink-link" data-menu="search" aria-haspopup="dialog">${icon('search')} بحث</button>
    </div>
    ${families(c, true)}
    ${tiled(list, { primary: true })}
  </section>${storeFooter()}`;
}

export function catalogue(root, c) {
  if (!root.hasAttribute('data-static-catalogue')) {
    root.innerHTML = catalogueHtml(c);
  }

  return { destroy() {} };
}
