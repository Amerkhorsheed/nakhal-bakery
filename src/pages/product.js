import { gsap } from 'gsap';
import { productActions } from '../collection.js';
import { shelfItems } from '../data/catalog.js';
import { cuts } from '../data/cuts.js';
import { stage as looks } from '../data/stage.js';
import { listener, prefersCalm, queries } from '../lib/dom.js';
import { clamp } from '../lib/math.js';
import { Fx } from '../story/fx.js';
import { Rig } from '../story/rig.js';
import { setTitle } from '../ui.js';
import { createWord, placePiece, swapPieces } from './product-motion.js';
import { counterHtml, factsHtml, stageHtml } from './product-view.js';
import { productZoom } from './product-zoom.js';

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
  const word = createWord(wordBox, calm);
  const ac = new AbortController();
  const on = listener(ac.signal);
  const inspect = productZoom({ $, on, browse });
  const variants = items.filter((item) => item.p === p);
  let i = items.indexOf(variants.find((item) => item.v?.slug === type) ?? variants[0]);
  let entered = false;
  let quiet = true;
  let rig, fx;
  let bounds;
  let fxDelay = 0;

  // لا يمسّ تحديث المنتج الرؤوس أو موضع التركيز في التصفّح بلوحة المفاتيح.
  function show(k, dir) {
    const from = pieces[i];
    const to = pieces[k];
    const rolls = { from: lookOf(i).roll, to: lookOf(k).roll };
    const item = items[k];
    const look = lookOf(k);
    const refocus = document.activeElement?.closest('.types button');
    const action = $$('.product-extras button').indexOf(document.activeElement);
    const thumbFocus = document.activeElement?.matches('.thumbs a');
    const animate = !!dir && !calm && !$('.closeup').open;
    i = k;

    ['a', 'b', 'c', 'w'].forEach((name, j) => scene.style.setProperty(`--${name}`, look.bg[j]));
    $('.facts').classList.toggle('changing', animate);
    $('.facts').innerHTML = factsHtml(item, items);
    $('.product-extras').innerHTML = productActions(item);
    $('.product-progress').innerHTML = $('.photo-progress').innerHTML = counterHtml(i, items.length);
    if (refocus) ($('.types [aria-pressed=true]') ?? $('.inspect')).focus({ preventScroll: true });
    if (action >= 0) $$('.product-extras button')[action]?.focus({ preventScroll: true });
    word.set(look.word, dir);
    setTitle(`${item.title}، ${c.name}`);
    for (const button of $$('.flip')) {
      const step = Number(button.dataset.step);
      const next = items[neighbor(step)];
      const label = step < 0 ? 'المنتج السابق' : 'المنتج التالي';
      button.ariaLabel = button.title = `${label}، ${next.title}`;
      button.hidden = items.length < 2;
    }
    $$('.thumbs a').forEach((thumb, j) => {
      if (j === k) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
    if (thumbFocus) $('.thumbs [aria-current]').focus({ preventScroll: true });
    pieces.forEach((piece) => {
      piece.classList.toggle('on', piece === to);
      piece.querySelector('img').classList.toggle('shot', piece === to);
    });
    if (dir) history.replaceState(history.state, '', item.url);
    if (animate) swapPieces(pieces, { from, to, dir, far: scene.clientWidth * 0.86, rolls });
    else placePiece(pieces, to);
    if (look.fx === 'pour') to.querySelector('.ink').width = 0;
    fx?.clear();
    bounds = null;
    fxDelay = dir ? 0.66 : 0.25;
  }

  function startFx() {
    const ink = pieces[i].querySelector('.ink');
    const look = lookOf(i);
    if (look.fx === 'pour') {
      const [width, height] = cuts[items[i].key];
      ink.width = width;
      ink.height = height;
    }
    fx.start(look.fx, look.zone, ink);
  }

  const pointer = [0, 0];
  const eye = [0, 0];
  let raf = 0;
  let last = 0;
  let t = 0;
  let visible = true;
  let pull = 0;
  let hold;
  let swiped = false;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    t += dt;
    for (const j of [0, 1]) eye[j] += (pointer[j] - eye[j]) * Math.min(1, dt * 4);
    if (!hold) pull *= Math.exp(-dt * 13);
    const x = eye[0] * -9 + pull;
    const y = Math.sin(t * 1.25) * 5 + eye[1] * -6;
    const turn = Math.sin(t * 0.8) * 0.7 + eye[0] * 1.05;
    pieces[i].style.transform =
      `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${turn.toFixed(3)}deg)`;
    wordBox.style.transform = `translate3d(${(eye[0] * 14).toFixed(2)}px,${(eye[1] * 7).toFixed(2)}px,0)`;
    if (!fx) return;
    if (fxDelay > 0) {
      fxDelay -= dt;
      if (fxDelay <= 0) startFx();
    }
    if (!fx.active) return;
    rig.begin();
    // مركز القطعة ثابت قبل الإزاحة والدوران، فلا حاجة لقياس الصفحة في كل إطار.
    if (!bounds) {
      const body = pieces[i].querySelector('.body');
      const w = body.offsetWidth;
      const h = body.offsetHeight;
      const screen = pieces[i].getBoundingClientRect();
      const box = scene.getBoundingClientRect();
      bounds = {
        left: screen.left - box.left + (screen.width - w) / 2 - x,
        top: screen.top - box.top + (screen.height - h) / 2 - y,
        w,
        h,
      };
    }
    const { left, top, w, h } = bounds;
    fx.draw(dt, { x: left + x, y: top + y, w, h, angle: (turn * Math.PI) / 180 }, rig.w, rig.h);
  }
  function playback() {
    const play = entered && !calm && visible && !document.hidden && !document.querySelector('dialog[open]');
    cancelAnimationFrame(raf);
    if (!play) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  });
  visibility.observe(scene);
  on(document, 'visibilitychange', playback);
  for (const dialog of document.querySelectorAll('dialog')) {
    on(dialog, 'toggle', playback);
    on(dialog, 'close', playback);
  }

  // التمرير الأصلي يصعد وينزل بين المنتجات ثم يصل إلى بقية الرفوف.
  const end = () => track.offsetHeight - scene.offsetHeight;
  const step = () => end() / Math.max(1, items.length - 1);
  let previousEnd = end();
  let beyond = false;
  function seek(k, direction = Math.sign(k - i)) {
    if (!items[k]) return;
    if (k !== i) show(k, direction);
    scrollTo(0, Math.round(k * step()));
  }

  // السهم والسحب الأفقي يعيدان الزائر إلى أول الرف، بينما يبقى التمرير الرأسي طبيعياً.
  function neighbor(direction) {
    return (i + direction + items.length) % items.length;
  }
  function browse(direction) {
    seek(neighbor(direction), direction);
    return items[i];
  }

  on(
    window,
    'scroll',
    () => {
      if (quiet || document.querySelector('dialog[open]') || end() !== previousEnd) return;
      beyond = scrollY > previousEnd + 4;
      const k = clamp(Math.round(scrollY / (step() || 1)), 0, items.length - 1);
      if (k !== i) show(k, Math.sign(k - i));
    },
    { passive: true },
  );
  const listenAgain = () =>
    requestAnimationFrame(() => {
      quiet = false;
    });
  const observer = new ResizeObserver((changes) => {
    bounds = null;
    word.fit();
    if (!changes.some(({ target }) => target === scene)) return;
    quiet = true;
    rig?.resize();
    previousEnd = end();
    if (entered && !beyond) scrollTo(0, i * step());
    if (entered) listenAgain();
  });
  observer.observe(scene);
  observer.observe($('.product-art'));
  for (const piece of pieces) observer.observe(piece.querySelector('.body'));

  // السحب إلى اليمين ينقل إلى المنتج التالي. نترك التمرير الرأسي للمتصفح.
  on(scene, 'pointerdown', (e) => {
    hold = null;
    swiped = false;
    if (e.isPrimary && e.button === 0 && !e.target.closest('button,a'))
      hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  on(scene, 'pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      pointer[0] = (e.clientX / innerWidth - 0.5) * 2;
      pointer[1] = (e.clientY / innerHeight - 0.5) * 2;
    }
    if (hold?.id !== e.pointerId) return;
    const dx = e.clientX - hold.x;
    const dy = e.clientY - hold.y;
    if (!swiped) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        hold = null;
        return;
      }
      scene.setPointerCapture(e.pointerId);
      swiped = true;
    }
    pull = dx * 0.6;
  });
  on(scene, 'pointerup', (e) => {
    if (hold?.id !== e.pointerId) return;
    const dx = e.clientX - hold.x;
    if (swiped && Math.abs(dx) > 40) browse(Math.sign(dx));
    hold = null;
  });
  on(scene, 'pointercancel', () => {
    hold = null;
  });
  on(scene, 'pointerleave', () => {
    pointer.fill(0);
    if (!swiped) hold = null;
  });

  on(window, 'keydown', (e) => {
    const away = track.getBoundingClientRect().bottom < innerHeight * 0.6;
    if (away || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.target.closest('.thumbs') && (e.key === 'Home' || e.key === 'End')) {
      e.preventDefault();
      seek(e.key === 'Home' ? 0 : items.length - 1);
      return $('.thumbs [aria-current]').focus({ preventScroll: true });
    }
    const dir = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    browse(dir);
  });

  on(scene, 'click', (e) => {
    if (swiped && e.detail) return;
    const arrow = e.target.closest('[data-step]');
    if (arrow) return browse(Number(arrow.dataset.step));
    if (e.target.closest('.inspect, .piece.on .body')) {
      $('.inspect').focus({ preventScroll: true });
      inspect(items[i]);
      playback();
      return;
    }
    const target = e.target.closest('.thumbs a, .types button');
    if (!target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    seek(Number(target.dataset.i));
  });

  show(i, 0);
  document.fonts.ready.then(() => {
    if (!ac.signal.aborted) word.fit();
  });

  return {
    get key() {
      return items[i].key;
    },
    enter() {
      entered = true;
      scrollTo(0, i * step());
      listenAgain();
      if (calm) return;
      playback();
      try {
        rig = new Rig($('.fx'), { dprMax: 1.5 });
        rig.resize();
        const effects = new Fx(rig);
        effects
          .load(items.map((x) => looks[x.key].fx))
          .then(() => {
            if (!ac.signal.aborted) fx = effects;
          })
          .catch(() => {
            if (!ac.signal.aborted) rig.destroy();
            rig = null;
          });
      } catch {
        rig?.destroy();
        rig = null;
      }
    },
    destroy() {
      entered = false;
      cancelAnimationFrame(raf);
      visibility.disconnect();
      observer.disconnect();
      ac.abort();
      gsap.killTweensOf(root.querySelectorAll('.body, .ground, .word span'));
      rig?.destroy();
    },
  };
}
