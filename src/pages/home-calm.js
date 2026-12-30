import { site } from '../data/site.js';
import { categories } from '../data/catalog.js';
import { markChapter } from '../navigation.js';
import { listener } from '../lib/dom.js';
import { cardHtml, endHtml, heroHtml, progressHtml, titleLines, chapterProgress } from './home-view.js';

export function calmHome(root, saved) {
  const { flight, gallery } = site;
  root.innerHTML = `
    <div class="calm">
      <section class="calm-hero">${heroHtml()}${progressHtml()}</section>
      <section class="calm-fly">
        <img src="/assets/actor/balloon.webp" alt="الخباز تحت منطاد من الخبز" width="988" height="1080" loading="lazy">
        <div>
          <h2>${titleLines(flight.title)}</h2>
          ${[...flight.lines, flight.text].map((line) => `<p>${line}</p>`).join('')}
          <button class="btn" data-nav="kinds">اكتشف الأصناف</button>
        </div>
      </section>
      <section class="calm-kinds">
        <h2>${gallery.title}</h2>
        <div class="calm-grid">${categories.map(cardHtml).join('')}</div>
      </section>
      <footer class="calm-end">
        <img class="calm-oven" src="/assets/scenes/oven.webp" alt="" loading="lazy">
        <img class="calm-bye" src="/assets/actor/wave.webp" alt="الخباز يلوّح مودّعاً" loading="lazy">
        ${endHtml()}
      </footer>
    </div>`;
  const ac = new AbortController();
  const on = listener(ac.signal);
  const blocks = {
    top: root.querySelector('.calm-hero'),
    fly: root.querySelector('.calm-fly'),
    kinds: root.querySelector('.calm-kinds'),
    oven: root.querySelector('.calm-end'),
  };
  let chapter;
  function sync() {
    const next =
      Object.keys(blocks)
        .reverse()
        .find((key) => blocks[key].getBoundingClientRect().top <= 100) || 'top';
    if (next === chapter) return;
    chapter = next;
    document.documentElement.classList.toggle('on-dark', chapter === 'top' || chapter === 'oven');
    markChapter(chapter);
  }
  const cards = [...root.querySelectorAll('.card')];
  let selected = saved?.cur;
  const go = (key, instant, index) => {
    const card = key === 'kinds' && cards[index];
    if (card) {
      selected = index;
      card.scrollIntoView({ block: 'center' });
    } else blocks[key]?.scrollIntoView();
    sync();
  };
  on(window, 'scroll', sync, { passive: true });
  on(root, 'click', (e) => {
    if (e.target.closest('[data-go]')) go('fly');
    const card = e.target.closest('.card');
    if (card) selected = +card.dataset.i;
  });
  chapterProgress(root, 'top');
  go(saved?.chapter || 'top', true, saved?.cur);
  return {
    go,
    get position() {
      const visible = cards.filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 85 && r.top < innerHeight;
      });
      const target = visible.includes(cards[selected]) ? cards[selected] : visible[0];
      return { chapter, cur: target ? +target.dataset.i : 0 };
    },
    destroy() {
      ac.abort();
    },
  };
}
