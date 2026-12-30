import { clamp } from '../lib/math.js';
import { listener } from '../lib/dom.js';

// يحرك التمرير الأصلي القصة كلها بلا أقفال. نقيس المشاهد بوحدات ارتفاع الشاشة.
const STEP = 0.46;
export class ScrollGate {
  constructor({ story, stage, before, after, count, start, onStep }) {
    Object.assign(this, { story, stage, before, after, count, onStep });
    this.cur = start;
    this.raw = null;
    this.zone = 'before';
    this.ac = new AbortController();
    const on = listener(this.ac.signal);
    this.measure();
    on(window, 'resize', () => this.measure());
    on(window, 'scroll', () => this.read(), { passive: true });
    on(window, 'keydown', (e) => {
      if (
        this.zone !== 'gallery' ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]')
      )
        return;
      const dir = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
      if (dir) {
        e.preventDefault();
        this.move(dir);
      }
    });
  }

  get gEnd() {
    return this.before + STEP * this.count;
  }
  get y() {
    return Math.max(0, scrollY / this.H);
  }
  center(i) {
    return this.before + STEP * (i + 0.5);
  }

  measure() {
    this.H = this.stage.clientHeight;
    this.story.style.height = `${(this.gEnd + this.after) * this.H + innerHeight}px`;
    if (this.raw != null && Math.abs(this.y - this.raw) > 0.01) this.to(this.raw);
  }

  to(v, smooth = false) {
    scrollTo({ top: v * this.H, behavior: smooth ? 'smooth' : 'instant' });
    if (!smooth) this.read();
  }

  get target() {
    return this.raw - clamp(this.raw - this.before, 0, STEP * this.count);
  }

  read() {
    const y = (this.raw = this.y);
    const zone = y < this.before ? 'before' : y >= this.gEnd ? 'exit' : 'gallery';
    const i = clamp(Math.floor((y - this.before) / STEP), 0, this.count - 1);
    const offset = i - this.cur;
    const dir =
      this.zone === 'gallery' && zone === 'gallery'
        ? Math.sign(offset - Math.round(offset / this.count) * this.count)
        : 0;
    this.zone = zone;
    if (i !== this.cur) {
      this.cur = i;
      this.onStep(i, dir);
    }
  }

  move(dir) {
    this.walk(this.cur + dir);
  }
  walk(i) {
    this.to(this.center((i + this.count) % this.count));
  }
  destroy() {
    this.ac.abort();
  }
}
