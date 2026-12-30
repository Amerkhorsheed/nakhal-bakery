import { gsap } from 'gsap';

export function createWord(box, calm) {
  const spans = () => [...box.querySelectorAll('span')];

  function fit(node) {
    node.style.fontSize = '100px';
    const byWidth = (100 * box.clientWidth) / Math.max(node.offsetWidth, 1);
    node.style.fontSize = `${Math.min(byWidth, box.clientHeight * 0.86)}px`;
  }

  function set(text, dir) {
    const old = spans();
    if (old.at(-1)?.textContent === text) return;
    const node = document.createElement('span');
    node.textContent = text;
    box.append(node);
    fit(node);
    gsap.killTweensOf(old);
    old.slice(0, -1).forEach((n) => n.remove());
    const previous = old.at(-1);
    if (calm || !previous) {
      previous?.remove();
      if (!calm) gsap.from(node, { scale: 0.89, opacity: 0, duration: 0.64, ease: 'power3.out' });
      return;
    }
    gsap.to(previous, {
      xPercent: 14 * dir,
      opacity: 0,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => previous.remove(),
    });
    gsap.from(node, { xPercent: -15 * dir, opacity: 0, duration: 0.63, delay: 0.12, ease: 'power3.out' });
  }

  return { set, fit: () => spans().forEach(fit) };
}

export function swapPieces(pieces, { from, to, dir, far, rolls }) {
  for (const piece of pieces) {
    gsap.killTweensOf(piece.querySelectorAll('.body,.ground'));
    piece.classList.toggle('leaving', piece === from);
  }
  gsap.to(from.querySelector('.body'), {
    x: far * dir,
    rotation: (rolls.from ? 40 : 6) * dir,
    scale: 0.82,
    duration: 0.38,
    ease: 'power2.in',
    onComplete: () => from.classList.remove('leaving'),
  });
  gsap.to(from.querySelector('.ground'), { opacity: 0, duration: 0.2 });
  gsap.fromTo(
    to.querySelector('.body'),
    { x: -far * dir, rotation: (rolls.to ? -48 : -6) * dir, scale: 0.82 },
    { x: 0, rotation: 0, scale: 1, duration: 0.66, delay: 0.12, ease: 'power3.out' },
  );
  gsap.fromTo(to.querySelector('.ground'), { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.3 });
}

export function placePiece(pieces, to) {
  for (const piece of pieces) {
    gsap.killTweensOf(piece.querySelectorAll('.body,.ground'));
    piece.classList.remove('leaving');
  }
  gsap.set(to.querySelectorAll('.body,.ground'), { clearProps: 'transform,opacity' });
}
