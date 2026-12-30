import { listener, queries } from '../lib/dom.js';
import { caption, copy, featured, format, slideLabel, storefrontHtml } from './storefront-view.js';
import { shotOf } from '../data/editions.js';

export function storefront(root, initial = 0) {
  let index = featured[initial] ? initial : 0;
  if (index !== 0 || !root.hasAttribute('data-static-store')) root.innerHTML = storefrontHtml(index);

  const { $, $$ } = queries(root);

  const ac = new AbortController();
  const on = listener(ac.signal);
  const cover = $('.cover-link');
  const box = $('.morning-image');
  const heading = $('.morning-heading');
  const counter = $('.edition-index');
  let img = $('.edition-cover');
  let chosen = index;
  let request = 0;
  const first = img;
  function recoverCover() {
    if (img !== first) return;
    const { item } = featured[index];
    first.alt = item.title;
    first.src = shotOf(item);
  }
  if (first.complete && !first.naturalWidth) recoverCover();
  else if (!first.complete) on(first, 'error', recoverCover, { once: true });

  // تبقى الصورة الحالية في مكانها إلى أن تصبح الصورة التالية جاهزة للعرض.
  async function step(by) {
    const token = ++request;
    chosen = (chosen + by + featured.length) % featured.length;
    if (chosen === index) {
      box.removeAttribute('aria-busy');
      return;
    }
    const next = featured[chosen];
    box.setAttribute('aria-busy', 'true');
    const picture = new Image(1536, 1024);
    picture.className = 'edition-cover';
    picture.alt = next.alt;
    picture.draggable = false;
    picture.src = next.photo;
    try {
      await picture.decode();
    } catch {
      if (ac.signal.aborted || token !== request) return;
      picture.alt = next.item.title;
      picture.src = shotOf(next.item);
      try {
        await picture.decode();
      } catch {
        // نتجاوز القطعة المفقودة، ونتوقّف إذا عُدنا إلى الصورة المعروضة.
        if (token === request && !ac.signal.aborted) return step(by);
        return;
      }
    }
    if (ac.signal.aborted || token !== request) return;
    const animate = picture.animate && !document.documentElement.classList.contains('quiet');
    const outgoing = img;
    cover.querySelector('.edition-previous')?.remove();
    if (animate) {
      outgoing.style.objectPosition = getComputedStyle(outgoing).objectPosition;
      outgoing.alt = '';
      outgoing.className = 'edition-previous';
      outgoing.before(picture);
    } else outgoing.replaceWith(picture);
    img = picture;
    index = chosen;
    box.dataset.piece = next.key;
    cover.href = next.item.url;
    heading.innerHTML = copy(next);
    $('.edition-link').innerHTML = caption(next);
    counter.querySelector('b').textContent = format(index + 1);
    counter.setAttribute('aria-label', slideLabel(index));
    box.removeAttribute('aria-busy');
    if (animate) {
      const fade = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 390,
        easing: 'ease-out',
        fill: 'forwards',
      });
      fade.onfinish = fade.oncancel = () => outgoing.remove();
      img.animate([{ transform: 'scale(1.045)' }, { transform: 'scale(1)' }], {
        duration: 540,
        easing: 'ease-out',
      });
      heading.animate(
        [
          { opacity: 0.3, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0px)' },
        ],
        { duration: 310, easing: 'ease-out' },
      );
    }
  }
  $$('.edition-switch button').forEach((button) =>
    on(button, 'click', () => step(Number(button.dataset.cycle))),
  );
  on(box, 'keydown', (ev) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(ev.key) || ev.altKey || ev.metaKey || ev.ctrlKey) return;
    ev.preventDefault();
    step(ev.key === 'ArrowLeft' ? 1 : -1);
  });
  let swipe;
  let blockClick = false;
  on(cover, 'pointerdown', (ev) => {
    if (!ev.isPrimary || ev.button !== 0) {
      swipe = null;
      return;
    }
    blockClick = false;
    swipe = { x: ev.clientX, y: ev.clientY };
    cover.setPointerCapture(ev.pointerId);
  });
  on(cover, 'pointercancel', () => {
    swipe = null;
  });
  on(cover, 'pointerup', (ev) => {
    if (!swipe) return;
    const dx = ev.clientX - swipe.x;
    const dy = ev.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      step(Math.sign(dx));
      blockClick = true;
    }
  });
  on(cover, 'click', (ev) => {
    if (blockClick && ev.detail) {
      ev.preventDefault();
      blockClick = false;
    }
  });
  return {
    get slide() {
      return index;
    },
    destroy() {
      ac.abort();
    },
  };
}
