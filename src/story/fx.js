// ما يحدث حول المنتج على المسرح: حبات تتطاير، سكر ينزل، بخار يصعد، أو شوكولا تنسكب عليه.
import { clamp, ease, random, span } from '../lib/math.js';
import { place } from '../lib/matrix.js';
import { drawPot, POT_LIP } from './pot.js';

const POUR = 2.7;
const MAX = 260;
// [أول حبة في الصفحة، آخرها، أصغر حجم، أكبر حجم]
const GRAIN = {
  sesame: [0, 4, 15, 34],
  herb: [0, 8, 9, 26],
  pista: [4, 8, 15, 34],
  sprinkle: [0, 8, 14, 26],
};

// رشّات ملونة صغيرة، تُرسم مرة واحدة في صفحة من ثماني حبات
function sprinkles() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  ['#f25c7a', '#ffd34d', '#58c2e8', '#fff4e0', '#8ad06a', '#ff9a3d', '#b98af0', '#ffffff'].forEach(
    (col, i) => {
      g.save();
      g.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64);
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(40,20,10,.35)';
      g.lineWidth = 34;
      g.beginPath();
      g.moveTo(-34, 5);
      g.lineTo(34, 5);
      g.stroke();
      g.strokeStyle = col;
      g.lineWidth = 31;
      g.beginPath();
      g.moveTo(-34, 0);
      g.lineTo(34, 0);
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.55)';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(-30, -8);
      g.lineTo(28, -8);
      g.stroke();
      g.restore();
    },
  );
  return c.toDataURL();
}

export class Fx {
  constructor(rig) {
    this.rig = rig;
    this.air = [];
    this.t = -1;
    this.buf = new Float32Array(MAX * 7);
    this.dust = new Float32Array(MAX * 4);
  }

  load(kinds) {
    const loads = [];
    if (kinds.some((k) => GRAIN[k] && k !== 'sprinkle'))
      loads.push(this.rig.load('grains', '/assets/props/grains.webp'));
    if (kinds.includes('pour')) loads.push(this.rig.load('pot', '/assets/props/pot.webp'));
    if (kinds.includes('sprinkle')) loads.push(this.rig.load('sprinkle', sprinkles()));
    return Promise.all(loads);
  }

  get active() {
    return this.air.length > 0 || (this.kind && (this.kind !== 'pour' || this.t < POUR + 2.55));
  }

  // المنتج تبدّل: ما في الهواء يتلاشى ولا يبدأ شيء جديد
  clear() {
    for (const q of this.air) q.out = 1;
    this.kind = null;
    this.rig.begin();
  }

  // box: مكان المنتج على الشاشة، ink: لوحة الشوكولا فوق صورته
  start(kind, zone, ink) {
    this.clear();
    this.kind = kind;
    this.zone = zone;
    this.t = 0;
    this.done = false;
    this.debt = 0;
    this.path = [];
    this.ink = null;
    this.drips = [];
    if (kind === 'pour') {
      this.ink = ink.getContext('2d');
      this.W = ink.width;
      this.H = ink.height;
      this.ink.clearRect(0, 0, this.W, this.H);
    }
  }

  add(q) {
    if (this.air.length < MAX)
      this.air.push({ r: random(0, 6.28), w: random(-3, 3), l: 0, a: 1, vx: 0, vy: 0, ...q });
  }

