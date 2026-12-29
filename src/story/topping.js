// ما يفعله الخباز وهو واقف على كل كرت: يرش السمسم، يشرّ الشوكولا، يرش الفستق أو السكر الناعم.
// الحبات تسقط أمام الكرت ثم تستقر على لوحة داخله، فتنقلب معه وتبقى عند العودة إليه.
import { clamp, ease, random, span } from '../lib/math.js';
import { multiply, place, transform } from '../lib/matrix.js';
import { handAt } from './actor.js';
import { drawPot, POT, POT_HAND, POT_LIP } from './pot.js';

const SCOOP = { w: 560, h: 269, hand: [84, 109], lip: [505, 124] };

// n: عدد الحبات في الرشّة
// spots: أين يقف على الكرت (من عرضه) وإلى أي جهة يلتفت (-1 يسار الشاشة)
// zone: مكان كرواسان الشوكولا في الصورة [وسط س، مدى س، من ص، إلى ص] حتى لا تنزل الشوكولا على الزعتر أو الجبنة
const ACTS = [
  {
    tool: 'scoop-sesame',
    grain: 'sesame',
    n: 300,
    spots: [
      [-0.05, 1],
      [0.05, -1],
    ],
  },
  {
    tool: 'pot',
    pour: true,
    spots: [
      [-0.06, -1],
      [0.05, 1],
    ],
    zone: [
      [0.19, 0.155, 0.045, 0.25],
      [0.72, 0.17, 0.012, 0.085],
    ],
  },
  {
    tool: 'scoop-pista',
    grain: 'pista',
    n: 210,
    spots: [
      [-0.02, 1],
      [0.06, -1],
    ],
  },
  {
    toss: true,
    grain: 'sesame',
    n: 320,
    spots: [
      [-0.06, 1],
      [0.06, -1],
    ],
  },
  {
    tool: 'scoop-sugar',
    grain: 'sugar',
    n: 950,
    spots: [
      [-0.05, 1],
      [0.05, -1],
    ],
  },
];
export const PROPS = ['scoop-sesame', 'scoop-pista', 'scoop-sugar', 'pot', 'grains'];
// مدد الفصل بالثواني: رفع اليد، الرش في مكان واحد، الالتفاف، والسكب
const RAISE = 0.42;
const SPOT = 1.5;
const TURN = 0.34;
const POUR = 1.9;

export class Topping {
  // cards: عناصر الكروت، وداخل كل منها canvas.top بمقاس الصورة
  constructor(cards) {
    this.layers = cards.map((n) => {
      const canvas = n.querySelector('.top');
      return { canvas, ctx: canvas.getContext('2d'), count: 0, path: [], drips: [] };
    });
    this.air = [];
    this.buf = new Float32Array(420 * 7);
    this.quality = 1;
    this.t = -1;
    this.i = 0;
    this.ready = false;
    this.sheet = new Image();
    this.sheet.src = '/assets/props/grains.webp';
  }

  // تجهيز مسبق حتى لا تتلبك أول رشّة
  async warm(rig) {
    await this.sheet.decode();
    this.grains = await createImageBitmap(this.sheet);
    const c = this.layers[0];
    c.ctx.globalAlpha = 0;
    c.ctx.drawImage(this.grains, 0, 0, 8, 8);
    c.ctx.globalAlpha = 1;
    rig.warm();
    this.ready = true;
  }

  layout(cardW, imageH, H) {
    if (!imageH || (this.cardW === cardW && this.imageH === imageH && this.H === H)) return;
    this.cardW = cardW;
    this.imageH = imageH;
    this.H = H;
    this.scale = H / 900;
    const d = Math.min(devicePixelRatio || 1, 1.5);
    for (const c of this.layers) {
      c.canvas.style.height = `${imageH}px`;
      const w = Math.round(cardW * d);
      const h = Math.round(imageH * d);
      if (c.canvas.width !== w || c.canvas.height !== h) {
        c.canvas.width = w;
        c.canvas.height = h;
      }
      c.ctx.setTransform(d, 0, 0, d, 0, 0);
      this.wipe(c);
    }
    if (this.t > 0) this.start(this.i);
  }

  wipe(c) {
    c.ctx.clearRect(0, 0, this.cardW, this.imageH);
    c.count = 0;
    c.path = [];
    c.drips = [];
    c.canvas.style.opacity = 1;
  }

  start(i) {
    this.i = i;
    this.t = 0;
    this.debt = 0;
  }
  stop() {
    this.t = -1;
    this.pouring = null;
  }

