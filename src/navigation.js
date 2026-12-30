import { collections, resetPicks, sharedItems } from './collection.js';
import { categories, categoryUrl, shelfItems } from './data/catalog.js';
import { chapters } from './data/site.js';
import { explorer } from './explorer.js';
import { icon, wheat } from './icons.js';
import { motionControl } from './lib/dom.js';
import { shopHeader } from './pages/counter.js';
import { brand, cut } from './ui.js';

export const chapterLinks = () =>
  chapters.map(([key, title]) => `<a href="/story/#${key}" data-nav="${key}">${title}</a>`).join('');

export function markChapter(key) {
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === key && !link.classList.contains('brand'))
      link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function categoryLinks(oven) {
  return categories
    .map((c, i) => {
      const item = shelfItems(c)[0];
      return `<a href="${categoryUrl(c)}" data-kind="${c.slug}" data-link style="--order:${i}">
      ${cut(item.key, '')}
      <span><strong>${c.name}</strong>${oven ? icon('arrow') : `<small>${c.line}</small>`}</span>
      ${oven ? '' : icon('arrow')}
    </a>`;
    })
    .join('');
}

function ovenHtml() {
  return `<section class="catalog-sheet">
    <div class="catalog-head">
      <h2 id="menu-title">${wheat} من فرن نخال</h2>
      <button class="round" data-close aria-label="إغلاق القائمة" autofocus>${icon('close')}</button>
    </div>
    <nav class="catalog-links" aria-label="رفوف المخبز">${categoryLinks(true)}</nav>
    <div class="oven-door" aria-hidden="true"><div class="oven-handle"></div><div class="oven-glass"></div></div>
  </section>`;
}

const menu = document.getElementById('catalog');
let current;
function open(options = {}) {
  const oven = options.view === 'oven';
  if (menu.open) return;
  menu.classList.toggle('from-oven', oven);
  if (oven) {
    menu.innerHTML = ovenHtml();
    current = { snapshot: () => ({ view: 'oven' }) };
  } else {
    const stops = document.body.hasAttribute('data-boutique')
      ? '<a href="/" data-link>الرئيسية</a><a href="/menu/" data-link>كل المخبوزات</a><a href="/story/" data-link>حكاية نخال</a>'
      : chapterLinks();
    current = explorer(menu, { ...options, links: categoryLinks(false), stops });
  }
  markChapter(document.querySelector('.bar nav [aria-current]')?.dataset.nav);
  menu.querySelectorAll('.catalog-links [data-kind]').forEach((a) => {
    if (location.pathname.startsWith(a.pathname)) a.setAttribute('aria-current', 'page');
  });
  menu.showModal();
  menu.scrollTop = 0;
  current.restore?.();
}

export function restoreCatalog() {
  const state = history.state?.catalog;
  if (state) {
    const { catalog, ...rest } = history.state;
    history.replaceState(rest, '');
    open(state);
  } else if (sharedItems().length) open({ view: 'picks' });
}

export function headerFor(boutique, name) {
  document.querySelector('.bar').hidden = boutique;
  document.querySelector('.shop-header').hidden = !boutique;
  document.body.toggleAttribute('data-boutique', boutique);
  document.querySelector('meta[name=theme-color]').content = boutique ? '#faf8f0' : '#2a1a10';
  document.querySelectorAll('.top-line nav a').forEach((el) => {
    const active =
      (name === 'store' && el.getAttribute('href') === '/') ||
      (['catalogue', 'bake'].includes(name) && el.getAttribute('href') === '/menu/');
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

export function navigation(refresh) {
  const bar = document.querySelector('.bar');
  let shop = document.querySelector('.shop-header');
  if (!shop) {
    shop = document.createElement('header');
    shop.className = 'shop-header';
    shop.hidden = true;
    shop.innerHTML = shopHeader();
    bar.before(shop);
  }
  bar.innerHTML = `
    <a class="brand" href="/" data-link data-shop aria-label="مخبز نخال، الرئيسية">${brand()}</a>
    <nav aria-label="محطات الحكاية">${chapterLinks()}</nav>
    <div class="bar-actions">
      <button class="menu-open" data-menu aria-controls="catalog" aria-haspopup="dialog">${icon('bakery')}<span>المخبوزات</span></button>
      <button class="round saved-open" data-menu="saved" title="المفضلة" aria-controls="catalog" aria-haspopup="dialog">${icon('heart')}<b data-saved-count hidden></b></button>
      <button class="round motion">${icon('pause')}${icon('play')}</button>
    </div>`;
  motionControl(bar.querySelector('.motion'), refresh);
  collections();
  // التمرير بين قطع الرفّ يثبّت مشهد المنتج. نكثّف الشريط بعد خروج المشهد فقط.
  function updateBackdrop() {
    const page = document.body.dataset.page;
    const scrolled =
      scrollY > 50 &&
      (page === 'category' ||
        (page === 'product' && document.querySelector('.scene')?.getBoundingClientRect().top < -50));
    bar.classList.toggle('scrolled', scrolled);
    shop.classList.toggle('scrolled', scrollY > 10);
  }
  window.addEventListener('scroll', updateBackdrop, { passive: true });
  updateBackdrop();

  // عند الرجوع إلى نتائج البحث نستعيد النص ومكان التمرير في اللوحة نفسها.
  document.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || e.defaultPrevented) return;
    const trigger = e.target.closest('[data-menu]');
    if (trigger) return open({ view: trigger.dataset.menu });
    if (!menu.open) return;
    const link = e.target.closest('#catalog a');
    if (link?.matches('[data-link]') && link.pathname + link.search !== location.pathname + location.search) {
      history.replaceState({ ...history.state, catalog: current.snapshot(link) }, '');
    } else if (link || e.target === menu || e.target.closest('#catalog [data-close]')) resetPicks();
    if (link || e.target === menu || e.target.closest('#catalog [data-close]')) menu.close();
  });
  menu.addEventListener('cancel', resetPicks);
  document.addEventListener('keydown', (event) => {
    if (
      event.key !== '/' ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing ||
      document.querySelector('dialog[open]') ||
      event.target.closest('input, textarea, select, [contenteditable]')
    )
      return;
    event.preventDefault();
    open({ view: 'search' });
  });
}
