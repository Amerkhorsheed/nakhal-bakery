import { clamp } from '../lib/math.js';

// موضع المفتاح مأخوذ من إحداثيات العجّانة نفسها ليظل الخطّاف مكشوفاً عند تغيير المقاس.
export function kneadControl({ button, hero, still, on }) {
  let time = 0;
  let hold = false;
  function reset() {
    hold = false;
    time = 0;
    hero.kneadPulse = 0;
    button.classList.remove('mixing');
  }
  function press() {
    if (button.hidden) return;
    time = 1.36;
    button.classList.add('mixing');
  }
  on(button, 'pointerdown', (event) => {
    if (!event.isPrimary || event.button) return;
    button.setPointerCapture(event.pointerId);
    hold = true;
    press();
  });
  on(button, 'lostpointercapture', () => (hold = false));
  on(button, 'click', (event) => {
    if (!event.detail) press();
  });
  on(window, 'blur', () => (hold = false));
  return {
    layout(cam, width) {
      const at = (x) => clamp(cam.ox + x * cam.k, 32, width - 32);
      // عندما يقترب العنوان من الوعاء نأخذ الحافة المقابلة.
      const flip = !cam.portrait && at(555) + 35 > width * 0.47;
      const left = at(flip ? 278 : 555);
      button.classList.toggle('on-left', flip);
      button.style.left = left + 'px';
      const clearance = cam.portrait ? 96 : width < 670 ? 74 : 85;
      button.style.top = Math.max(cam.oy + 175 * cam.k, clearance) + 'px';
      button.style.setProperty('--reach', Math.abs(left - at(flip ? 520 : 320)) + 'px');
    },
    update(dt, progress) {
      const ready = progress < 0.08 && still.classList.contains('gone');
      if (ready === button.hidden) button.hidden = !ready;
      if (!ready && time) reset();
      if (!time) return;
      if (!hold) time = Math.max(time - dt, 0);
      hero.kneadPulse = Math.min(1, time * 1.7);
      if (!time) reset();
    },
  };
}
