import { products } from './data/catalog.js';
import { savedItems, saveButton, sharedItems } from './collection.js';
import { icon, wheat } from './icons.js';
import { searchProducts } from './lib/catalog-search.js';
import { cut } from './ui.js';

const listItem = (item) => `<div class="result" data-kind="${item.c.slug}">
  <a data-link href="${item.url}">
    <span class="result-art">${cut(item.key, '', '', true)}</span>
    <strong>${item.title}</strong>
  </a>
  ${saveButton(item)}
</div>`;

const empty = (saved) => `<div class="empty-selection">
  <img src="${saved ? '/assets/actor/wave.webp' : '/assets/actor/point.webp'}" width="116" height="144" alt="">
  <h3>${saved ? 'ماذا تحبّ من الفرن؟' : 'ما لقينا طلبك'}</h3>
  <p>${saved ? 'اضغط على القلب بجانب أيّ قطعة لتجدها هنا.' : 'جرّب كلمة أقصر، مثل كروسان أو كعك.'}</p>
  <button class="btn" data-view="all">${saved ? 'اختر من المخبوزات' : 'كل المخبوزات'} ${icon('arrow')}</button>
</div>`;

const tabs = [
  ['kinds', 'الأصناف'],
  ['all', 'كل القطع'],
  ['saved', 'المفضلة'],
];

export function explorer(menu, { links, stops, view, query = '', offset = 0, sheetOffset = 0, focusedLink }) {
  const shared = sharedItems();
  let selected =
    view === 'picks' && shared.length
      ? 'picks'
      : view === 'saved'
        ? 'saved'
        : view === 'all'
          ? 'all'
          : 'kinds';
  const views = shared.length ? [['picks', 'مختارات'], ...tabs] : tabs;
  const rendered = `<section class="catalog-sheet">
    <div class="explorer-head">
      <div class="catalog-head">
        <h2 id="menu-title">${wheat} مخبوزات نخال</h2>
        <button class="round" data-close aria-label="إغلاق القائمة" autofocus>${icon('close')}</button>
      </div>
      <div class="browse-search" role="search">
        ${icon('search')}
        <input type="search" dir="auto" autocapitalize="off" autocomplete="off" enterkeyhint="search"
          placeholder="ابحث عن خبز، كروسان، كاتو…" maxlength="80"
          aria-label="ابحث في كل المخبوزات" aria-controls="browse-results">
        <button class="clear-search" aria-label="مسح البحث" hidden>${icon('close')}</button>
        <kbd aria-hidden="true">/</kbd>
      </div>
      <div class="browse-tabs" role="group" aria-label="طريقة عرض المخبوزات">
        ${views.map(([key, title]) => `<button data-view="${key}">${title}${key === 'saved' ? '<span class="saved-total"></span>' : ''}</button>`).join('')}
      </div>
    </div>
    <div class="browse-body" id="browse-results">
      <span class="sr-only" role="status" aria-atomic="true"></span>
      <nav class="catalog-links" aria-label="رفوف المخبز">${links}</nav>
      <div class="matches"></div>
    </div>
    <nav class="catalog-stops" aria-label="محطات الحكاية">${stops}</nav>
  </section>`;
  menu.innerHTML = rendered;
  const sheet = menu.querySelector('.catalog-sheet');
  const body = sheet.querySelector('.browse-body');
  const field = sheet.querySelector('input');
  const clear = sheet.querySelector('.clear-search');
  const matches = sheet.querySelector('.matches');
  const status = sheet.querySelector('[role=status]');
  const total = sheet.querySelector('.saved-total');
  const tabsEl = sheet.querySelector('.browse-tabs');
  field.value = query;
  const count = () => {
    const n = savedItems().length;
    total.textContent = n || '';
    total.hidden = n === 0;
  };
  function render() {
    count();
    const text = field.value.trim();
    const mode = text ? 'search' : selected;
    const kinds = mode === 'kinds';
    const saved = mode === 'saved';
    clear.hidden = !field.value;
    sheet.querySelector('kbd').hidden = !clear.hidden;
    tabsEl
      .querySelectorAll('button')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(mode === btn.dataset.view)));
    body.querySelector('.catalog-links').hidden = !kinds;
    matches.hidden = kinds;
    body.scrollTop = 0;
    menu.scrollTop = 0;
    menu.querySelector('.notice')?.remove();
    if (kinds) {
      matches.replaceChildren();
      status.textContent = 'خمسة أصناف';
      return;
    }
    const items = text ? searchProducts(text) : saved ? savedItems() : mode === 'picks' ? shared : products;
    const title = text
      ? 'نتائج البحث'
      : saved
        ? 'اختياراتي'
        : mode === 'picks'
          ? 'اختيارات وصلت إليك'
          : 'كل المخبوزات';
    status.textContent = `${title}، ${items.length}`;
    matches.innerHTML = items.length
      ? `
      <div class="matches-head">
        <h3>${title} <b>${items.length}</b></h3>
        ${saved ? `<button class="share-picks" data-share="saved">${icon('share')} مشاركة القائمة</button>` : ''}
      </div>
      <div class="match-grid">${items.map(listItem).join('')}</div>
    `
      : empty(saved);
    matches.querySelectorAll('a').forEach((a) => {
      if (a.pathname + a.search === location.pathname + location.search)
        a.setAttribute('aria-current', 'page');
    });
  }
  function changeSaved() {
    count();
    if (selected !== 'saved' || field.value.trim()) return;
    const scroll = body.scrollTop;
    const outer = menu.scrollTop;
    const focus = [...matches.querySelectorAll('[data-save]')].indexOf(document.activeElement);
    render();
    body.scrollTop = scroll;
    menu.scrollTop = outer;
    if (focus !== -1) {
      const buttons = matches.querySelectorAll('[data-save]');
      (buttons[Math.min(focus, buttons.length - 1)] ?? matches.querySelector('button'))?.focus({
        preventScroll: true,
      });
    }
  }
  field.addEventListener('input', render);
  field.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Enter' && field.value.trim()) {
      event.preventDefault();
      matches.querySelector('a')?.click();
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      body.querySelector(':scope > :not([hidden]) a')?.focus();
    }
    if (event.key === 'Escape' && field.value) {
      event.preventDefault();
      clear.click();
    }
  });
  clear.addEventListener('click', () => {
    field.value = '';
    render();
    field.focus();
  });
  sheet.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-view]');
    if (!button) return;
    selected = button.dataset.view;
    field.value = '';
    render();
    if (!button.isConnected) tabsEl.querySelector('[aria-pressed=true]').focus();
  });
  document.addEventListener('nakhal:saved', changeSaved);
  menu.addEventListener('close', () => document.removeEventListener('nakhal:saved', changeSaved), {
    once: true,
  });
  render();
  return {
    restore() {
      body.scrollTop = offset;
      menu.scrollTop = sheetOffset;
      if (view === 'search') field.focus();
      else if (focusedLink) {
        const previous = [...body.querySelectorAll('a')].find((a) => a.getAttribute('href') === focusedLink);
        previous?.focus({ preventScroll: true });
      }
    },
    snapshot(link) {
      return {
        view: selected,
        query: field.value,
        offset: body.scrollTop,
        sheetOffset: menu.scrollTop,
        focusedLink: link.getAttribute('href'),
      };
    },
  };
}
