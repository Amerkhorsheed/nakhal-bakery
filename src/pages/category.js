// على الرفّ يظهر كل نوع كما يدخل مسرح المنتج.
import { saveButton } from '../collection.js';
import { categories, categoryUrl, cutUrl, shelfItems } from '../data/catalog.js';
import { icon } from '../icons.js';
import { listener, prefersCalm, queries } from '../lib/dom.js';
import { clamp } from '../lib/math.js';
import { drawPose, FEET } from '../story/actor.js';
import { Rig } from '../story/rig.js';
import { cut, foot, others } from '../ui.js';

const POINTER = '/assets/actor/point.webp';
const TWO_COLUMNS = '(max-width: 760px), (max-width: 1100px) and (orientation: portrait)';
const TOUR_TIME = 3.8;
const LOAD_LIMIT = 700;

// نجهّز الرف المقصود فقط، ولا نحجز تنقّل الزائر إذا كانت الشبكة بطيئة.
export function shelfReady(c) {
  const urls = [
    '/assets/shelf/wall.webp',
    '/assets/shelf/plank.webp',
    POINTER,
    ...shelfItems(c).map((x) => cutUrl(x.key)),
  ];
  const images = urls.map((url) => {
    const image = new Image();
    image.src = url;
    return image.decode().catch(() => {});
  });
  return Promise.race([Promise.all(images), new Promise((done) => setTimeout(done, LOAD_LIMIT))]);
}

const steam = `<svg class="shelf-steam" aria-hidden="true" viewBox="0 0 100 120" preserveAspectRatio="none" fill="#ffe8c9">
  <path d="M25 119Q38 101 23 85Q6 64 24 52Q38 41 22 17Q48 38 29 60Q18 69 29 81Q49 103 25 119"/>
  <path d="M55 114Q44 89 58 79Q74 66 52 48Q40 30 55 6Q50 20 64 40Q92 69 65 84Q49 97 55 114"/>
  <path d="M72 120Q97 96 75 82Q61 63 77 40Q71 60 86 77Q103 101 72 120"/>
</svg>`;

const itemHtml = (item, i) => `
  <div class="shelf-piece" style="--i:${i}">
    <a class="item" href="${item.url}" data-link data-key="${item.key}" aria-label="${item.title}">
      <span class="heap">
        ${item.c.slug === 'sandwich' || item.c.slug === 'croissant' ? steam : ''}
        ${cut(item.key, '', 'front')}
      </span>
      <span class="tag">
        <span class="shelf-name">
          <strong>${item.p.name}</strong>
          ${item.v ? `<span>${item.v.name}</span>` : ''}
        </span>
        ${icon('arrow')}
      </span>
    </a>
    ${saveButton(item)}
  </div>`;

function neighbours(c) {
  const index = categories.indexOf(c);
  const prev = categories.at(index - 1);
  const next = categories[(index + 1) % categories.length];
  return `<nav class="shelf-turn" aria-label="تصفّح الرفوف">
    <a data-link href="${categoryUrl(prev)}" rel="prev" aria-label="الرفّ السابق، ${prev.name}">
      ${icon('arrow')}${prev.name}
    </a>
    <a data-link href="${categoryUrl(next)}" rel="next" aria-label="الرفّ التالي، ${next.name}">
      ${next.name}${icon('arrow')}
    </a>
  </nav>`;
}

const pageHtml = (c) => `
  <section class="shelves" data-kind="${c.slug}" aria-label="منتجات ${c.name}">
    <div class="wall" aria-hidden="true"></div>
    <header class="host">
      <nav class="crumbs" aria-label="مسار التنقل">
        <a href="/story/#kinds" data-nav="kinds">${icon('arrow')} كل الأصناف</a>
      </nav>
      <h1>${c.world}</h1>
      <p>${c.line}</p>
      ${neighbours(c)}
      <canvas class="baker" aria-hidden="true"></canvas>
    </header>
    <div class="rows"></div>
  </section>
  ${others(c)}${foot()}`;