  get act() {
    return ACTS[this.i];
  }
  get length() {
    const a = this.act;
    return RAISE * 2 + (a.pour ? POUR : SPOT) * a.spots.length + TURN * (a.spots.length - 1);
  }
  // بعد أن ينتهي يبقى على نفس الوضعية والجهة، فلا تقفز صورته
  get idle() {
    const a = this.act;
    const on = this.t >= 0;
    return { pose: a.toss ? 'wave' : 'point', flip: (on ? a.spots.at(-1)[1] : a.spots[0][1]) < 0 };
  }
  get busy() {
    return this.t >= 0 && this.t < this.length;
  }

  // الوضعية الحالية: موضع القدمين، الجهة، ميل الذراع والأداة، وهل نرش الآن
  pose() {
    const a = this.act;
    const t = this.t;
    const up = ease(span(t, 0, RAISE)) * (1 - ease(span(t, this.length - RAISE, this.length)));
    const q = t - RAISE;
    const S = a.pour ? POUR : SPOT;
    const L = S + TURN;
    const k = Math.min(a.spots.length - 1, Math.max(0, Math.floor(q / L)));
    const r = q - k * L;
    const last = k === a.spots.length - 1;
    const turn = last ? 0 : span(r, S, L);
    const s = a.spots[k];
    const n = a.spots[k + 1] || s;
    const step = 4 * up * (1 - up) * 0.45;
    const o = {
      x: (s[0] + (n[0] - s[0]) * ease(turn)) * up,
      face: turn > 0.5 ? n[1] : s[1],
      up,
      hop: Math.max(4 * turn * (1 - turn), step),
      q,
      r,
      k,
    };
    if (a.pour) {
      const on = ease(span(r, 0, 0.4)) * (1 - ease(span(r, S - 0.32, S)));
      const sw = Math.sin(q * 5);
      return {
        ...o,
        arm: -0.16 + 0.04 * sw * on,
        tilt: 0.06 + on * 0.66,
        on: r > 0.34 && r < S - 0.24 && q > 0,
      };
    }
    const on = r > 0.12 && r < S - 0.1 && q > 0 && t < this.length - RAISE;
    const shake = on ? Math.sin(q * 19) : 0;
    return {
      ...o,
      arm: -0.12 + 0.07 * shake,
      tilt: 0.1 + 0.42 * span(r, 0, 0.2) * (1 - span(r, S - 0.15, S)) + 0.07 * shake,
      on,
    };
  }

  // يرسم الأداة خلف الكف (قبل رسم الخباز) ويعيد فوهتها على الشاشة
  tool(rig, m, P) {
    const a = this.act;
    if (!a.tool || P.up <= 0.02) return null;
    const [x, y] = handAt('point', P.arm);
    const grow = 0.55 + 0.45 * P.up;
    const alpha = span(P.up, 0, 0.35);
    if (a.pour) {
      const f = clamp(Math.round(P.tilt / POT.step), 0, POT.frames - 1);
      const [ax, ay] = POT_HAND[f];
      const M = multiply(m, place({ x, y, scale: 0.98 * grow, rot: P.tilt - f * POT.step, ax, ay }));
      drawPot(rig, f, M, alpha);
      return transform(M, POT_LIP[f]);
    }
    const [ax, ay] = SCOOP.hand;
    const M = multiply(m, place({ x, y, scale: 0.42 * grow, rot: P.tilt, ax, ay }));
    rig.sprite(a.tool, { w: SCOOP.w, h: SCOOP.h, m: M, alpha, grid: [1, 1] });
    return transform(M, SCOOP.lip);
  }

  // o: فوهة الأداة أو الكف على الشاشة، box: يسار وأعلى الكرت
  emit(dt, o, P, box) {
    const a = this.act;
    const k = this.scale;
    if (!o || !P.on || !a.grain) return;
    this.debt +=
      ((a.n * this.quality * dt) / (a.spots.length * (SPOT - 0.22))) *
      (a.toss ? 1.7 * Math.max(0, Math.sin(P.r * 13)) + 0.2 : 1 + 0.8 * Math.sin(P.q * 38));
    while (this.debt >= 1 && this.air.length < 400) {
      this.debt--;
      const sugar = a.grain === 'sugar';
      const f = P.face;
      const vx = (a.toss ? random(-0.35, 1) * 330 * f : random(-190, 200) + 30 * f) * k;
      const vy = (a.toss ? random(-520, -260) : random(-60, 70)) * k;
      this.air.push({
        kind: a.grain,
        i: this.i,
        x: o[0] + random(-9, 9) * k,
        y: o[1] + random(-4, 4) * k,
        vx,
        vy,
        g: (sugar ? 420 : 1150) * k,
        drag: sugar ? 1.5 : 0.35,
        s:
          (sugar ? random(1.6, 4.4) : a.grain === 'pista' ? random(7, 14) : random(9, 13)) *
          Math.max(0.72, k),
        c: Math.floor(random(0, 4)),
        r: random(0, 6.28),
        w: random(-9, 9),
        land: box.y + this.imageH * (0.07 + 0.9 * Math.sqrt(Math.random())),
        stick: Math.random() < 0.86,
        l: 0,
      });
    }
  }

