// متحكم التمرير: يحوّل موضع الصفحة (أياً كان مصدره: عجلة، لوحة لمس، مفاتيح، شريط، سحب) إلى قصة.
//
//   [ قبل المعرض ] [ خمس خطوات للمعرض ] [ الخروج نحو الفرن ]
//
// داخل المعرض: خطوة واحدة لكل دفعة، وأي انزلاق زائد يُلغى. منطقة الخروج غير موجودة في الصفحة
// أصلاً قبل مشاهدة الأصناف الخمسة، فلا يمكن القفز إلى الفوتر. الرجوع للأعلى متاح دائماً.
const STEP = 0.42;
const LOCK = 720;

export class ScrollGate {
  constructor({ story, stage, before, after, count, start = 0, seen = [0], onStep, canEnter }) {
    Object.assign(this, { story, stage, before, after, count, onStep, canEnter });
    this.cur = start;
    this.seen = new Set(seen);
    this.lock = 0;
    this.stepAt = 0;
    this.queue = null;
    this.ac = new AbortController();
    const o = { signal: this.ac.signal, passive: true };
    addEventListener('scroll', () => this.read(), o);
    addEventListener(
      'wheel',
      () => {
        this.wheelAt = performance.now();
        if (this.wheelAt < this.lock)
          this.lock = Math.max(this.lock, Math.min(this.wheelAt + 130, this.stepAt + 1500));
      },
      o
    );
    addEventListener('resize', () => this.measure(true), o);
    addEventListener(
      'touchstart',
      (e) => {
        const t = e.touches[0];
        this.touch = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, mode: null } : null;
      },
      o
    );
    addEventListener('touchmove', (e) => this.touchMove(e), { signal: this.ac.signal, passive: false });
    addEventListener(
      'touchend',
      () => {
        this.touch = null;
        this.read();
      },
      o
    );
    addEventListener('keydown', (e) => this.key(e), { signal: this.ac.signal });
    this.measure();
  }

  get complete() {
    return this.seen.size >= this.count;
  }
  get gEnd() {
    return this.before + STEP * this.count;
  }
  get y() {
    return scrollY / this.H;
  }
  center(i) {
    return this.before + STEP * (i + 0.5);
  }

  measure(keep) {
    const at = keep ? this.raw : null;
    this.H = this.stage.clientHeight;
    this.story.style.height = `${(this.gEnd + (this.complete ? this.after : 0) + 1) * this.H}px`;
    if (at != null && Math.abs(this.y - at) > 0.01) this.to(at);
  }

  to(v, smooth) {
    scrollTo({ top: v * this.H, behavior: smooth ? 'smooth' : 'instant' });
  }

  // موضع القصة دون خطوات المعرض
  get target() {
    const y = this.y;
    return y < this.before ? y : y < this.gEnd ? this.before : this.before + (y - this.gEnd);
  }

  get inside() {
    return this.y >= this.before - 0.02 && this.y < this.gEnd;
  }

  read() {
    const now = performance.now();
    const y = this.y;
    const i = Math.floor((y - this.before) / STEP);
    this.raw = y;
    if (this.free) return;
    if (y < this.before) {
      // خروج للأعلى: فقط من الكرت الأول، وإلا نرجع كرتاً كرتاً
      if (this.zone === 'gallery' && this.cur > 0) {
        this.move(-1, now);
        return;
      }
      if (this.zone !== 'exit') {
        this.zone = 'before';
        return;
      }
    }
    if (this.zone !== 'gallery') {
      if (this.zone === 'exit' && y >= this.gEnd) return;
      if (y < this.before) {
        this.zone = 'gallery';
        this.cur = this.count - 1;
        this.onStep(this.cur, 0);
        this.clamp();
        return;
      }
      if (this.zone === 'exit') {
        this.cur = this.count - 1;
      }
      this.zone = 'gallery';
      this.arm(now);
      this.clamp();
      return;
    }
    if (i === this.cur) return;
    if (i >= this.count) {
      if (this.complete && this.cur === this.count - 1 && now > this.lock) {
        this.zone = 'exit';
        return;
      }
      this.move(1, now);
      return;
    }
    this.move(Math.sign(i - this.cur), now);
  }

  arm(now) {
    this.lock = now + LOCK;
    this.stepAt = now;
  }

  clamp() {
    if (Math.abs(this.y - this.center(this.cur)) > 0.004) this.to(this.center(this.cur));
  }

  move(dir, now = performance.now()) {
    const next = this.cur + dir;
    if (now > this.lock && next >= 0 && next < this.count && this.canEnter()) {
      const was = this.complete;
      this.cur = next;
      this.seen.add(next);
      this.arm(now);
      if (!was && this.complete) this.measure();
      this.onStep(next, dir);
    }
    this.clamp();
  }

  // انتقال مباشر من الأزرار: يمر على الكروت واحداً واحداً حتى الهدف
  walk(i) {
    clearInterval(this.queue);
    const go = () => {
      if (i === this.cur || this.zone !== 'gallery') {
        clearInterval(this.queue);
        return;
      }
      this.move(Math.sign(i - this.cur));
    };
    go();
    this.queue = setInterval(go, 120);
  }

  touchMove(e) {
    const s = this.touch;
    if (!s || this.zone !== 'gallery' || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - s.x;
    const dy = s.y - t.clientY;
    if (!s.mode && Math.hypot(dx, dy) < 6) {
      if (e.cancelable) e.preventDefault();
      return;
    }
    // سحب للأعلى أو نحو اليمين = التالي (اتجاه القراءة العربي)
    const d = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
    const dir = Math.sign(d);
    if (!s.mode) {
      const out =
        Math.abs(dy) >= Math.abs(dx) &&
        ((dir < 0 && this.cur === 0) || (dir > 0 && this.cur === this.count - 1 && this.complete));
      s.mode = out ? 'native' : 'swipe';
    }
    if (s.mode === 'native') return;
    if (e.cancelable) e.preventDefault();
    if (!s.done && Math.abs(d) > 34) {
      s.done = true;
      this.move(dir);
    }
  }

  key(e) {
    if (this.zone !== 'gallery' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.move(1);
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.move(-1);
    }
  }

  // قفزة مقصودة (روابط القائمة، العودة من صفحة منتج)
  jump(v, { zone, cur } = {}) {
    clearInterval(this.queue);
    if (cur != null) {
      this.cur = cur;
      this.onStep(cur, 0);
    }
    this.zone = zone;
    this.free = true;
    this.to(v);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        this.free = false;
        this.raw = this.y;
      })
    );
  }

  destroy() {
    clearInterval(this.queue);
    this.ac.abort();
  }
}
