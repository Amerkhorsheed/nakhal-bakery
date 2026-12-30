const motion = matchMedia('(prefers-reduced-motion: reduce)');
let quiet = false;
try {
  quiet = localStorage.getItem('nakhal-quiet') === 'true';
} catch {
  /* التخزين اختياري */
}

export const prefersCalm = () => motion.matches || quiet;
export function motionControl(button, refresh) {
  function update() {
    document.documentElement.classList.toggle('quiet', prefersCalm());
    button.hidden = motion.matches;
    const label = quiet ? 'تشغيل الحركة' : 'تقليل الحركة';
    button.title = button.ariaLabel = label;
    button.setAttribute('aria-pressed', String(quiet));
  }
  update();
  button.onclick = () => {
    quiet = !quiet;
    try {
      localStorage.setItem('nakhal-quiet', String(quiet));
    } catch {
      /* يظل التفضيل فعالاً في هذه الجلسة */
    }
    update();
    refresh();
  };
  motion.addEventListener('change', () => {
    update();
    refresh();
  });
}

export const listener = (signal) => (target, type, fn, options) =>
  target.addEventListener(type, fn, { signal, ...options });

export const queries = (root) => ({
  $: (selector) => root.querySelector(selector),
  $$: (selector) => [...root.querySelectorAll(selector)],
});
