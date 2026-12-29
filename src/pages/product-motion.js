// حركة تبديل المنتج: الكلمة الكبيرة خلفه، ودخول القطعة وخروجها. dir: ‎1 التالي (من اليسار)، ‎-1 السابق.
import { gsap } from 'gsap';

export function createWord(box, scene, calm) {
  const spans = () => [...box.querySelectorAll('span')];

  // أكبر مقاس يسع الشاشة
  function fit(node) {
    const W = scene.clientWidth;
    const H = scene.clientHeight;
    const tall = W < 1101 && H > W;
    node.style.fontSize = '100px';
    const byWidth = (100 * W * (tall ? 0.9 : 0.66)) / node.offsetWidth;
    node.style.fontSize = `${Math.min(byWidth, H * (tall ? 0.27 : 0.5))}px`;
  }

  function set(text, dir) {
    const old = spans();
    const node = document.createElement('span');
    node.textContent = text;
    box.append(node);
    fit(node);
    if (calm || !dir) {
      old.at(-1)?.remove();
      if (!calm) gsap.from(node, { scale: 0.7, opacity: 0, duration: 0.9, ease: 'power3.out' });
      return;
    }
    for (const x of old) {
      gsap.to(x, {
        xPercent: 26 * dir,
        opacity: 0,
        duration: 0.45,
        ease: 'power2.in',
        overwrite: true,
        onComplete: () => x.remove(),
      });
    }
    gsap.from(node, { xPercent: -34 * dir, opacity: 0, duration: 0.95, delay: 0.18, ease: 'power3.out' });
  }

  return { set, fit: () => spans().forEach(fit) };
}

const parts = (piece) => ({ body: piece.querySelector('.body'), ground: piece.querySelector('.ground') });

// الخبز يتدحرج إلى مكانه، والكاتو والأطباق تنزلق وتستقر
export function swapPieces(pieces, { from, to, dir, far, rolls }) {
  for (const piece of pieces) {
    if (piece === from || piece === to) continue;
    gsap.killTweensOf(piece.querySelectorAll('.body, .ground'));
    piece.classList.remove('leaving');
  }
  if (from !== to) {
    const out = parts(from);
    from.classList.add('leaving');
    gsap.to(out.body, {
      x: far * dir,
      rotation: (rolls.from ? 170 : 7) * dir,
      scale: 0.7,
      duration: 0.55,
      ease: 'power2.in',
      overwrite: true,
      onComplete: () => from.classList.remove('leaving'),
    });
    gsap.to(out.ground, { opacity: 0, duration: 0.2, overwrite: true });
  }
  const enter = parts(to);
  to.classList.remove('leaving');
  gsap.fromTo(
    enter.body,
    { x: -far * dir, rotation: (rolls.to ? -200 : -8) * dir, scale: 0.8 },
    {
      x: 0,
      rotation: 0,
      scale: 1,
      duration: rolls.to ? 1.05 : 0.9,
      delay: 0.14,
      ease: rolls.to ? 'power3.out' : 'back.out(1.15)',
      overwrite: true,
    }
  );
  gsap.fromTo(enter.ground, { opacity: 0 }, { opacity: 1, duration: 0.5, delay: 0.6, overwrite: true });
}

// القطعة في مكانها فوراً
export function placePiece(pieces, to) {
  for (const piece of pieces) {
    gsap.killTweensOf(piece.querySelectorAll('.body, .ground'));
    piece.classList.remove('leaving');
  }
  gsap.set(to.querySelectorAll('.body, .ground'), { clearProps: 'transform,opacity' });
}
