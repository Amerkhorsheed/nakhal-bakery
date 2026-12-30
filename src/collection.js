import { products } from './data/catalog.js';
import { icon } from './icons.js';

const byKey = new Map(products.map((item) => [item.key, item]));
const STORAGE = 'nakhal-saved-v1';
const readItems = (keys) =>
  Array.isArray(keys) ? [...new Set(keys)].map((key) => byKey.get(key)).filter(Boolean) : [];

function readSaved() {
  if (typeof window === 'undefined') return [];
  try {
    return readItems(JSON.parse(localStorage.getItem(STORAGE)));
  } catch {
    return [];
  }
}

let saved = readSaved();
export const savedItems = () => saved.slice();
export const isSaved = (item) => saved.some((x) => x.key === item.key);

const label = (item, active) => (active ? `إزالة ${item.title} من المفضلة` : `حفظ ${item.title} في المفضلة`);

export function saveButton(item) {
  const active = isSaved(item);
  return `<button type="button" class="round save-item" data-save="${item.key}"
    aria-label="${label(item, active)}" aria-pressed="${active}"
    title="${active ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}">${icon('heart')}</button>`;
}

export const productActions = (item) => `<div class="product-actions">
  ${saveButton(item)}
  <button type="button" class="round share-item" data-share="${item.key}"
    aria-label="مشاركة ${item.title}" title="مشاركة الرابط">${icon('share')}</button>
</div>`;

// نشارك أسماء المنتجات وحدها. فتح الرابط لا يغيّر مفضّلة المستلم.
export const sharedItems = (search = location.search) =>
  readItems(new URLSearchParams(search).get('picks')?.split('.', products.length));

export function resetPicks() {
  const url = new URL(location.href);
  if (!url.searchParams.has('picks')) return;
  url.searchParams.delete('picks');
  history.replaceState(history.state, '', url);
}

function syncButtons() {
  document.querySelectorAll('[data-save]').forEach((button) => {
    const item = byKey.get(button.dataset.save);
    if (!item) return;
    const active = isSaved(item);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', label(item, active));
    button.title = active ? 'إزالة من المفضلة' : 'حفظ في المفضلة';
  });
  document.querySelectorAll('[data-saved-count]').forEach((badge) => {
    badge.textContent = saved.length || '';
    badge.hidden = !saved.length;
    const action = badge.closest('button');
    action.classList.toggle('has-items', !!saved.length);
    action.setAttribute('aria-label', saved.length ? `المفضلة، ${saved.length}` : 'المفضلة');
  });
}

let dismiss;
function notify(msg, symbol, manualUrl) {
  const host = document.querySelector('dialog[open]') ?? document.body;
  let notice = host.querySelector('.notice');
  if (!notice) {
    notice = document.createElement('div');
    notice.className = 'notice';
    notice.setAttribute('role', 'status');
    host.appendChild(notice);
  }
  clearTimeout(dismiss);
  document.querySelectorAll('.notice').forEach((n) => (n.hidden = n !== notice));
  notice.innerHTML = `${icon(symbol)}<span>${msg}</span>`;
  if (manualUrl) {
    const entry = document.createElement('input');
    entry.type = 'text';
    entry.dir = 'ltr';
    entry.readOnly = true;
    entry.value = manualUrl;
    entry.setAttribute('aria-label', 'رابط المشاركة');
    entry.onclick = () => entry.select();
    const exit = document.createElement('button');
    exit.type = 'button';
    exit.setAttribute('aria-label', 'إخفاء الرابط');
    exit.innerHTML = icon('close');
    const trigger = document.activeElement;
    exit.onclick = () => {
      notice.hidden = true;
      trigger?.focus({ preventScroll: true });
    };
    notice.append(entry, exit);
    entry.select();
    return;
  }
  dismiss = setTimeout(() => (notice.hidden = true), 2300);
}

function toggle(button) {
  const item = byKey.get(button.dataset.save);
  if (!item) return;
  const remove = isSaved(item);
  saved = remove ? saved.filter((x) => x !== item) : [item, ...saved];
  let permanent = true;
  try {
    localStorage.setItem(STORAGE, JSON.stringify(saved.map((x) => x.key)));
  } catch {
    permanent = false;
  }
  syncButtons();
  document.dispatchEvent(new CustomEvent('nakhal:saved', { detail: { item, remove } }));
  const message = remove ? 'أُزيل من المفضلة' : permanent ? 'أُضيف إلى المفضلة' : 'حُفظ في هذه الجلسة فقط';
  notify(message, remove ? 'check' : 'heart');
}

async function share(key) {
  const item = byKey.get(key);
  const title = item ? `${item.title} من مخبز نخال` : 'اختياراتي من مخبز نخال';
  if (!item && !saved.length) return;
  const url = new URL(item?.url ?? '/', location.href);
  if (!item) url.searchParams.set('picks', saved.map((x) => x.key).join('.'));
  if (navigator.share) {
    try {
      await navigator.share({ title, url: url.href });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url.href);
    notify('تم نسخ الرابط', 'link');
  } catch {
    notify('انسخ الرابط', 'link', url.href);
  }
}

export function collections() {
  syncButtons();
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-save], button[data-share]');
    if (!button) return;
    if (button.dataset.save) toggle(button);
    else share(button.dataset.share);
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE && event.key !== null) return;
    saved = readSaved();
    syncButtons();
    document.dispatchEvent(new CustomEvent('nakhal:saved'));
  });
}
