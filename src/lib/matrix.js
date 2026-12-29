// مصفوفات 3×3 بترتيب الأعمدة، كما يقرؤها WebGL.

// نقطة الارتكاز (ax, ay) في الصورة توضع عند (x, y) على الشاشة
export function place({ x, y, scale = 1, sx = 1, sy = 1, rot = 0, ax = 0, ay = 0 }) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const a = scale * sx;
  const b = scale * sy;
  return [c * a, s * a, 0, -s * b, c * b, 0, x - (c * a * ax - s * b * ay), y - (s * a * ax + c * b * ay), 1];
}

export function multiply(m, n) {
  const out = [];
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 3; row++) {
      out[col * 3 + row] = m[row] * n[col * 3] + m[3 + row] * n[col * 3 + 1] + m[6 + row] * n[col * 3 + 2];
    }
  }
  return out;
}

export const transform = (m, [x, y]) => [m[0] * x + m[3] * y + m[6], m[1] * x + m[4] * y + m[7]];
