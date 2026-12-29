// أجزاء HTML مشتركة بين الصفحات.
import { site } from './data/site.js';
import { categories, categoryUrl, cutUrl } from './data/catalog.js';
import { cuts } from './data/cuts.js';

const CONTACT_LABELS = { address: 'العنوان', phone: 'الهاتف', hours: 'أوقات الدوام', email: 'البريد' };
const ARROWS = { right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7' };

export const setTitle = (title) => {
  document.title = title ? `${title} | ${site.fullName}` : `${site.fullName} | من العجين إلى اللقمة الأولى`;
};

export const draftNote = (text) => (site.showDraftNotes ? `<p class="draft">${text}</p>` : '');

export const arrowIcon = (side) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROWS[side]}"/></svg>`;

export const brand = () =>
  site.logo
    ? `<img class="logo" src="${site.logo}" alt="${site.fullName}" width="271" height="203">`
    : `<span>${site.name}</span>`;

export function contactBlock() {
  const rows = Object.entries(site.contact)
    .filter(([, value]) => value)
    .map(([key, value]) => `<div><dt>${CONTACT_LABELS[key]}</dt><dd>${value}</dd></div>`);
  const social = site.social.map((x) => `<a href="${x.url}" rel="noopener">${x.label}</a>`);
  return [
    rows.length ? `<dl class="contact">${rows.join('')}</dl>` : '',
    social.length ? `<p class="social">${social.join('')}</p>` : '',
    rows.length ? '' : draftNote('نسخة تطويرية: العنوان ووسائل التواصل بانتظار بياناتكم المعتمدة.'),
  ].join('');
}

export const foot = () =>
  `<footer class="foot">${brand()}<p>${site.footer.text}</p>${contactBlock()}</footer>`;

// صورة المنتج المقصوصة عن خلفيتها
export function cut(key, alt, className = '') {
  const [width, height] = cuts[key];
  return `<img class="${className}" src="${cutUrl(
    key
  )}" alt="${alt}" width="${width}" height="${height}" draggable="false">`;
}

// روابط بقية الأصناف في آخر الصفحة
export function others(c) {
  const links = categories
    .filter((x) => x !== c)
    .map((x) => `<a href="${categoryUrl(x)}" data-link>${x.name}</a>`);
  return `<nav class="others" aria-label="أصناف أخرى"><h2>أصناف أخرى</h2><div>${links.join('')}</div></nav>`;
}
