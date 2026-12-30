import { listener, prefersCalm } from '../lib/dom.js';
import { icon } from '../icons.js';

// لا نغطّي الصفحة مجدداً إذا تأخّر وصول جافاسكربت وظهر المحتوى الثابت.
export function openOven() {
  const shape = matchMedia('(max-aspect-ratio: 6/5)');
  const connection = navigator.connection;
  const paint = performance.getEntriesByType('paint')[0];
  if (
    prefersCalm() ||
    (paint && performance.now() - paint.startTime >= 850) ||
    connection?.saveData ||
    ['slow-2g', '2g'].includes(connection?.effectiveType) ||
    location.hash ||
    new URLSearchParams(location.search).has('picks') ||
    performance.getEntriesByType('navigation')[0]?.type === 'back_forward' ||
    document.querySelector('dialog[open]') ||
    document.hidden
  )
    return;

  const overlay = document.createElement('dialog');
  if (!overlay.showModal) return;
  overlay.className = 'oven-welcome';
  overlay.autofocus = true;
  overlay.setAttribute('aria-label', 'خبّاز نخال يفتح باب الفرن');
  overlay.innerHTML = `<video playsinline muted disablepictureinpicture disableremoteplayback aria-hidden="true"></video>
    <button type="button" aria-label="تخطّي المقدّمة">تخطّي ${icon('skip')}</button>`;
  const film = overlay.querySelector('video');
  const base = shape.matches ? '/assets/welcome/portrait' : '/assets/welcome/landscape';
  const light = connection?.effectiveType === '3g' || (connection?.downlink > 0 && connection.downlink < 3.5);
  if (!film.canPlayType('video/mp4')) return;
  film.muted = true;
  film.poster = base + '.webp';

  const ac = new AbortController();
  const on = listener(ac.signal);
  let frame;
  let stall;
  let timeout = setTimeout(dismiss, 1900);

  // نعطي الفيديو الأولوية على صور الرفوف إلى أن يكتمل تحميله أو يبدأ التلاشي.
  function loadShelves() {
    const buffered = film.buffered;
    if (buffered.length && buffered.end(0) >= film.duration - 0.1) {
      overlay.classList.add('buffered');
      film.removeEventListener('progress', loadShelves);
    }
  }

  function dismiss() {
    if (ac.signal.aborted) return;
    ac.abort();
    clearTimeout(timeout);
    clearTimeout(stall);
    cancelAnimationFrame(frame);
    overlay.close();
    overlay.remove();
    film.pause();
    film.removeAttribute('src');
    film.load();
  }

  // نبدأ الانتقال في آخر لحظة من حركة الكاميرا، حتى لو تأخّر بدء التشغيل.
  function follow() {
    if (film.ended || film.duration - film.currentTime <= 0.42) {
      overlay.classList.add('revealing');
      clearTimeout(timeout);
      timeout = setTimeout(dismiss, 540);
    } else {
      frame = requestAnimationFrame(follow);
    }
  }
  on(film, 'playing', () => {
    clearTimeout(stall);
    if (frame !== undefined) return;
    loadShelves();
    clearTimeout(timeout);
    timeout = setTimeout(dismiss, 3600);
    follow();
  });
  on(film, 'waiting', () => {
    if (frame === undefined) return;
    clearTimeout(stall);
    stall = setTimeout(dismiss, 550);
  });
  on(film, 'progress', loadShelves);
  on(film, 'error', dismiss);
  on(overlay, 'click', dismiss);
  on(overlay, 'close', dismiss);
  on(overlay, 'cancel', dismiss);
  on(overlay, 'wheel', dismiss, { passive: true });
  on(overlay, 'touchmove', dismiss, { passive: true });
  on(overlay, 'keydown', (event) => {
    if (event.target === overlay && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      dismiss();
    }
    if (['/', 'ArrowDown', 'PageDown', 'End'].includes(event.key)) dismiss();
  });
  on(shape, 'change', dismiss);
  on(matchMedia('(prefers-reduced-motion: reduce)'), 'change', dismiss);
  on(document, 'visibilitychange', dismiss);
  on(window, 'pagehide', dismiss);
  on(window, 'popstate', dismiss);
  document.body.append(overlay);
  overlay.showModal();
  film.src = base + (light ? '-lite.mp4' : '.mp4');
  film.play().catch(dismiss);
}
