import { productActions } from '../collection.js';
import { categoryUrl } from '../data/catalog.js';
import { captions, pairings } from '../data/product-text.js';
import { editorial, shopPhoto, shotOf } from '../data/editions.js';
import { icon, wheat } from '../icons.js';
import { crumbs, storeFooter, tiled } from './counter.js';
import { knownHtml, lensHtml } from './product-view.js';

export const pictures = (item) => [...new Set([shopPhoto(item), shotOf(item)])];
export function describe(item, items) {
  const versions = items.filter((x) => x.p === item.p);
  return `
    <a class="shop-kicker" href="${categoryUrl(item.c)}" data-link>${wheat} ${item.c.name}</a>
    <h1>${item.v ? item.p.name : item.title}</h1>
    <p class="bake-caption">${captions[item.key] ?? item.c.line}</p>
    ${
      versions.length > 1
        ? `<div class="select-type" role="group" aria-label="اختر النوع">
      ${versions.map((x) => `<a href="${x.url}" aria-current="${x === item}" data-variant="${items.indexOf(x)}">${x.v.name}</a>`).join('')}
    </div>`
        : ''
    }
    <div class="bake-actions">
      <button class="shop-primary" data-inspect aria-haspopup="dialog">${icon('zoom')} نظرة عن قرب</button>
      ${productActions(item)}
    </div>
    ${
      pairings[item.key]
        ? `<div class="serving"><span>${icon('serve')}</span>
      <p><strong>اقتراح للتقديم</strong>${pairings[item.key]}</p>
    </div>`
        : ''
    }
    ${knownHtml(item.p.info)}
  `;
}

export function thumbnails(photos) {
  if (photos.length < 2) return '';
  return photos
    .map(
      (src, i) => `
    <a href="${src}" data-photo="${i}" aria-current="${i === 0}" aria-label="${i ? 'صورة القطعة' : 'اقتراح التقديم'}"><img src="${src}" width="88" height="64" alt=""></a>`,
    )
    .join('');
}
export const related = (item, items) => tiled(items.filter((x) => x.key !== item.key));

export function bakeHtml(current, items) {
  const { c } = current;
  const photos = pictures(current);
  return `<div class="shop-width bake" data-piece="${current.key}">
    <div class="detail-crumb">${crumbs(c, current)}</div>
    <section class="bake-layout" aria-label="تفاصيل القطعة">
      <div class="bake-facts" aria-live="polite">${describe(current, items)}</div>
      <div class="bake-gallery${photos.length > 1 ? ' has-photos' : ''}">
        <a class="full-photo" href="${photos[0]}" data-inspect aria-label="تكبير الصورة" aria-haspopup="dialog">
          <img class="detail-shot" draggable="false" alt="${editorial(current)?.alt ?? current.title}" src="${photos[0]}" width="1080" height="1080" fetchpriority="high">
          <span>${icon('zoom')}</span>
        </a>
        <div class="detail-pictures">${thumbnails(photos)}</div>
      </div>
    </section>
    <section class="bake-other" aria-label="قطع أخرى">
      <div class="list-heading"><h2>جرّب أيضاً</h2><a class="ink-link" href="${categoryUrl(c)}" data-link>كل ${c.name} ${icon('arrow')}</a></div>
      <div class="shelf-links">${related(current, items)}</div>
    </section>
    ${lensHtml(c)}
  </div>${storeFooter()}`;
}