  step(dt, box, H) {
    const live = this.t >= 0;
    if (live && this.ready) {
      this.t += dt;
      const c = this.layers[this.i];
      if (this.t < RAISE && (c.count || c.path.length)) {
        c.canvas.style.opacity = 1 - span(this.t, 0, RAISE * 0.85);
        if (this.t > RAISE * 0.86) this.wipe(c);
      }
    }
    for (const q of this.air) {
      const d = Math.exp(-q.drag * dt);
      q.vx *= d;
      q.vy = q.vy * d + q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.r += q.w * dt;
      q.l += dt;
      const x = q.x - box.x;
      const inside = x > 5 && x < this.cardW - 5;
      if (q.vy > 0 && q.y > q.land && !q.done) {
        if (inside && (q.kind === 'choco' || (q.stick && live && q.i === this.i))) {
          if (q.kind !== 'choco') this.settle(q, x, q.land - box.y);
          q.dead = true;
        } else {
          q.done = true;
          if (inside && !q.stick) {
            q.vy *= -0.28;
            q.vx += random(-60, 60) * this.scale;
          }
        }
      }
      if (q.y > H + 20) q.dead = true;
    }
    this.air = this.air.filter((q) => !q.dead);
  }

  settle(q, x, y) {
    const c = this.layers[this.i];
    const g = c.ctx;
    c.count++;
    if (q.kind === 'sugar') {
      const puff = Math.random() < 0.14;
      const r = puff ? random(14, 30) * this.scale : q.s * random(0.6, 1.15);
      const e = puff ? 0.16 : 0.85;
      const h = g.createRadialGradient(x, y, 0, x, y, r);
      h.addColorStop(0, `rgba(255,253,248,${e})`);
      h.addColorStop(0.45, `rgba(255,252,246,${e * 0.6})`);
      h.addColorStop(1, 'rgba(255,252,246,0)');
      g.fillStyle = h;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      return;
    }
    if (!this.grains) return;
    const s = q.s * 1.08;
    const row = q.kind === 'pista' ? 128 : 0;
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(45,20,6,.34)';
    g.beginPath();
    g.ellipse(s * 0.09, s * 0.17, s * 0.4, s * 0.26, q.r, 0, 6.3);
    g.fill();
    g.rotate(q.r);
    g.drawImage(this.grains, q.c * 128, row, 128, 128, -s / 2, -s / 2, s, s);
    g.restore();
  }

