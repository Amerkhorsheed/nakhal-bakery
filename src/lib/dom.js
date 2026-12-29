export const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// مستمع أحداث يتوقف وحده حين تُغلق الصفحة: const on = listener(ac.signal)
export const listener = (signal) => (target, type, fn, options) =>
  target.addEventListener(type, fn, { signal, ...options });

export const queries = (root) => ({
  $: (selector) => root.querySelector(selector),
  $$: (selector) => [...root.querySelectorAll(selector)],
});
