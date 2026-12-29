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
    } = {}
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
      const x = ((q.x + t * 0.008 * q.z + 0.012 * Math.sin(t * 0.5 + q.f)) % 1) * rig.w;
      const y = ((((q.y - t * 0.012 * q.z) % 1) + 1) % 1) * rig.h;
      this.buf.set(
        [x, y, (2 + q.z * 5) * rig.dpr, alpha * q.z * (0.35 + 0.3 * Math.sin(t * 0.9 + q.f))],
        i * 4
      );
    });
    rig.points(this.buf, this.m.length, [1, 0.9, 0.72]);
  }
}
