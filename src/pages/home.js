// الصفحة الأولى: تربط التمرير بالقصة. المشاهد في scenes.js، والخباز في performer.js، والقالب في home-view.js.
import { gsap } from 'gsap';
import { site } from '../data/site.js';
import { categories, categoryUrl, shelfItems } from '../data/catalog.js';
import { listener, prefersCalm, queries } from '../lib/dom.js';
import { clamp } from '../lib/math.js';
import { Flour } from '../story/flour.js';
import { HeroScene } from '../story/hero-scene.js';
import { createPerformer } from '../story/performer.js';
import { Rig } from '../story/rig.js';
import { createScenes } from '../story/scenes.js';
import { ScrollGate } from '../story/scroll-gate.js';
import { EXIT_LENGTH, FLIGHT, GALLERY, LANDING } from '../story/timeline.js';
import { PROPS, Topping } from '../story/topping.js';
import { calmHome } from './home-calm.js';
import { icon } from '../icons.js';
import { markChapter } from '../navigation.js';
import { chapterProgress, storyHtml } from './home-view.js';
import { kneadControl } from './knead-control.js';

const MAX_SPEED = 2.6; // أقصى سرعة للقصة، بالشاشات في الثانية
const FLIP_TIME = 0.55;

export function home(root, saved) {
  if (prefersCalm()) return calmHome(root, saved);

  root.innerHTML = storyHtml();
  const { $, $$ } = queries(root);
  let rig;
  let heroRig;
  let hero;
  try {
    rig = new Rig($('.actor-canvas'));
    heroRig = new Rig($('.hero-canvas'), { dprMax: 1.75 });
    hero = new HeroScene(heroRig);
  } catch {
    heroRig?.destroy();
    rig?.destroy();
    return calmHome(root, saved);
  }

  const deck = $('.deck');
  const cards = $$('.card');
  const cardImage = cards[0].querySelector('img');

  // حالة القصة، تتشارك بها المشاهد والخباز
  const s = {
    p: 0, // تقدّم القصة بوحدة "ارتفاع شاشة"
    t: 0, // الوقت بالثواني
    dt: 0,
    speed: 0,
    W: 0,
    H: 0,
    m: {}, // مقاسات الكروت والخباز، تُحسب في layout
    mouse: [0, 0],
    dune: { x: 0, y: 0 },
    deck: saved?.cur ?? 0, // موضع الكروت، وبين رقمين أثناء القلب
    hop: 1, // تقدّم النطة بين كرتين
    dir: 1,
    dip: 0, // غوص الكرت تحت قدميه
    landed: false,
  };

  const flour = new Flour();
  const ac = new AbortController();
  const on = listener(ac.signal);
  const knead = kneadControl({ button: $('.knead'), hero, still: $('.hero-first'), on });
  const topping = new Topping(cards);
  const current = () => gate.cur;
  const performer = createPerformer({ s, rig, hero, flour, topping, current });
  const drawScenes = createScenes({ s, $, $$, hero, rig, heroRig, current });

  const gate = new ScrollGate({
    story: $('.story'),
    stage: $('.stage'),
    before: GALLERY,
    after: EXIT_LENGTH,
    count: categories.length,
    start: saved?.cur ?? 0,
    onStep(i, dir) {
      gsap.killTweensOf(s, 'deck,hop');
      topping.stop();
      if (dir && s.p > GALLERY - 0.1 && s.p < GALLERY + 0.1) {
        s.dir = dir;
        s.hop = 0;
        // أقصر قوس دائري حتى عند العبور بين أول بطاقة وآخرها.
        const n = categories.length;
        const dest = i + n * Math.round((s.deck - i) / n);
        gsap.to(s, {
          deck: dest,
          duration: FLIP_TIME,
          ease: 'power2.inOut',
          onComplete: () => {
            s.deck = i;
          },
        });
        gsap.to(s, { hop: 1, duration: FLIP_TIME, ease: 'none', onComplete: performer.touchDown });
      } else {
        s.deck = i;
        s.hop = 1;
        if (gate.zone === 'gallery') topping.start(i);
      }
      updateControls();
    },
  });

  function updateControls() {
    const i = gate.cur;
    const c = categories[i];
    const open = $('.open');
    $('.gallery').dataset.kind = c.slug;
    $('.g-title p').textContent = `${shelfItems(c).length} خيارات على الرفّ`;
    open.innerHTML = `${site.gallery.open} ${c.name} ${icon('arrow')}`;
    open.href = categoryUrl(c);
    $$('.track button').forEach((button, k) => {
      if (k === i) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    const focusCard = cards.includes(document.activeElement);
    cards[i].removeAttribute('aria-hidden');
    if (focusCard) cards[i].focus({ preventScroll: true });
    cards.forEach((card, k) => {
      card.classList.toggle('on', k === i);
      card.tabIndex = k === i ? 0 : -1;
      if (k !== i) card.setAttribute('aria-hidden', 'true');
    });
  }

  let chapter;
  const checkChapter = () => {
    const next =
      s.p < FLIGHT - 0.6 ? 'top' : s.p < LANDING + 0.5 ? 'fly' : s.p < GALLERY + 0.4 ? 'kinds' : 'oven';
    if (chapter === next) return;
    chapter = next;
    markChapter(next);
    chapterProgress(root, next);
  };

  // ---------- المقاسات
  function layout() {
    rig.resize();
    heroRig.resize();
    const cam = hero.camera(0);
    knead.layout(cam, rig.w);
    Object.assign($('.hero-first').style, {
      inset: 'auto',
      left: cam.ox + 'px',
      top: cam.oy + 'px',
      width: 1350 * cam.k + 'px',
      height: 760 * cam.k + 'px',
    });
    const W = rig.w;
    const H = rig.h;
    const tall = W / H < 0.95;
    const top = H * (tall ? 0.328 : 0.32);
    const ch = tall
      ? Math.min(H * 0.455, W * 1.02, H - top - 136)
      : Math.min(H * 0.48, W * 0.36, H - top - (H < 520 ? 74 : 147));
    const cw = tall ? Math.min(W * 0.86, ch * 1.25) : Math.min(ch * 1.42, W * 0.37);
    const dw = tall ? H * 1.25 : Math.max(W * 1.02, H * 1.5);
    s.W = W;
    s.H = H;
    s.m = {
      tall,
      // الكرت: عرضه وارتفاعه وموضع حافته العليا
      cw,
      ch,
      top,
      // حجم الخباز على الكرت، وفي المنطاد، وفي الوداع
      small: tall ? Math.min(H * 0.225, W * 0.44, top - 75) : H * 0.212,
      fly: tall ? Math.min(H * 0.302, W * 0.62) : Math.min(H * (H < 520 ? 0.45 : 0.49), W * 0.36),
      end: tall ? H * 0.36 : Math.min(H * 0.6, W * 0.4),
      // منحدر الطحين
      dw,
      dh: (dw * 1100) / 2400,
    };
    deck.style.setProperty('--cw', `${cw}px`);
    deck.style.setProperty('--ch', `${ch}px`);
    deck.style.top = `${top}px`;
    $('.dune').style.width = `${dw}px`;
    $('.dune').style.height = `${s.m.dh}px`;
    layoutTopping();
  }
  const layoutTopping = () => topping.layout(s.m.cw, cardImage.offsetHeight, s.H);

  // ---------- الحلقة
  const pointer = [0, 0];
  let last = performance.now();
  let raf = 0;
  let frames = 0;
  let slowFrames = 0;
  let hasPerformer = false;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const passed = now - last;
    const dt = Math.min(0.05, passed / 1000);
    last = now;
    s.dt = dt;
    s.t += dt;

    // القصة تلحق بالتمرير بنعومة وبسرعة قصوى، فلا تضيع لقطة حتى مع التمرير السريع
    const left = gate.target - s.p;
    const limit = Math.max(MAX_SPEED, Math.abs(left) * 3);
    const v = clamp((left * (1 - Math.exp(-dt * 9))) / Math.max(dt, 1e-3), -limit, limit);
    if (Math.abs(left) < 0.0004) s.p = gate.target;
    else s.p += v * dt;
    s.speed += (v - s.speed) * Math.min(1, dt * 8);
    for (const i of [0, 1]) s.mouse[i] += (pointer[i] - s.mouse[i]) * dt * 3;

    if (s.p - GALLERY > 0.02 || s.p < LANDING) topping.stop();
    knead.update(dt, s.p);
    drawScenes(dt);
    checkChapter();
    flour.step(dt);
    topping.step(dt, { x: (s.W - s.m.cw) / 2, y: s.m.top }, s.H);
    const drawActor = s.p > 0.8 || flour.p.length > 0 || topping.air.length > 0;
    if (drawActor || hasPerformer) {
      rig.begin();
      performer.draw();
      flour.draw(rig);
      topping.draw(rig);
    }
    hasPerformer = drawActor;
    watchSpeed(passed);
  }

  // جهاز ضعيف: نخفف الدقة والجزيئات بدل أن تتقطع الحركة
  function watchSpeed(passed) {
    frames++;
    if (passed > 26) slowFrames++;
    if (frames < 90) return;
    if (slowFrames > 45 && rig.dprMax > 1) {
      rig.dprMax = heroRig.dprMax = 1;
      flour.quality = topping.quality = 0.5;
      layout();
    }
    frames = slowFrames = 0;
  }

  // ---------- التنقل المباشر
  const veil = document.querySelector('.veil');
  let transition;
  function arrive(y) {
    gate.to(y);
    topping.air.length = 0;
    flour.p.length = 0;
    s.p = gate.target;
    s.speed = 0;
    s.landed = s.p >= GALLERY - 0.01;
    knead.update(0, s.p);
    if (gate.zone === 'gallery') topping.start(gate.cur);
    checkChapter();
    drawScenes(0);
  }

  function go(where, instant = false, index) {
    const stops = {
      top: 0,
      fly: FLIGHT + 2.55,
      kinds: gate.center(index ?? (gate.zone === 'gallery' ? gate.cur : 0)),
      oven: gate.gEnd + EXIT_LENGTH,
    };
    if (!(where in stops)) return;
    const y = stops[where];
    stopFlight();
    transition?.kill();
    if (instant || Math.abs(gate.y - y) < 0.05) {
      arrive(y);
      gsap.set(veil, { opacity: 0 });
      return;
    }
    transition = gsap
      .timeline()
      .to(veil, { opacity: 1, duration: 0.16, ease: 'sine.in' })
      .call(() => arrive(y))
      .to(veil, { opacity: 0, duration: 0.3, ease: 'sine.out' });
  }

  // ---------- الأحداث
  let flight;
  function stopFlight() {
    flight?.kill();
    flight = null;
  }
  function playStory() {
    stopFlight();
    const pos = { y: gate.y };
    flight = gsap
      .timeline({ onUpdate: () => gate.to(pos.y), defaults: { ease: 'sine.inOut' } })
      .to(pos, { y: FLIGHT + 0.5, duration: 1.6 })
      .to(pos, { y: FLIGHT + 1.53, duration: 1.1, delay: 0.95 })
      .to(pos, { y: FLIGHT + 2.55, duration: 1.05, delay: 1.15 });
  }
  for (const name of ['wheel', 'pointerdown', 'keydown', 'touchstart'])
    on(window, name, stopFlight, { capture: true, passive: true });
  function click(e) {
    const link = e.target.closest('[data-go]');
    const arrow = e.target.closest('[data-step]');
    const stop = e.target.closest('.track button');
    const card = e.target.closest('.card');
    if (link) {
      if (link.dataset.go === 'fly') playStory();
      else gate.to(chapter === 'top' ? FLIGHT + 2.55 : gate.center(0), true);
    } else if (arrow) gate.move(+arrow.dataset.step);
    else if (stop) gate.walk(+stop.dataset.i);
    else if (card && +card.dataset.i !== gate.cur) {
      e.preventDefault();
      e.stopPropagation();
      gate.walk(+card.dataset.i);
    }
  }

  on(window, 'resize', layout);
  // السحب الأفقي يتبع الإصبع، والتمرير الرأسي والتكبير للمتصفح.
  let drag;
  let suppressClick = false;
  on(deck, 'pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: gate.cur };
  });
  on(deck, 'pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(dx) < 9) return;
      if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
        drag = null;
        return;
      }
      deck.setPointerCapture(e.pointerId);
      gsap.killTweensOf(s, 'deck');
      drag.active = suppressClick = true;
    }
    s.deck = clamp(drag.start + dx / s.m.cw, drag.start - 1, drag.start + 1);
  });
  function drop(e) {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (drag.active) {
      const i =
        drag.start +
        (e.type === 'pointerup' && Math.abs(dx) > Math.min(50, s.m.cw * 0.15) ? Math.sign(dx) : 0);
      gate.walk(i);
      if (gate.cur === drag.start) gsap.to(s, { deck: gate.cur, duration: 0.32, ease: 'power2.out' });
    }
    drag = null;
  }
  on(deck, 'pointerup', drop);
  on(deck, 'pointercancel', drop);
  on(
    root,
    'click',
    (e) => {
      if (suppressClick && e.detail && e.target.closest('.deck')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        suppressClick = false;
      }
    },
    { capture: true },
  );
  on(
    window,
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer[0] = (e.clientX / s.W - 0.5) * -2;
      pointer[1] = (e.clientY / s.H - 0.5) * -2;
    },
    { passive: true },
  );
  on(root, 'click', click, { capture: true });
  function playback() {
    cancelAnimationFrame(raf);
    if (document.hidden || document.querySelector('dialog[open]')) {
      stopFlight();
      return;
    }
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  on(document, 'visibilitychange', playback);
  const menu = document.getElementById('catalog');
  on(menu, 'toggle', playback);
  on(menu, 'close', playback);
  // ارتفاع الصورة يتغير حين يصل الخط، فلا تقع حبة على اسم الصنف
  const cardResize = new ResizeObserver(layoutTopping);
  cardResize.observe(cardImage);

  // ---------- البداية
  layout();
  updateControls();
  if (saved && saved.y == null) go(saved.chapter, true, saved.cur);
  else arrive(saved?.y ?? 0);

  let dead = false;
  const load = (target, files) =>
    Promise.all(
      files.map(([name, file]) =>
        target.load(name, `/assets/${file}`).catch((error) => {
          if (!dead) console.warn('asset', name, error.message);
        }),
      ),
    );
  const actorFiles = (...names) => names.map((name) => [name, `actor/${name}.webp`]);

  async function loadAssets() {
    // تظهر العجّانة فور وصول المطبخ. لا ننتظر أطلس الطاحونة الكبير لعرضها أو لإظهار الخبّاز.
    const arrival = saved?.chapter ?? location.hash.slice(1);
    const later = arrival === 'kinds' || arrival === 'oven';
    const first = later ? ['point', 'wave'] : ['jump', 'balloon'];
    const rest = later ? ['jump', 'balloon'] : ['point', 'wave'];
    const kitchen = HeroScene.assets.filter(([name]) => name !== 'mill');
    const mill = HeroScene.assets.filter(([name]) => name === 'mill');
    await Promise.all([load(rig, actorFiles(...first)), load(heroRig, kitchen)]);
    if (dead) return;
    load(heroRig, mill);
    await load(rig, actorFiles(...rest, 'loaf', 'surf', 'peel'));
    if (dead) return;
    await load(
      rig,
      PROPS.map((name) => [name, `props/${name}.webp`]),
    );
    if (!dead && rig.has('point', 'wave', ...PROPS)) {
      await topping.warm(rig).catch(() => {});
      if (dead) topping.grains?.close();
    }
  }
  loadAssets();
  playback();

  function dispose() {
    dead = true;
    stopFlight();
    transition?.kill();
    gsap.set(veil, { opacity: 0 });
    topping.grains?.close();
    cancelAnimationFrame(raf);
    ac.abort();
    cardResize.disconnect();
    gate.destroy();
    gsap.killTweensOf(s);
    rig.destroy();
    heroRig.destroy();
    document.documentElement.classList.remove('on-dark');
  }

  // إذا حرّر المتصفّح ذاكرة الرسم نتوقف عن الرسم ونبقي الزائر في الفصل نفسه.
  let fallback;
  function lostContext() {
    const place = { chapter, cur: gate.cur };
    dispose();
    fallback = calmHome(root, place);
  }
  on(rig.canvas, 'webglcontextlost', lostContext);
  on(heroRig.canvas, 'webglcontextlost', lostContext);

  return {
    go(...args) {
      if (fallback) fallback.go(...args);
      else go(...args);
    },
    get position() {
      return fallback?.position ?? { chapter, cur: gate.cur, y: gate.y };
    },
    destroy() {
      if (fallback) fallback.destroy();
      else dispose();
    },
  };
}
