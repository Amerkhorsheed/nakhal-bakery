import { cutUrl } from '../data/catalog.js';
import { clamp } from '../lib/math.js';
import { descriptionHtml } from './product-view.js';

// عدسة الصورة الأصلية: يبقى ما تحت الإصبع في موضعه عند تغيير التكبير.
export function productZoom({ $, on, browse, source }) {
  const dialog = $('.closeup');
  const box = $('.photo');
  const image = $('.photo img');
  const reset = $('[data-scale="reset"]');
  const tips = $('#photo-tips');
  const points = new Map();
  let scale = 1;
  let x = 0;
  let y = 0;
  let tap = null;
  let swipe;
  let gesture;

  function render() {
    const limitX = (box.clientWidth * (scale - 1)) / 2;
    const limitY = (box.clientHeight * (scale - 1)) / 2;
    x = clamp(x, -limitX, limitX);
    y = clamp(y, -limitY, limitY);
    image.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
    const percent = Math.round(scale * 100) + '%';
    if (reset.textContent !== percent) {
      reset.textContent = percent;
      reset.setAttribute('aria-label', percent + '، إعادة ضبط الصورة');
    }
    const magnified = scale > 1;
    if (box.classList.contains('magnified') !== magnified) {
      box.classList.toggle('magnified', magnified);
      tips.textContent = magnified
        ? 'اسحب لرؤية التفاصيل، واضغط للعودة.'
        : 'اضغط للتكبير، ثم اسحب لرؤية التفاصيل.';
    }
    $('[data-scale="-"]').disabled = scale <= 1;
    $('[data-scale="+"]').disabled = scale >= 3;
  }

  function zoom(next, centerX = 0, centerY = 0) {
    const old = scale;
    scale = clamp(next, 1, 3);
    x = centerX + ((x - centerX) * scale) / old;
    y = centerY + ((y - centerY) * scale) / old;
    render();
  }

  function relative(e) {
    const bounds = box.getBoundingClientRect();
    return { x: e.clientX - bounds.left - bounds.width / 2, y: e.clientY - bounds.top - bounds.height / 2 };
  }

  function measure() {
    const [a, b] = points.values();
    if (!b) return a;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  on(box, 'pointerdown', (e) => {
    if (e.button !== 0 || points.size >= 2) return;
    box.setPointerCapture(e.pointerId);
    points.set(e.pointerId, relative(e));
    gesture = measure();
    tap = points.size === 1 ? gesture : null;
    swipe = scale === 1 ? tap : null;
  });

  on(box, 'pointermove', (e) => {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, relative(e));
    const next = measure();
    if (tap && Math.hypot(next.x - tap.x, next.y - tap.y) > 5) tap = null;
    x += next.x - gesture.x;
    y += next.y - gesture.y;
    if (gesture.distance > 0) zoom((scale * next.distance) / gesture.distance, next.x, next.y);
    else render();
    gesture = next;
  });

  const release = (e) => {
    if (!points.delete(e.pointerId)) return;
    if (e.type === 'pointerup') {
      if (tap) zoom(scale > 1 ? 1 : 2, tap.x, tap.y);
      else if (swipe && scale === 1) {
        const dx = gesture.x - swipe.x;
        if (Math.abs(dx) > Math.max(42, Math.abs(gesture.y - swipe.y))) show(browse(Math.sign(dx)));
      }
    }
    gesture = measure();
    tap = null;
    swipe = null;
  };
  on(box, 'pointerup', release);
  on(box, 'pointercancel', release);
  on(box, 'lostpointercapture', release);
  on(
    box,
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const p = relative(e);
      zoom(scale * Math.exp(-e.deltaY * 0.002), p.x, p.y);
    },
    { passive: false },
  );

  on(dialog, 'click', (e) => {
    if (e.target === dialog || e.target.closest('.closeup-exit')) return dialog.close();
    const arrow = e.target.closest('[data-step]');
    if (arrow) return show(browse(Number(arrow.dataset.step)));
    const action = e.target.closest('[data-scale]')?.dataset.scale;
    if (action) zoom(action === 'reset' ? 1 : scale + (action === '+' ? 0.5 : -0.5));
  });
  on(dialog, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case '=':
      case '+':
        zoom(scale + 0.5);
        break;
      case '-':
        zoom(scale - 0.5);
        break;
      case '0':
        zoom(1);
        break;
      case 'ArrowRight':
      case 'ArrowLeft':
        if (scale === 1) show(browse(e.key === 'ArrowLeft' ? 1 : -1));
        else x += e.key === 'ArrowLeft' ? 40 : -40;
        break;
      case 'ArrowDown':
        if (scale === 1) return;
        y -= 40;
        break;
      case 'ArrowUp':
        if (scale === 1) return;
        y += 40;
        break;
      case 'Enter':
      case ' ':
        if (e.target !== box) return;
        zoom(scale > 1 ? 1 : 2);
        break;
      default:
        return;
    }
    e.preventDefault();
    render();
  });
  on(window, 'resize', () => {
    if (dialog.open) render();
  });
  on(dialog, 'close', () => {
    points.clear();
    tap = null;
    swipe = null;
  });

  on(image, 'load', () => box.classList.remove('loading'));
  on(image, 'error', () => {
    if (image.getAttribute('src') === image.dataset.preview) return box.classList.remove('loading');
    box.classList.add('fallback');
    image.src = image.dataset.preview;
  });

  function show(item) {
    const src = source?.(item) ?? item.v?.image ?? item.p.image;
    box.classList.toggle('wide-shot', src.startsWith('/assets/editorial/'));
    if (image.getAttribute('src') !== src) {
      image.dataset.preview = cutUrl(item.key);
      box.style.setProperty('--preview', `url("${image.dataset.preview}")`);
      box.classList.remove('fallback');
      box.classList.add('loading');
      image.src = src;
    }
    image.alt = item.title;
    $('.description').innerHTML = descriptionHtml(item);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    zoom(1);
  }
  return show;
}
