// مسرح المنتج: يملأ الشاشة، واسمه ضخم خلفه، ومع التمرير يأتي المنتج التالي ويتغير لون المكان.
import { gsap } from 'gsap';
import { shelfItems } from '../data/catalog.js';
import { cuts } from '../data/cuts.js';
import { stage as looks } from '../data/stage.js';
import { listener, prefersCalm, queries } from '../lib/dom.js';
import { clamp } from '../lib/math.js';
import { Fx } from '../story/fx.js';
import { Rig } from '../story/rig.js';
import { setTitle } from '../ui.js';
import { createWord, placePiece, swapPieces } from './product-motion.js';
import { factsHtml, stageHtml } from './product-view.js';

const INK_WIDTH = 720; // دقة لوحة الشوكولا فوق صورة المنتج
const SWIPE = 44; // أقل سحبة تقلب المنتج

export function product(root, c, p) {
  const items = shelfItems(c);
  const type = new URLSearchParams(location.search).get('type');
  const calm = prefersCalm();
  const lookOf = (k) => looks[items[k].key];

  root.innerHTML = stageHtml(c, items);
  const { $, $$ } = queries(root);
  const track = $('.parade');
  const scene = $('.scene');
  const wordBox = $('.word');
  const pieces = $$('.piece');
  const word = createWord(wordBox, scene, calm);

  const ac = new AbortController();
  const on = listener(ac.signal);

  let i = Math.max(
    0,
    items.findIndex((x) => x.p === p && (!type || x.v?.slug === type))
  );
  let dead = false;
  let entered = false;
  let quiet = true; // لا يتبدل المنتج بسبب تغيير المقاس أو الدخول

  // ---------- المنتج الظاهر. dir صفر: في مكانه بلا حركة تبديل
  function show(k, dir) {
    const from = pieces[i];
    const to = pieces[k];
    const rolls = { from: lookOf(i).roll, to: lookOf(k).roll };
    const item = items[k];
    const look = lookOf(k);
    i = k;

    ['a', 'b', 'c', 'w'].forEach((name, j) => scene.style.setProperty(`--${name}`, look.bg[j]));
    $('.facts').innerHTML = factsHtml(item, items);
    word.set(look.word, dir);
    setTitle(`${item.title}، ${c.name}`);
    $('[data-step="-1"]').disabled = k === 0;
    $('[data-step="1"]').disabled = k === items.length - 1;
    $$('.thumbs a').forEach((thumb, j) => {
      if (j === k) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
    pieces.forEach((piece) => {
      piece.classList.toggle('on', piece === to);
      piece.querySelector('img').classList.toggle('shot', piece === to);
    });

    if (dir) history.replaceState(history.state, '', item.url);
    if (dir && !calm) swapPieces(pieces, { from, to, dir, far: scene.clientWidth * 0.75, rolls });
    else placePiece(pieces, to);
    scheduleFx(dir ? 0.75 : 0.35);
  }

  // ---------- التأثير حول المنتج، يبدأ بعد أن يستقر
  let rig = null;
  let fx = null;
  let fxReady = false;
  let fxDelay = 0;

  function scheduleFx(seconds) {
    fx?.clear();
    fxDelay = seconds;
  }
  function startFx() {
    const ink = pieces[i].querySelector('.ink');
    const look = lookOf(i);
    if (look.fx === 'pour') {
      const [width, height] = cuts[items[i].key];
      ink.width = INK_WIDTH;
      ink.height = Math.round((INK_WIDTH * height) / width);
    }
    fx.start(look.fx, look.zone, ink);
  }
  function drawFx(dt) {
    if (fxDelay > 0) {
      fxDelay -= dt;
      if (fxDelay <= 0 && entered) startFx();
    }
    rig.resize();
    rig.begin();
    const body = pieces[i].querySelector('.body').getBoundingClientRect();
    const box = scene.getBoundingClientRect();
    const at = { x: body.left - box.left, y: body.top - box.top, w: body.width, h: body.height };
    fx.draw(dt, at, rig.w, rig.h);
  }

  // ---------- الحلقة: المنتج يطفو ويتبع الماوس قليلاً
  const pointer = [0, 0];
  const eye = [0, 0];
  let raf = 0;
  let last = 0;
  let t = 0;

  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (document.hidden || track.getBoundingClientRect().bottom < 0) return;
    t += dt;
    for (const j of [0, 1]) eye[j] += (pointer[j] - eye[j]) * Math.min(1, dt * 4);
    if (!hold) pull -= pull * Math.min(1, dt * 11);

    const x = eye[0] * -12 + pull;
    const y = Math.sin(t * 1.25) * 6 + eye[1] * -7;
    const turn = Math.sin(t * 0.8) * 0.9 + eye[0] * 1.2;
    pieces[i].style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${turn.toFixed(
      3
    )}deg)`;
    wordBox.style.transform = `translate3d(${(eye[0] * 20).toFixed(2)}px,${(eye[1] * 9).toFixed(2)}px,0)`;
    if (fxReady) drawFx(dt);
  }
  on(
    window,
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer[0] = (e.clientX / innerWidth - 0.5) * 2;
      pointer[1] = (e.clientY / innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  // ---------- التمرير يقلّب المنتجات، ثم يكمل إلى آخر الصفحة
  const step = () => (track.offsetHeight - scene.offsetHeight) / Math.max(1, items.length - 1);

  function sync() {
    const k = clamp(Math.round(scrollY / (step() || 1)), 0, items.length - 1);
    if (k !== i) show(k, k > i ? 1 : -1);
  }
  function seek(k) {
    const y = Math.round(k * step());
    quiet = false;
    if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
    else sync();
  }
  const listenAgain = () =>
    requestAnimationFrame(() => {
      quiet = false;
    });

  on(window, 'scroll', () => quiet || sync(), { passive: true });
  on(window, 'resize', () => {
    const inside = scrollY < track.offsetHeight - scene.offsetHeight + 4;
    quiet = true;
    word.fit();
    if (inside) scrollTo(0, i * step());
    listenAgain();
  });

  // ---------- التقليب عربي: السحب نحو اليمين والسهم الأيسر يأتيان بالتالي من اليسار، كصفحة كتاب عربي
  const flip = (dir) => {
    if (items[i + dir]) seek(i + dir);
  };

  let hold = null; // الإصبع على الشاشة: من أين بدأ، وهل يقلب أم يمرر
  let pull = 0; // كم يتبع المنتج الإصبع
  const release = () => {
    hold = null;
  };
  on(
    scene,
    'touchstart',
    (e) => {
      const [touch] = e.touches;
      hold = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, dx: 0, mode: null } : null;
    },
    { passive: true }
  );
  on(
    scene,
    'touchmove',
    (e) => {
      if (!hold) return;
      const dx = e.touches[0].clientX - hold.x;
      const dy = e.touches[0].clientY - hold.y;
      if (!hold.mode && Math.hypot(dx, dy) > 8) hold.mode = Math.abs(dx) > Math.abs(dy) ? 'flip' : 'scroll';
      if (hold.mode !== 'flip') return;
      if (e.cancelable) e.preventDefault();
      hold.dx = dx;
      pull = dx * (items[i + Math.sign(dx)] ? 0.55 : 0.14);
    },
    { passive: false }
  );
  on(scene, 'touchend', () => {
    const dx = hold?.dx ?? 0;
    release();
    if (Math.abs(dx) > SWIPE) flip(Math.sign(dx));
  });
  on(scene, 'touchcancel', release);

  on(window, 'keydown', (e) => {
    const dir = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    const away = track.getBoundingClientRect().bottom < innerHeight * 0.6;
    if (!dir || away || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    flip(dir);
  });

  on(scene, 'click', (e) => {
    const arrow = e.target.closest('[data-step]');
    if (arrow) {
      flip(+arrow.dataset.step);
      return;
    }
    const target = e.target.closest('.thumbs a, .types button');
    if (!target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    seek(+target.dataset.i);
  });

  // ---------- البداية
  show(i, 0);
  document.fonts.ready.then(() => {
    if (!dead) word.fit();
  });
  if (!calm) {
    try {
      rig = new Rig($('.fx'), { dprMax: 1.5 });
      fx = new Fx(rig);
      fx.load().then(
        () => {
          fxReady = !dead;
        },
        () => {} // المسرح يعمل بلا تأثير إن لم تصل صوره
      );
    } catch {
      rig = null;
    }
    raf = requestAnimationFrame(frame);
  }

  return {
    // المنتج الظاهر الآن، ليعود إلى مكانه نفسه على الرف
    get key() {
      return items[i].key;
    },
    enter() {
      entered = true;
      fxDelay = Math.max(fxDelay, 0.25);
      scrollTo(0, i * step());
      listenAgain();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      ac.abort();
      gsap.killTweensOf(root.querySelectorAll('.body, .ground, .word span'));
      rig?.destroy();
    },
  };
}
