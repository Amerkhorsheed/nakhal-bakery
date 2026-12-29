export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const random = (a, b) => a + Math.random() * (b - a);

// تقدّم v بين a و b، من 0 إلى 1
export const span = (v, a, b) => clamp((v - a) / (b - a));

// بداية ونهاية ناعمتان
export const ease = (t) => t * t * (3 - 2 * t);