export function category(root, c) {
  const items = shelfItems(c);
  const narrow = matchMedia(TWO_COLUMNS);
  const ac = new AbortController();
  const on = listener(ac.signal);
  root.innerHTML = pageHtml(c);
  const { $ } = queries(root);
  const shelves = $('.shelves');
  const rows = $('.rows');
  const canvas = $('.baker');

  // نقل الروابط نفسها بين الرفوف عند تدوير الهاتف كي يبقى التركيز على المنتج.
  rows.innerHTML = items.map(itemHtml).join('');
  const pieces = [...rows.children];
  const nodes = pieces.map((piece) => piece.querySelector('.item'));
  const linkFor = (el) => el?.closest('.shelf-piece')?.querySelector('.item');
  function arrange() {
    const focus = rows.contains(document.activeElement) && document.activeElement;
    const perRow = !narrow.matches && items.length > 4 ? 3 : 2;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < pieces.length; i += perRow) {
      const row = document.createElement('div');
      row.className = 'row';
      row.append(...pieces.slice(i, i + perRow));
      fragment.append(row);
    }
    rows.replaceChildren(fragment);
    if (focus) focus.focus({ preventScroll: true });
  }
  arrange();
  on(narrow, 'change', arrange);

  // يبقى اسم المنتج تحت صورته في مجال الرؤية حتى مع الشريط العلوي الثابت.
  on(rows, 'focusin', (event) => {
    if (!event.target.matches(':focus-visible')) return;
    const item = linkFor(event.target);
    if (!item) return;
    const top = item.getBoundingClientRect().top;
    const bottom = item.querySelector('.tag').getBoundingClientRect().bottom + 8;
    const header = document.querySelector('.bar').getBoundingClientRect().bottom;
    if (bottom > innerHeight) window.scrollBy(0, bottom - innerHeight);
    else if (top < header && bottom - top < innerHeight - header) window.scrollBy(0, top - header);
  });

  // يتحرّك التركيز بين المنتجات أو بين أزرار الحفظ باتجاه السهم الفعلي.
  on(rows, 'keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const cell = event.target.closest('.shelf-piece');
    if (!cell) return;
    const row = cell.parentElement;
    let dest;
    if (event.key === 'ArrowLeft') dest = cell.nextElementSibling;
    else if (event.key === 'ArrowRight') dest = cell.previousElementSibling;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const other = event.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
      if (!other) return;
      const column = [...row.children].indexOf(cell);
      const relative = (column + 0.5) / row.childElementCount;
      dest = other.children[Math.floor(relative * other.childElementCount)];
    }
    if (!dest) return;
    event.preventDefault();
    dest.querySelector(event.target.matches('[data-save]') ? '[data-save]' : '.item').focus();
  });

  const still = () => {
    if (ac.signal.aborted) return;
    canvas.outerHTML = `<img class="baker still" src="${POINTER}" alt="">`;
  };
  let rig;
  let raf = 0;
  let resize;
  let visible;

  function guide() {
    if (ac.signal.aborted) return;
    let active = null;
    let focused = linkFor(document.activeElement);
    let shown = null;
    let last = 0;
    let t = 0;
    let tour = 0;
    let arm = 0;
    let lean = 0;
    const gaze = [0, 0];
    let x, y, size, targets, flip;

    // لا يغيّر التمرير المسافة بين الخبّاز والرفوف. نقيسها فقط عند تغيّر أبعاد الصفحة.
    function measure() {
      rig.resize();
      // نعومة الوجه عند تصغير الصورة على الشاشات ذات الكثافة المنخفضة.
      if (rig.h < 320 && rig.dpr < 2) {
        rig.dpr = 2;
        canvas.width = rig.w * rig.dpr;
        canvas.height = rig.h * rig.dpr;
      }
      const box = canvas.getBoundingClientRect();
      size = Math.min((box.height - 8) * 0.96, box.width / 0.79);
      flip = getComputedStyle(shelves).display === 'grid';
      const sign = flip ? -1 : 1;
      x = box.width * (flip ? 0.52 : 0.48);
      y = box.height - 7 - size * FEET;
      targets = nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        // المقاس قبل أي حركة دخول أو رفع للقطعة.
        const heap = node.querySelector('.heap');
        // الإحداثيات نسبة إلى محور الشخصية، قبل قلب الرسم باتجاه الرف.
        const dx = (rect.left + rect.width / 2 - box.left - x) * sign;
        const dy = rect.top + heap.offsetTop + heap.offsetHeight / 2 - box.top - y;
        const angle = Math.atan2(dy + size * 0.26, Math.max(30, dx - size * 0.12));
        const glance = Math.atan2(dy + size * 0.49, Math.max(1, dx));
        return {
          arm: clamp(0.46 + angle, -0.3, 0.74),
          lean: sign * clamp(angle * 0.05, -0.035, 0.035),
          gaze: [Math.cos(glance), Math.sin(glance)],
        };
      });
    }
    measure();
    resize = new ResizeObserver(measure);
    resize.observe(canvas);
    resize.observe(rows);

    const hold = (e) => {
      active = linkFor(e.target);
    };
    const release = () => {
      active = null;
    };
    on(rows, 'pointermove', hold, { passive: true });
    on(rows, 'pointerdown', hold, { passive: true });
    on(rows, 'pointerleave', release);
    on(rows, 'pointercancel', release);
    on(rows, 'focusin', (e) => {
      release();
      focused = linkFor(e.target);
    });
    on(rows, 'focusout', () => {
      focused = null;
    });

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      t += dt;
      const held = active || focused;
      if (!held) tour += dt;
      const node = held || nodes[Math.floor(tour / TOUR_TIME) % nodes.length];
      if (node !== shown) {
        shown?.classList.remove('lit');
        node.classList.add('lit');
        shown = node;
      }
      const target = targets[nodes.indexOf(node)];
      const response = 1 - Math.exp(-dt * 8);
      arm += (target.arm - arm) * response;
      lean += (target.lean - lean) * response;
      for (let i = 0; i < 2; i++) gaze[i] += (target.gaze[i] - gaze[i]) * response;
      rig.begin();
      rig.shadow(x, rig.h - 7, size * 0.31, size * 0.036, 0.82, [0.07, 0.03, 0.01]);
      drawPose(rig, 'point', {
        x,
        y,
        size,
        rot: lean,
        flip,
        t,
        anim: { arm, gaze, gesture: held ? 0 : 0.34 },
      });
    }

    // لا نطلب إطارات حين يغيب الخبّاز عن الشاشة أو تُفتح القائمة فوقه.
    let inView = false;
    function play() {
      if (ac.signal.aborted) return;
      cancelAnimationFrame(raf);
      if (inView && !document.hidden && !document.querySelector('dialog[open]')) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else {
        shown?.classList.remove('lit');
        shown = null;
      }
    }
    visible = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      play();
    });
    visible.observe(canvas);
    on(document, 'visibilitychange', play);
    on(document, 'toggle', play, { capture: true });
    on(document, 'close', play, { capture: true });
  }

  if (prefersCalm()) still();
  else {
    try {
      rig = new Rig(canvas);
      rig.load('point', POINTER).then(guide, still);
    } catch {
      still();
    }
  }

  return {
    enter: () => shelves.classList.add('in'),
    settle: () => shelves.classList.add('in', 'still'),
    destroy() {
      cancelAnimationFrame(raf);
      ac.abort();
      resize?.disconnect();
      visible?.disconnect();
      rig?.destroy();
    },
  };
}
