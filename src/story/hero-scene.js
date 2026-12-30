// المشهد الأول: صورة الفرن المصغّر المعتمدة، مفصولة إلى طبقات، كل طبقة تتحرك وحدها.
// الإحداثيات كلها ببكسل الصورة الأصلية 1350×760.
import { place } from '../lib/matrix.js';
import { Mixer } from './mixer.js';
import { KitchenAir, Motes } from './flour.js';

const W = 1350;
const H = 760;
const S = Math.sin;
const LAYERS = { b1: [94, 221, 363, 481], b2: [527, 328, 199, 239], b3: [678, 291, 222, 238] };
export const HERO_BAKER = { x: 222, y: 560, size: 455 };

export class HeroScene {
  constructor(rig) {
    this.rig = rig;
    this.motes = new Motes(72);
    this.air = new KitchenAir();
    this.mixer = new Mixer(rig);
    this.mill = 0;
    this.hook = 0;
    this.kneadPulse = 0;
    this.drive = 0;
  }

  static assets = [
    ['plate', 'hero/plate.webp'],
    ['b1', 'hero/baker-1.webp'],
    ['b2', 'hero/baker-2.webp'],
    ['b3', 'hero/baker-3.webp'],
    ['mill', 'hero/mill.webp'],
  ];

  // p: تقدّم المشهد بالتمرير. الكاميرا تقترب وتنزاح، وعلى الموبايل تمشي بمحاذاة الطاولة.
  camera(p) {
    const { w, h } = this.rig;
    const portrait = w / h < 0.95;
    let k;
    let cx;
    let cy;
    if (portrait) {
      k = ((h * 0.62) / H) * (1 + p * 0.05);
      const half = w / k / 2;
      const travel = Math.sin(Math.min(1, p / 0.8) * Math.PI);
      cx = 330 + 620 * travel * travel * (3 - 2 * travel); // جولة نحو الطاحونة ثم عودة إلى البطل قبل أن يقفز
      cx = Math.max(half, Math.min(W - half, cx));
      cy = H / 2;
      return { k, ox: w / 2 - cx * k, oy: h * 0.31 - cy * k, portrait };
    }
    // في الشاشة العريضة نمدّ الظل تحت العنوان كي تبقى الوصلة وأيدي الخباز في مجال الرؤية.
    const viewWidth = Math.min(w, 2 * h);
    k = Math.max(viewWidth / W, h / H) * (1.03 + p * 0.09);
    cx = W / 2 - 24 + p * 22;
    cy = H / 2 + 6 - p * 14;
    const hw = viewWidth / k / 2;
    const hh = h / k / 2;
    cx = Math.max(hw, Math.min(W - hw, Math.min(cx, hw + 56 + p * 34)));
    cy = Math.max(hh, Math.min(H - hh, cy));
    return { k, ox: viewWidth / 2 - cx * k, oy: h / 2 - cy * k, portrait };
  }

  // ضغطة عجن: دفعٌ سريع وعودة أبطأ
  static press(t, f = 1) {
    const c = (t * f) % 1;
    return c < 0.38 ? S(((c / 0.38) * Math.PI) / 2) : Math.cos((((c - 0.38) / 0.62) * Math.PI) / 2) ** 1.4;
  }

