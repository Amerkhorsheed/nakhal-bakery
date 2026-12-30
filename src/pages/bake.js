import { shelfItems } from '../data/catalog.js';
import { editorial } from '../data/editions.js';
import { listener, queries } from '../lib/dom.js';
import { setTitle } from '../ui.js';
import { crumbs } from './counter.js';
import { bakeHtml, describe, pictures, related, thumbnails } from './bake-view.js';
import { counterHtml } from './product-view.js';
import { productZoom } from './product-zoom.js';

export function bake(root, c, p) {
  const items = shelfItems(c);
  const type = new URLSearchParams(location.search).get('type');
  let current =
    items.find((item) => item.p === p && item.v?.slug === type) ?? items.find((item) => item.p === p);
  let index = items.indexOf(current);
  let selected = 0;
  const ac = new AbortController();
  const on = listener(ac.signal);
  const { $, $$ } = queries(root);

  if (!root.hasAttribute('data-static-bake') || $('.bake')?.dataset.piece !== current.key) {
    root.innerHTML = bakeHtml(current, items);
  }
  const shot = $('.detail-shot');
  let photos = pictures(current);
  const inspect = productZoom({ $, on, browse, source: () => photos[selected] });

  function updateTitle() {
    setTitle(current.title);
    $('.photo-progress').innerHTML = counterHtml(index, items.length);
  }
  updateTitle();

  function selectPhoto(i) {
    selected = i;
    shot.src = photos[i];
    shot.alt = selected === 0 ? (editorial(current)?.alt ?? current.title) : current.title;
    $('.full-photo').href = photos[i];
    $$('.detail-pictures a').forEach((el, k) => el.setAttribute('aria-current', String(i === k)));
  }

  function browse(by) {
    const focus = document.activeElement?.closest('[data-variant]');
    index = (index + by + items.length) % items.length;
    current = items[index];
    $('.bake').dataset.piece = current.key;
    updateTitle();
    $('.detail-crumb').innerHTML = crumbs(c, current);
    $('.bake-facts').innerHTML = describe(current, items);
    $('.shelf-links').innerHTML = related(current, items);
    photos = pictures(current);
    $('.bake-gallery').classList.toggle('has-photos', photos.length > 1);
    $('.detail-pictures').innerHTML = thumbnails(photos);
    selectPhoto(0);
    if (focus) $('[data-variant][aria-current="true"]')?.focus({ preventScroll: true });
    history.replaceState(history.state, '', current.url);
    return current;
  }

  on(root, 'click', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    const target = e.target.closest('[data-inspect],[data-photo],[data-variant]');
    if (!target) return;
    e.preventDefault();
    if (target.hasAttribute('data-inspect')) inspect(current);
    else if (target.hasAttribute('data-photo')) selectPhoto(Number(target.dataset.photo));
    else browse(Number(target.dataset.variant) - index);
  });
  return {
    get key() {
      return current.key;
    },
    destroy() {
      ac.abort();
    },
  };
}