  // خيط الشوكولا: يتدلى من فوهة الركوة، ويترك على الصورة خطوطاً لامعة تسيل قليلاً
  pour(rig, dt, o, P, box) {
    const c = this.layers[this.i];
    const k = Math.max(0.62, this.scale);
    if (this.t < 0 || !this.act.pour) {
      this.pouring = 0;
      return;
    }
    if (o && P.on) {
      const [cx, ax, y0, y1] = this.act.zone[P.k];
      if (!this.pouring) this.cut = true;
      // عدة نقاط في كل إطار حتى يبقى الخط منحنياً ولو بطؤ الجهاز
      const N = 8;
      const from = this.pouring || 0;
      this.pouring = from + dt;
      const spot = (z) => {
        const v = Math.min(1, z / (POUR - 0.58));
        const w = v * 34;
        const m = (y0 + y1) / 2;
        const h = ((y1 - y0) / 2) * (0.86 + 0.14 * Math.sin(v * 11));
        return [
          this.cardW * (cx + ax * (2 * v - 1) * P.face + 0.012 * Math.sin(w * 0.5)),
          this.imageH * (m + h * Math.sin(w)),
          (5.4 + 1.1 * Math.sin(z * 7) - 0.9 * Math.abs(Math.cos(w))) * k,
        ];
      };
      const h = spot(this.pouring);
      const reach = span(this.pouring, 0, 0.2);
      const end = [box.x + h[0], box.y + h[1]];
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const s = (i / 18) * reach;
        pts.push([
          o[0] + (end[0] - o[0]) * s ** 1.8,
          o[1] + (end[1] - o[1]) * s,
          (6.4 - 3 * Math.sqrt(s)) * k * (1 + 0.09 * Math.sin(i * 1.4 - P.q * 26)),
        ]);
      }
      rig.ribbon(pts);
      if (reach >= 1) {
        for (let i = 1; i <= N; i++) {
          const q = spot(from + (dt * i) / N);
          const l = c.path.at(-1);
          if (this.cut || !l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 2.2) {
            q[3] = this.cut || !l;
            this.cut = false;
            c.path.push(q);
            c.fresh = true;
          }
        }
        if (Math.random() < dt * 5)
          c.drips.push({
            i: c.path.length - 1,
            l: 0,
            m: random(0.03, 0.1) * this.imageH * (P.k ? 0.3 : 1),
            w: random(4, 6) * k,
          });
      }
    } else if (this.pouring) {
      // نقطة أخيرة تسقط حين ترتفع الركوة
      if (o && P.q > 0)
        this.air.push({
          kind: 'choco',
          i: -1,
          x: o[0],
          y: o[1],
          vx: 0,
          vy: 40,
          g: 900 * k,
          drag: 0.1,
          s: 11 * k,
          c: 0,
          r: 0,
          w: 0,
          land: box.y + this.imageH * 0.08,
          l: 0.1,
        });
      this.pouring = 0;
    }
    let run = false;
    for (const d of c.drips)
      if (d.l < d.m) {
        d.l = Math.min(d.m, d.l + dt * (d.m - d.l + 4) * 0.75);
        if (d.m - d.l > 0.6) run = true;
      }
    // رأس الخيط يغطي آخر الأثر، فيكفي تحديث الصورة كل ثلاثة إطارات
    if (c.path.length > 1 && (c.fresh || run) && (this.beat = (this.beat || 0) + 1) % 3 === 0) {
      this.glaze(c);
      c.fresh = false;
    }
  }

  glaze(c) {
    const g = c.ctx;
    const p = c.path;
    g.clearRect(0, 0, this.cardW, this.imageH);
    g.lineCap = g.lineJoin = 'round';
    const layer = (col, dx, dy, f) => {
      g.strokeStyle = g.fillStyle = col;
      // المقاطع المتجاورة ذات السماكة نفسها تُرسم بضربة واحدة
      let lw = 0;
      g.beginPath();
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1];
        const b = p[i];
        const z = a[3] ? a : p[i - 2] || a;
        if (b[3]) continue;
        const n = Math.round(b[2] * 1.6) / 1.6;
        if (n !== lw) {
          if (lw) g.stroke();
          lw = n;
          g.lineWidth = n * f;
          g.beginPath();
        }
        g.moveTo((z[0] + a[0]) / 2 + dx, (z[1] + a[1]) / 2 + dy);
        g.quadraticCurveTo(a[0] + dx, a[1] + dy, (a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy);
      }
      if (lw) g.stroke();
      for (const d of c.drips) {
        const a = p[d.i];
        if (!a) continue;
        const y = Math.min(this.imageH - 4, a[1] + d.l);
        g.lineWidth = d.w * 0.72 * f;
        g.beginPath();
        g.moveTo(a[0] + dx, a[1] + dy);
        g.lineTo(a[0] + dx, y + dy);
        g.stroke();
        g.beginPath();
        g.ellipse(a[0] + dx, y + dy, d.w * 0.62 * f, d.w * 0.85 * f, 0, 0, 6.3);
        g.fill();
      }
    };
    const w = p[0][2];
    layer('rgba(40,14,3,.3)', w * 0.22, w * 0.5, 1.18);
    layer('#2a0f06', 0, 0, 1);
    layer('#4a1d0c', -w * 0.06, -w * 0.09, 0.62);
    g.globalAlpha = 0.6;
    layer('#c98f63', -w * 0.15, -w * 0.24, 0.13);
    g.globalAlpha = 1;
  }

  draw(rig) {
    let n = 0;
    const b = this.buf;
    for (const q of this.air) {
      if (q.kind === 'sugar' || n >= 420) continue;
      b.set(
        [
          q.x,
          q.y,
          q.s * 1.45 * rig.dpr,
          q.r,
          q.kind === 'pista' ? q.c + 4 : q.c,
          Math.min(1, q.l * 14),
          q.kind === 'choco' ? 1 : 0,
        ],
        n++ * 7
      );
    }
    rig.grains('grains', b, n);
    n = 0;
    for (const q of this.air)
      if (q.kind === 'sugar' && n < 700)
        b.set([q.x, q.y, q.s * 1.7 * rig.dpr, Math.min(0.95, q.l * 9)], n++ * 4);
    rig.points(b, n, [1, 0.99, 0.965]);
  }
}
