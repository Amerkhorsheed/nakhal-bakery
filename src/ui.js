import { site } from './data/site.js';
import { categories, categoryUrl, cutUrl, shelfItems } from './data/catalog.js';
import { cuts } from './data/cuts.js';
import { icon, wheat } from './icons.js';

export const setTitle = (title) => {
  document.title = title ? `${title} | ${site.fullName}` : `${site.fullName} | من العجين إلى أوّل لقمة`;
};

export const arrowIcon = (side) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${
    side === 'right' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'
  }"/></svg>`;

export const brand = () =>
  site.logo
    ? `<img class="logo" src="${site.logo}" alt="${site.fullName}" width="271" height="203">`
    : `<span>${site.name}</span>`;

export function contactBlock() {
  const { phone, address, map, hours, email } = site.contact;
  const directions =
    map || (address && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address));
  const links = [
    directions &&
      `<a href="${directions}" target="_blank" rel="noopener">${icon('pin')}${address || 'موقع المخبز'}</a>`,
    phone &&
      `<a href="tel:${phone.replace(/[^\d+]/g, '')}">${icon('phone')}<bdi dir="ltr">${phone}</bdi></a>`,
    hours && `<span>${icon('clock')}${hours}</span>`,
    email && `<a href="mailto:${email}">${icon('mail')}${email}</a>`,
    ...site.social.map((x) => `<a href="${x.url}" rel="noopener">${x.label}</a>`),
  ].filter(Boolean);
  return links.length ? `<div class="contact">${links.join('')}</div>` : '';
}

export const foot = () => `<footer class="foot">
  <a href="/" data-link data-shop aria-label="مخبز نخال، الرئيسية">${brand()}</a>
  <div><p>احفظ قطعك المفضّلة وشاركها مع من تحبّ.</p>${contactBlock()}</div>
  <div class="foot-actions">
    <button class="btn outline" data-menu="saved" aria-haspopup="dialog">${icon('heart')} مفضّلتي</button>
    <a href="/story/" data-nav="top">العودة لبداية الحكاية ${icon('restart')}</a>
  </div>
</footer>`;

export function cut(key, alt, className = '', lazy = false) {
  const [width, height] = cuts[key];
  return `<img class="${className}" src="${cutUrl(key)}" alt="${alt}" width="${width}" height="${height}" draggable="false" ${lazy ? 'loading="lazy" decoding="async"' : ''}>`;
}

export function others(c) {
  const links = categories
    .filter((x) => x !== c)
    .map(
      (x) =>
        `<a data-kind="${x.slug}" href="${categoryUrl(x)}" data-link>
          <img src="${x.image}" alt="" width="1012" height="1012" loading="lazy" decoding="async">
          <span><strong>${x.name}</strong><small>${shelfItems(x).length} خيارات</small></span>
          ${icon('arrow')}
        </a>`,
    );
  return `<nav class="others" aria-label="أصناف أخرى"><h2>${wheat} أصناف أخرى</h2><div>${links.join('')}</div></nav>`;
}
