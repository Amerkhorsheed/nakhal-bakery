import { site, chapters } from '../data/site.js';
import { categories, categoryUrl } from '../data/catalog.js';
import { arrowIcon, contactBlock } from '../ui.js';
import { icon, wheat } from '../icons.js';

export const titleLines = (list) => list.map((line) => `<span>${line}</span>`).join(' ');

const flourish = `<svg class="flourish" viewBox="0 0 210 22" fill="currentColor" aria-hidden="true">
  <path d="M206 14Q140-2 14 9C-2 10 0 15 11 14Q145 5 205 16Q211 17 206 14Z"/>
  <path d="M127 14Q87 12 27 19Q20 21 29 21L125 16Q132 15 127 14Z"/>
</svg>`;

const mix = `<button class="knead" type="button" aria-label="تسريع العجّانة لثوانٍ" hidden>
  <i aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3.3 13a8.8 8.8 0 0 1 16-6M16 7h3.8V3M20.7 11a8.8 8.8 0 0 1-16 6M8 17H4.2v4"/>
    </svg>
  </i><span>سرّع العجّانة</span>
</button>`;

export const cardHtml = (c, i) => `
  <a class="card" href="${categoryUrl(c)}" data-kind="${c.slug}" data-link data-i="${i}" draggable="false">
    <img src="${c.image}" alt="" width="1012" height="1012" draggable="false" loading="lazy">
    <canvas class="top" aria-hidden="true"></canvas>
    <span class="card-label">
      <strong>${c.name}</strong><small>${c.line}</small>
      <span class="card-jump" aria-hidden="true">${icon('arrow')}</span>
    </span>
  </a>`;

export const endHtml = () => `
  <div class="end-copy">
    <div class="eyebrow">${wheat} مخبز نخال</div>
    <h2>${titleLines(site.footer.title)}</h2>
    <p>${site.footer.text}</p>
    ${contactBlock()}
    <div class="end-row">
      <button class="btn light" data-menu="oven" aria-haspopup="dialog">${icon('oven')} افتح الفرن</button>
      <button class="story-link" data-nav="top"><i>${icon('restart')}</i> ${site.footer.again}</button>
    </div>
  </div>`;

export const heroHtml = (animated = false) => `
  <canvas class="hero-canvas" aria-hidden="true"></canvas>
  <div class="hero-shade"></div>
  <img class="hero-first" src="/assets/hero/still.webp" alt="خباز صغير يعجن أمام عجّانة كبيرة وبجانبه خبز طازج" fetchpriority="high">
  ${animated ? mix : ''}
  <section class="hero-copy">
    <div class="eyebrow">${wheat} حكاية مخبز نخال</div>
    <h1><span>${site.hero.title[0]}</span> <span>${site.hero.title[1]}${flourish}</span></h1>
    <p>${site.hero.text}</p>
    <div class="hero-actions">
      <button class="btn light" data-nav="kinds">${site.hero.skip} ${icon('arrow')}</button>
      <button class="story-link" data-go="fly"><i>${icon(animated ? 'play' : 'down')}</i>${site.hero.cta}</button>
    </div>
  </section>`;

export const progressHtml = () => `
  <div class="chapter-controls">
    <nav class="chapter-rail" aria-label="التقدّم في الحكاية">
      <b dir="ltr">01</b>
      ${chapters.map(([key, label]) => `<button data-nav="${key}" aria-label="${label}" data-tip="${label}"><i></i></button>`).join('')}
      <span dir="ltr">04</span>
    </nav>
    <button class="scroll-hint" data-go="next">${icon('hand')}<span>مرّر للأسفل</span>${icon('down')}</button>
  </div>`;

const flightHtml = () => `
  <div class="sky" aria-hidden="true">
    <i class="sky-far"></i>
    <svg class="breeze" viewBox="0 0 840 540" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2">
      <path d="M-21 260C83 260 155 189 130 164C106 141 85 229 206 244C324 258 370 153 505 193C655 237 797 75 827 26" stroke-dasharray="5 11" />
      <path d="M-22 427C46 385 131 385 172 412S170 487 156 449C137 397 212 354 287 364C393 379 436 428 562 389C678 353 724 248 814 275" stroke-dasharray="4 11" />
      <path d="M741 66q7-4 12 4 2-11 13-14m-71 39q6-3 12 3 2-9 10-10M74 344q5-4 12 1 4-9 12-9" stroke-width="3"/>
    </svg>
    <i class="sky-near"></i>
  </div>
  <section class="fly-copy" aria-label="رحلة المنطاد">
    ${site.flight.lines.map((line, i) => `<p class="say say-${i}">${line}</p>`).join('')}
    <div class="fly-end"><div class="eyebrow">${wheat} رحلة المنطاد</div><h2>${titleLines(site.flight.title)}</h2><p>${site.flight.text}</p>
      <button class="btn" data-go="land">اكتشف الأصناف ${icon('arrow')}</button>
    </div>
  </section>`;

const galleryHtml = () => `
  <section class="gallery" aria-label="أصناف المخبز">
    <div class="g-title"><h2>${site.gallery.title}</h2><p></p></div>
    <div class="deck">${categories.map(cardHtml).join('')}</div>
    <div class="g-foot">
      <div class="g-nav">
        <button class="arrow" data-step="-1" aria-label="الصنف السابق">${arrowIcon('right')}</button>
        <div class="track" role="group" aria-label="الأصناف">
          ${categories.map((c, i) => `<button data-i="${i}">${icon(c.slug === 'croissant' ? 'bakery' : c.slug)}<span>${c.name}</span></button>`).join('')}
        </div>
        <button class="arrow" data-step="1" aria-label="الصنف التالي">${arrowIcon('left')}</button>
      </div>
      <a class="btn open" data-link href="${categoryUrl(categories[0])}" aria-live="polite"></a>
    </div>
  </section>`;

const ovenHtml = () => `
  <div class="oven" aria-hidden="true"><img src="/assets/scenes/oven.webp" alt="" loading="lazy"><i></i></div>
  <div class="dune" aria-hidden="true">
    <img src="/assets/scenes/flour-slope.webp" alt="" loading="lazy">
    <img src="/assets/scenes/flour-slope-night.webp" alt="" loading="lazy">
  </div>
  <footer class="end">${endHtml()}</footer>`;

export const storyHtml = () => `
  <div class="story">
    <div class="stage">
      ${heroHtml(true)}
      ${flightHtml()}
      ${galleryHtml()}
      ${ovenHtml()}
      ${progressHtml()}
      <canvas class="actor-canvas" aria-hidden="true"></canvas>
    </div>
  </div>`;

export function chapterProgress(root, key) {
  const n = chapters.findIndex(([id]) => id === key);
  root.querySelector('.chapter-rail b').textContent = String(n + 1).padStart(2, '0');
  root.querySelectorAll('.chapter-rail button').forEach((el, i) => el.classList.toggle('filled', i <= n));
  root.querySelector('.chapter-controls').dataset.chapter = key;
}