  draw(t, dt, p, { speed = 0, leave = 0, mouse = [0, 0] } = {}) {
    const R = this.rig;
    const cam = this.camera(p);
    const { k } = cam;
    this.cam = cam;
    const mx = mouse[0] * 11;
    const my = mouse[1] * 6;
    // عمق بسيط: القريب من الكاميرا ينزاح أكثر من البعيد
    const at = (x, y, d) => place({ x: cam.ox + (x + mx * d) * k, y: cam.oy + (y + my * d) * k, scale: k });
    const spin = 1 + Math.min(2.2, Math.abs(speed) * 1.6);
    this.mill += dt * 0.15 * spin;
    // تخزين زاوية الدوران يمنع أي قفزة عند تغيير السرعة. يتباطأ المحرّك تدريجياً بعد اللمس.
    const response = this.kneadPulse > this.drive ? 10 : 4.5;
    this.drive += (this.kneadPulse - this.drive) * (1 - Math.exp(-dt * response));
    this.hook += dt * 0.47 * Math.sqrt(spin) * (1 + 0.62 * this.drive);
    const turn = this.mixer.rotation(this.hook, this.drive);
    R.begin();
    R.sprite('plate', {
      w: W,
      h: H,
      m: at(0, 0, 0.3),
      grid: [1, 1],
      stir: turn,
      glow: [800, 240, 190, 0.1 * S(t * 0.7) + 0.05 * S(t * 1.9)],
    });
    this.mixer.draw(turn, at(0, 0, 0.3));
    if (R.has('mill'))
      R.frames('mill', this.mill, { cols: 10, rows: 10, count: 96, w: 400, h: 288, m: at(830, 295, 0.35) });

    // حامل الصينية
    const b = S(t * 1.7);
    this.layer('b3', at, 0.4, [
      { half: [0, -1, -190, -90], pivot: [60, 200], rot: 0.022 * b },
      { seg: [58, 30, 62, 70], r: [48, 64], pivot: [58, 100], rot: 0.06 * S(t * 1.1 + 1) },
      {
        seg: [100, 145, 200, 140],
        r: [30, 52],
        pivot: [70, 150],
        rot: 0.03 * S(t * 1.7 + 0.5),
        move: [0, 1.6 * b],
      },
    ]);
    // العجّان الثاني
    const q = HeroScene.press(t + 0.4, 0.62);
    this.layer('b2', at, 0.45, [
      { half: [0, -1, -165, -70], pivot: [60, 170], rot: 0.055 * q, move: [2 * q, 4 * q] },
      { seg: [110, 30, 115, 80], r: [50, 66], pivot: [105, 115], rot: -0.05 * q + 0.03 * S(t * 0.9) },
      { seg: [135, 196, 160, 200], r: [34, 50], pivot: [150, 222], scale: [1 + 0.07 * q, 1 - 0.11 * q] },
    ]);
    // البطل: يضغط العجينة بكل جسمه، والعجينة تنبسط تحته ثم تعود
    if (leave < 1) {
      const f = HeroScene.press(t, 0.72);
      const look = Math.min(1, leave * 2.5);
      const work = 1 - look;
      const bl = t % 4.1 < 0.15 ? S(((t % 4.1) / 0.15) * Math.PI) : 0;
      const bones = [
        {
          half: [0, -1, -400, -180],
          pivot: [120, 395],
          rot: (0.052 * f - 0.01) * work - 0.035 * look,
          move: [4 * f * work, 7 * f * work + 10 * look],
        },
        {
          seg: [95, 75, 145, 170],
          r: [92, 118],
          pivot: [140, 225],
          rot: (0.045 * S(t * 1.15) - 0.05 * f) * work - 0.1 * look - mouse[1] * 0.03,
        },
        { seg: [212, 330, 262, 335], r: [46, 72], pivot: [230, 340], move: [5 * f * work, 12 * f * work] },
        {
          seg: [225, 405, 305, 405],
          r: [44, 82],
          pivot: [265, 452],
          scale: [1 + 0.085 * f * work, 1 - 0.135 * f * work],
        },
      ];
      if (bl > 0.05 || mouse[0] || mouse[1])
        for (const [x, y] of [
          [154, 138],
          [192, 126],
        ])
          bones.push({
            seg: [x - 3, y, x + 3, y],
            r: [9, 17],
            pivot: [x, y + 2],
            scale: [1, 1 - 0.32 * bl],
            move: [-mouse[0] * 2, -mouse[1] * 1.6],
          });
      this.layer('b1', at, 0.75, bones, 1 - Math.max(0, (leave - 0.58) / 0.1));
    }
    this.air.draw(this, t, dt, leave, turn);
    this.motes.draw(R, t, 0.69);
  }

  layer(name, at, depth, bones, alpha = 1) {
    if (alpha <= 0) return;
    const [x, y, w, h] = LAYERS[name];
    this.rig.sprite(name, {
      w,
      h,
      m: at(x, y, depth),
      bones,
      alpha,
      grid: name === 'b1' ? [84, 106] : [44, 54],
    });
  }

  toScreen(x, y) {
    const c = this.cam;
    return [c.ox + x * c.k, c.oy + y * c.k];
  }
}