  spawn(dt, box, W, H) {
    const k = this.kind;
    const u = clamp(Math.min(W, H * 1.25) / 1150 + 0.22, 0.54, 1.18);
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const g = GRAIN[k];
    if (g) {
      const mk = (o) => {
        const z = Math.random() ** 2;
        this.add({ k, s: (g[2] + z * (g[3] - g[2])) * u, c: Math.floor(random(g[0], g[1])), z, ...o });
      };
      // دفعة أولى تنفجر من خلف المنتج، ثم مطر خفيف مستمر
      if (this.t === 0)
        for (let i = 0; i < 64 * u; i++) {
          const a = random(0, 6.28);
          const v = random(270, 730) * u;
          const ox = Math.cos(a) * box.w * 0.42;
          const oy = Math.sin(a) * box.h * 0.4;
          mk({
            x: cx + ox,
            y: cy + oy,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 160 * u,
            w: random(-9, 9),
          });
        }
      for (this.debt += dt * 6; this.debt > 1; this.debt--)
        mk({
          x: cx + random(-0.76, 0.76) * box.w,
          y: -30,
          vy: random(40, 110) * u,
          vx: random(-55, 55) * u,
          bounce: Math.random() < 0.54,
        });
    }
    if (k === 'sugar')
      for (this.debt += dt * (this.t < 1.6 ? 95 : 26); this.debt > 1; this.debt--)
        this.add({
          k,
          x:
            this.t < 1.6 && Math.random() < 0.7
              ? cx + random(-0.5, 0.5) * box.w
              : cx + random(-0.8, 0.8) * box.w,
          y: this.t < 1.6 ? box.y - random(40, 160) * u : -10,
          vy: random(50, 150) * u,
          s: random(2.4, 8) * u,
          sway: random(0, 6),
        });
    if (k === 'steam')
      for (this.debt += dt * 7; this.debt > 1; this.debt--)
        this.add({
          k,
          x: cx + random(-0.3, 0.3) * box.w,
          y: box.y + box.h * random(0.05, 0.35),
          vy: -random(55, 95) * u,
          s: random(110, 210) * u,
          sway: random(0, 6),
          seed: Math.floor(random(1, 60)),
        });
  }

