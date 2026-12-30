// طحين وفتات: جزيئات خفيفة تُرسم دفعة واحدة على بطاقة الرسوم.
const COLORS = {
  flour: [1, 0.97, 0.9],
  sesame: [0.93, 0.78, 0.5],
  choco: [0.24, 0.12, 0.06],
  cream: [1, 0.96, 0.88],
  pista: [0.55, 0.6, 0.25],
};

export class Flour {
  constructor(max = 420) {
    this.max = max;
    this.p = [];
    this.buf = new Float32Array(max * 4);
    this.quality = 1;
  }

  burst(
    x,
    y,
    {
      n = 40,
      speed = 220,
      up = 0.6,
      size = [6, 26],
      life = [0.6, 1.5],
      spread = 20,
      dir = null,
      drag = 2.2,
      g = 160,
      a = 0.5,
      kind = 'flour',
    } = {},
  ) {
    n = Math.round(n * this.quality);
    for (let i = 0; i < n && this.p.length < this.max; i++) {
      const an = dir === null ? Math.random() * 6.283 : dir + (Math.random() - 0.5) * 0.9;
      const v = speed * (0.25 + Math.random() * 0.75);
      const L = life[0] + Math.random() * (life[1] - life[0]);
      this.p.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread * 0.4,
        vx: Math.cos(an) * v,
        vy: Math.sin(an) * v * (dir === null ? 0.6 : 1) - speed * up * Math.random(),
        s: size[0] + Math.random() * (size[1] - size[0]),
        L,
        l: L,
        drag,
        g,
        a,
        kind,
        seed: Math.floor(Math.random() * 64),
      });
    }
  }

  step(dt) {
    for (const q of this.p) {
      q.l -= dt;
      const d = Math.exp(-q.drag * dt);
      q.vx *= d;
      q.vy = q.vy * d + q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.kind === 'flour') q.s += dt * 16;
    }
    this.p = this.p.filter((q) => q.l > 0);
  }

  draw(rig) {
    for (const [kind, c] of Object.entries(COLORS)) {
      let n = 0;
      for (const q of this.p) {
        if (q.kind !== kind) continue;
        const k = q.l / q.L;
        const i = n * 4;
        this.buf[i] = q.x;
        this.buf[i + 1] = q.y;
        this.buf[i + 2] = q.s * rig.dpr;
        this.buf[i + 3] = q.a * Math.min(1, k * 1.8) * Math.min(1, (1 - k) * 12 + 0.3) + q.seed * 2;
        n++;
      }
      rig.points(this.buf, n, c);
    }
  }
}

// ذرات طحين عالقة في ضوء النافذة داخل المشهد الأول
export class Motes {
  constructor(n = 46) {
    this.m = Array.from({ length: n }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.3 + Math.random() * 0.7,
      f: Math.random() * 6.28,
    }));
    this.buf = new Float32Array(n * 4);
  }
  draw(rig, t, alpha) {
    this.m.forEach((q, i) => {
      const x = ((1 + q.x + t * 0.008 * q.z + 0.012 * Math.sin(t * 0.5 + q.f)) % 1) * rig.w;
      const y = ((((q.y - t * 0.012 * q.z) % 1) + 1) % 1) * rig.h;
      const edge = Math.min(1, x / 24, (rig.w - x) / 24, y / 24, (rig.h - y) / 24);
      this.buf[i * 4] = x;
      this.buf[i * 4 + 1] = y;
      this.buf[i * 4 + 2] = (2 + q.z * 5) * rig.dpr;
      this.buf[i * 4 + 3] = edge * alpha * q.z * (0.35 + 0.3 * Math.sin(t * 0.9 + q.f));
    });
    rig.points(this.buf, this.m.length, [1, 0.9, 0.72]);
  }
}

// البخار يتصاعد من ثلاثة مواضع على الخبز، ويخف كلما اتسعت الغيمة وارتفعت.
export class KitchenAir {
  constructor() {
    this.steam = new Float32Array(24 * 4);
    this.dust = new Flour(80);
    this.lastPress = -1;
    this.burstArmed = true;
  }
  draw(scene, t, dt, leave, turn) {
    const R = scene.rig;
    const k = scene.cam.k;
    const cycle = Math.floor(t * 0.72 - 0.34);
    if (cycle !== this.lastPress && leave < 0.1) {
      this.lastPress = cycle;
      const [x, y] = scene.toScreen(367, 562);
      this.dust.burst(x, y, {
        n: 14,
        speed: 87 * k,
        up: 1.04,
        g: 105 * k,
        a: 0.57,
        spread: 95 * k,
        drag: 1.5,
        kind: 'cream',
        size: [1.6 * k, 4 * k],
        life: [0.45, 1.08],
      });
    }
    // رشّة خفيفة من موضع العجن عند ازدياد سرعة المحرّك، مرة واحدة لكل ضغطة.
    if (scene.drive < 0.12) this.burstArmed = true;
    if (this.burstArmed && scene.drive > 0.24 && leave < 0.1) {
      this.burstArmed = false;
      const [x, y] = scene.toScreen(421 + 79 * turn[0], 236 + 11 * turn[1]);
      this.dust.burst(x, y, {
        n: 9,
        speed: 82 * k,
        up: 0.4,
        dir: -Math.PI / 2 - 0.72 * turn[1],
        g: 64 * k,
        spread: 31 * k,
        drag: 1.65,
        kind: 'cream',
        size: [1.8 * k, 4.5 * k],
        life: [0.35, 0.66],
      });
    }
    this.dust.step(dt);
    this.dust.draw(R);
    const [x, y] = scene.toScreen(899, 534);
    if (x > R.w + 80 * k) return;
    for (let i = 0; i < 24; i++) {
      const lane = i % 3;
      const phase = (Math.floor(i / 3) / 8 + lane * 0.37 + t * (0.31 + lane * 0.021)) % 1;
      const sway = Math.sin(t * 1.55 + lane * 4 - phase * 5) * (4 + phase * 18) + phase * 23;
      const a = 0.092 * Math.sin(phase * Math.PI) ** 1.35;
      this.steam[i * 4] = x + (lane * 116 + sway) * k;
      this.steam[i * 4 + 1] = y - (phase * 138 + (lane === 1 ? 26 : 4)) * k;
      this.steam[i * 4 + 2] = (30 + phase * 96) * k * R.dpr;
      this.steam[i * 4 + 3] = 2 * (i + 1) + a;
    }
    R.points(this.steam, 24, [1, 0.92, 0.79]);
  }
}
