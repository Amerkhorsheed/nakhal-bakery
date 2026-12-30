import { products } from '../data/catalog.js';
import { editions } from '../data/editions.js';
import { icon, wheat } from '../icons.js';
import { bakeryStory, families, storeFooter, tiled } from './counter.js';

export const featured = editions.map((e) => ({ ...e, item: products.find((p) => p.key === e.key) }));
const pairKeys = ['croissant-cheese', 'sandwich-brioche', 'cake-chocolate-fruit', 'sweet-cinnamon-roll'];
const pairList = pairKeys.map((key) => products.find((p) => p.key === key));

// ختم دائري مسنن، مطبوع بلون واحد على الورق الأصفر.
const stamp = `<svg class="bake-stamp" viewBox="0 0 124 124" aria-hidden="true" focusable="false">
  <defs>
    <path id="stamp-arc" d="M17 62a45 45 0 1 1 90 0"/>
    <path id="stamp-bottom" d="M11 63a51 51 0 0 0 102 0"/>
  </defs>
  <path fill="var(--stamp)" d="${Array.from({ length: 32 }, (_, i) => {
    const at = (theta, r) =>
      [62 + r * Math.cos(theta), 62 + r * Math.sin(theta)].map((x) => x.toFixed(2)).join(' ');
    const theta = (i * Math.PI) / 16;
    return (
      (i === 0 ? 'M' + at(0, 58) : '') +
      'Q' +
      at(theta + Math.PI / 32, 66) +
      ' ' +
      at(theta + Math.PI / 16, 58)
    );
  }).join('')}Z"/>
  <g stroke="currentColor" fill="none" stroke-width="1.25"><circle r="55" cx="62" cy="62"/><circle r="37" cx="62" cy="62"/></g>
  <g fill="currentColor" text-anchor="middle" direction="ltr">
    <text font-family="Georgia,serif" font-size="12" font-weight="bold" letter-spacing="3.3"><textPath startOffset="50%" href="#stamp-arc">NAKHAL</textPath></text>
    <text font-family="Georgia,serif" font-size="12" font-weight="bold" letter-spacing="3.3"><textPath startOffset="50%" href="#stamp-bottom">BAKERY</textPath></text>
    <path d="M15 55q0 7 6 7-6 0-6 7 0-7-6-7 6 0 6-7Zm94 0q0 7 6 7-6 0-6 7 0-7-6-7 6 0 6-7Z"/>
  </g>
  <g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-12 62 62)">
    <path d="M52 87Q58 67 70 48m-1 3q-2-9 10-16 0 12-10 16Zm-4 7q-7-7-4-17 8 6 4 17Zm-5 10q-8-5-7-15 9 4 7 15Zm-4 10q-10-4-11-14 9 4 11 14Zm10-22q10-8 19-4-7 7-19 4Zm-5 10q10-8 19-4-8 8-19 4Zm-4 10q8-8 18-4-7 8-18 4Z"/>
    <path d="M44 56q0-7-6-7 6 0 6-7 0 7 6 7-6 0-6 7M77 88q0-7-6-7 6 0 6-7 0 7 6 7-6 0-6 7" fill="currentColor" stroke-width=".6"/>
  </g>
</svg>`;
const ink = `<svg class="ink-swipe" viewBox="0 0 225 18" preserveAspectRatio="none" aria-hidden="true"><path d="M1 14Q76-5 222 8Q229 9 218 11Q94 4 5 17Q0 17 1 14Z" fill="currentColor"/><path d="M34 14Q154 6 199 16" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;
export const copy = (e) => `<h1><span>${e.line}</span> <em>${e.signature}${ink}</em></h1>
   <p>${e.note}</p>`;
export const caption = (e) => `<span>${e.item.title}</span><b>${icon('arrow')}</b>`;
export const format = (n) => String(n).padStart(2, '0');
export const slideLabel = (index) => `الصورة ${index + 1} من ${featured.length}`;

export function storefrontHtml(index = 0) {
  const e = featured[index];
  return `<section class="shop-hero" aria-label="من فرن نخال" aria-roledescription="عرض مختارات">
    <div class="morning-copy">
      <span class="shop-kicker">${wheat} من فرن نخال</span>
      <div class="morning-heading" aria-live="polite" aria-atomic="true">${copy(e)}</div>
      <div class="morning-actions">
        <a class="shop-primary" data-link href="/menu/">تصفّح المخبوزات ${icon('arrow')}</a>
        <a class="story-jump" data-link href="/story/"><i>${icon('play')}</i>شاهد الحكاية</a>
      </div>
    </div>
    <div class="morning-image" data-piece="${e.key}">
      <a class="cover-link" data-link href="${e.item.url}" draggable="false">
        <img class="edition-cover" src="${e.photo}" width="1536" height="1024" alt="${e.alt}" fetchpriority="high" draggable="false">
        <div class="edition-link">${caption(e)}</div>
      </a>
      <div class="edition-switch">
        <button data-cycle="-1" aria-label="الصورة السابقة">${icon('arrow')}</button>
        <span class="edition-index" role="img" aria-label="${slideLabel(index)}" dir="ltr"><b>${format(index + 1)}</b><i></i>${format(featured.length)}</span>
        <button data-cycle="1" aria-label="الصورة التالية">${icon('arrow')}</button>
      </div>
      ${stamp}
    </div>
  </section>
  <section class="shop-width bakery-families" aria-label="أصناف المخبز">${families()}</section>
  <section class="shop-width shop-selection" id="selection" aria-labelledby="pair-title">
    <div class="list-heading">
      <h2 id="pair-title">مختارات نخال</h2>
      <a href="/menu/" data-link class="ink-link">عرض الكل ${icon('arrow')}</a>
    </div>
    ${tiled(pairList)}
  </section>
  ${bakeryStory()}${storeFooter()}`;
}