  draw(dt, box, W, H) {
    const { rig } = this;
    if (this.t < 0) return;
    this.spawn(dt, box, W, H);
    this.t += dt || 1e-4;
    let n = 0;
    let m = 0;
    const b = this.buf;
    const dust = this.dust;
    const sheets = { grains: [], sprinkle: [] };
    for (const q of this.air) {
      q.l += dt;
      q.r += q.w * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.out) q.a -= dt * 2.4;
      if (q.k === 'steam') {
        q.x += Math.sin(q.l * 1.3 + q.sway) * 14 * dt;
        q.s += 42 * dt;
        q.v = Math.min(q.l / 0.7, 1) * Math.max(0, 1 - q.l / 2.7) * 0.2 * q.a;
        if (q.l > 2.7) q.a = 0;
      } else if (q.k === 'sugar') {
        q.x += Math.sin(q.l * 1.7 + q.sway) * 16 * dt;
        q.v = Math.min(1, q.l * 4) * 0.9 * q.a;
      } else {
        const d = Math.exp(-1.3 * dt);
        q.vx *= d;
        q.vy = q.vy * d + (325 + q.z * 380) * dt;
        q.w *= Math.exp(-dt * 0.4);
        // اصطدام الحبة بالسطح المحدّب قبل تدحرجها إلى الطرف الأقرب.
        const side = (q.x - box.x) / box.w - 0.5;
        if (
          q.bounce &&
          q.vy > 0 &&
          Math.abs(side) < 0.41 &&
          q.y >= box.y + box.h * (0.07 + side * side * 1.45)
        ) {
          q.vy *= -0.33;
          q.vx += Math.sign(side) * random(64, 130);
          q.w = random(-12, 12);
          q.bounce = false;
        }
        sheets[q.k === 'sprinkle' ? 'sprinkle' : 'grains'].push(q);
      }
      q.vanish = q.k === 'steam' ? 1 : 1 - span(q.y, box.y + box.h * 0.82, box.y + box.h * 1.2);
      if (q.k === 'sugar' || q.k === 'steam')
        dust.set([q.x, q.y, q.s * rig.dpr, 2 * (q.seed ?? 0) + Math.max(0, q.v) * q.vanish], m++ * 4);
      if (q.y > H + 40 || q.a <= 0 || q.vanish === 0) q.dead = true;
    }
    this.air = this.air.filter((q) => !q.dead);
    for (const [name, l] of Object.entries(sheets)) {
      n = 0;
      for (const q of l)
        b.set(
          [q.x, q.y, q.s * 1.45 * rig.dpr, q.r, q.c, Math.min(1, q.l * 9) * Math.max(0, q.a) * q.vanish, 0],
          n++ * 7,
        );
      rig.grains(name, b, n);
    }
    rig.points(dust, m, [1, 0.985, 0.95]);
    if (this.kind === 'pour') this.pour(dt, box);
  }

  // المسار متعرّج على طول المنتج: [منتصف س، منتصف ص، الطول، العرض، الميل] كنسبة من عرض الصورة
  at(v) {
    const [cx, cy, L, A, rot] = this.zone;
    const p = (v - 0.5) * L;
    const q = A * Math.sin(v * 25 + 0.22 * Math.sin(v * 11)) * (0.86 + 0.11 * Math.cos(v * 10));
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    return [this.W * (cx + c * p - s * q), this.H * cy + this.W * (s * p + c * q)];
  }

  pour(dt, box) {
    const t = this.t;
    const T0 = 0.75;
    const v = span(t, T0, T0 + POUR);
    const k = box.w / this.W;
    const u = clamp(Math.min(box.w / 570, box.y / 245), 0.34, 1.05);
    const flight = 0.17;
    const up = ease(span(t, 0, 0.4)) * (1 - ease(span(t, T0 + POUR + 0.06, T0 + POUR + 0.6)));
    const on =
      ease(span(t, T0 - 0.42, T0 - flight)) * (1 - ease(span(t, T0 + POUR - flight, T0 + POUR + 0.2)));
    if (up > 0) {
      const f = Math.round(on * 7);
      const l = POT_LIP[f];
      // طرف الخيط في الصورة بعد دوران القطعة وميلها، وفوهة الركوة تسبقه بزمن السقوط.
      const point = (time) => {
        const [x, y] = this.at(span(time, T0, T0 + POUR));
        const dx = x * k - box.w / 2,
          dy = y * k - box.h / 2;
        const c = Math.cos(box.angle),
          s = Math.sin(box.angle);
        return [box.x + box.w / 2 + c * dx - s * dy, box.y + box.h / 2 + c * dy + s * dx];
      };
      const [lx] = point(t + flight);
      const ly = box.y - 24 * u - (1 - up) * 64 * u;
      if (t > T0 - flight && t < T0 + POUR) {
        const pts = [];
        const first = span(t, T0 + POUR - flight, T0 + POUR);
        const last = span(t, T0 - flight, T0);
        for (let i = 0; i <= 18; i++) {
          const s = first + ((last - first) * i) / 18;
          const [x, y] = point(t + flight * (1 - s));
          pts.push([
            x,
            ly + (y - ly) * (0.28 * s + 0.72 * s * s),
            (5.8 - 2.6 * s) * u * (1 + 0.085 * Math.sin(s * 9 - t * 20)) * Math.min(1, (1 - first) * 3),
          ]);
        }
        this.rig.ribbon(pts);
      }
      drawPot(this.rig, f, place({ x: lx, y: ly, scale: 0.72 * u, ax: l[0], ay: l[1] }), up);
    }
    if (t < T0 || (this.done && t > T0 + POUR + 1.6)) return;
    const N = 230;
    const upto = Math.ceil(v * N);
    while (this.path.length < upto) {
      this.path.push(this.at(this.path.length / N));
      if (Math.random() < 0.022)
        this.drips.push({ i: this.path.length - 1, l: 0, m: random(0.014, 0.043) * this.W });
    }
    for (const d of this.drips) d.l += (d.m - d.l) * Math.min(1, dt * 1.6);
    this.done = v >= 1;
    // رأس الأثر يلامس الخيط في الإطار نفسه حتى عند انخفاض معدّل الرسم.
    this.path.push(this.at(v));
    this.glaze();
    this.path.pop();
  }

  glaze() {
    const g = this.ink;
    const p = this.path;
    const w = this.W * 0.019;
    if (p.length < 2) return;
    g.clearRect(0, 0, this.W, this.H);
    g.lineCap = g.lineJoin = 'round';
    const layer = (col, d, e, f) => {
      g.strokeStyle = col;
      g.lineWidth = w * f;
      g.beginPath();
      g.moveTo(p[0][0] + d, p[0][1] + e);
      for (let i = 1; i < p.length; i++) g.lineTo(p[i][0] + d, p[i][1] + e);
      g.stroke();
      g.lineWidth = w * 0.64 * f;
      g.beginPath();
      for (const q of this.drips) {
        const a = p[q.i];
        g.moveTo(a[0] + d, a[1] + e);
        g.lineTo(a[0] + d + q.l * 0.07, a[1] + q.l + e);
      }
      g.stroke();
    };
    layer('rgba(40,14,3,.32)', w * 0.22, w * 0.5, 1.2);
    layer('#2a0f06', 0, 0, 1);
    layer('#521f0c', -w * 0.05, -w * 0.09, 0.73);
    layer('#763b20', -w * 0.09, -w * 0.18, 0.36);
    g.globalAlpha = 0.65;
    layer('#d69e78', -w * 0.12, -w * 0.24, 0.085);
    g.globalAlpha = 1;
  }
}
