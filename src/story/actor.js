// الخباز المعتمد: خمس وضعيات من الرسومات الأصلية، لكل وضعية هيكل عظمي خاص بها.
// موضع الممثل (x,y) هو منتصف المريول في كل الوضعيات، لذلك لا يقفز مكانه عند تبديل الوضعية.
import { place, transform } from '../lib/matrix.js';

const UNIT = 490; // ارتفاع الشخصية واقفةً بوحدات الرسم الموحدة
export const FEET = 0.272; // بُعد القدمين عن المركز كنسبة من ارتفاع الشخصية

const POSES = {
  wave: {
    file: 'wave',
    w: 494,
    h: 600,
    c: [252, 430],
    u: 0.917,
    eyes: [
      [229, 171],
      [273, 160],
    ],
    er: 15,
  },
  point: {
    file: 'point',
    w: 494,
    h: 600,
    c: [262, 430],
    u: 0.932,
    eyes: [
      [227, 175],
      [270, 160],
    ],
    er: 15,
  },
  jump: {
    file: 'jump',
    w: 493,
    h: 540,
    c: [250, 360],
    u: 1,
    eyes: [
      [210, 161],
      [251, 148],
    ],
    er: 14,
  },
  balloon: {
    file: 'balloon',
    w: 494,
    h: 540,
    c: [290, 380],
    u: 1.41,
    eyes: [
      [266, 241],
      [296, 233],
    ],
    er: 10,
  },
  surf: {
    file: 'surf',
    w: 519,
    h: 550,
    c: [236, 356],
    u: 1,
    eyes: [
      [170, 143],
      [213, 151],
    ],
    er: 15,
  },
};

const S = Math.sin;
// رمشة قصيرة كل بضع ثوانٍ
const blink = (t) => {
  const k = (t + 0.9) % 3.7;
  return k < 0.16 ? S((k / 0.16) * Math.PI) : 0;
};

function rigFor(pose, t, a) {
  const P = POSES[pose];
  const b = [];
  const k = pose === 'wave' ? 0 : blink(t);
  const [gx, gy] = a.gaze ?? [0, 0];
  if (k > 0.01 || gx || gy)
    for (const [x, y] of P.eyes)
      b.push({
        seg: [x - 2, y, x + 2, y],
        r: [P.er * 0.57, P.er * 1.52],
        pivot: [x, y + 1],
        move: [gx * P.er * 0.14, gy * P.er * 0.1],
        scale: [1, 1 - 0.28 * k],
      });
  const br = S(t * 2.1);
  switch (pose) {
    case 'balloon': {
      // الرغيف ثابت نسبياً والجسم يتأرجح تحته كالبندول، والحبال تنحني بينهما
      const th = a.swing ?? 0;
      const v = a.swingV ?? 0;
      b.push({ half: [0, 1, 70, 250], pivot: [268, 85], rot: th });
      b.push({
        seg: [265, 200, 290, 255],
        r: [52, 78],
        pivot: [286, 300],
        rot: -th * 0.55 + 0.03 * S(t * 1.3),
      });
      b.push({
        seg: [236, 418, 248, 465],
        r: [30, 52],
        pivot: [246, 400],
        rot: -v * 0.5 + 0.13 * S(t * 2.3),
      });
      b.push({
        seg: [345, 395, 385, 425],
        r: [32, 54],
        pivot: [322, 385],
        rot: -v * 0.6 + 0.15 * S(t * 2.3 + 1.7),
      });
      break;
    }
    case 'jump': {
      const f = a.flail ?? 0.6;
      b.push({ seg: [235, 90, 245, 185], r: [92, 118], pivot: [240, 232], rot: 0.05 * S(t * 5) * f });
      b.push({ seg: [342, 172, 338, 225], r: [32, 46], pivot: [325, 250], rot: 0.34 * S(t * 11) * f });
      b.push({ seg: [92, 300, 125, 262], r: [36, 56], pivot: [175, 245], rot: 0.3 * S(t * 11 + 1.2) * f });
      b.push({ seg: [330, 372, 352, 410], r: [40, 66], pivot: [290, 345], rot: 0.22 * S(t * 9) * f });
      b.push({ seg: [118, 405, 165, 412], r: [42, 66], pivot: [205, 385], rot: 0.2 * S(t * 9 + 2.4) * f });
      break;
    }
    case 'surf': {
      const w = a.wobble ?? 1;
      b.push({ half: [0, -1, -455, -330], pivot: [220, 440], rot: 0.045 * S(t * 3.1) * w });
      b.push({ seg: [60, 290, 110, 275], r: [38, 58], pivot: [160, 268], rot: 0.26 * S(t * 4.2) * w });
      b.push({ seg: [390, 188, 330, 208], r: [34, 54], pivot: [292, 232], rot: 0.24 * S(t * 4.2 + 1.9) * w });
      b.push({ seg: [225, 70, 195, 185], r: [92, 118], pivot: [215, 240], rot: 0.045 * S(t * 3.1 + 1) * w });
      break;
    }
    case 'wave': {
      const on = a.wave ?? 1;
      b.push({
        half: [0, -1, -480, -330],
        pivot: [252, 470],
        rot: 0.018 * S(t * 1.6),
        scale: [1, 1 + 0.006 * br],
      });
      b.push({
        seg: [225, 90, 245, 200],
        r: [98, 118],
        pivot: [245, 262],
        rot: 0.024 * S(t * 1.6 + 0.6) * (0.4 + on),
      });
      break;
    }
    default: {
      b.push({
        half: [0, -1, -480, -330],
        pivot: [255, 470],
        rot: 0.016 * S(t * 1.5),
        scale: [1, 1 + 0.007 * br],
      });
      b.push({
        seg: [262, 328, 300, 345],
        r: [28, 52],
        pivot: [205, 330],
        rot: 0.05 * S(t * 2.4 + 0.8) * (a.gesture ?? 1),
      });
      b.push({
        seg: [225, 90, 245, 205],
        r: [98, 120],
        pivot: [245, 262],
        rot: 0.036 * S(t * 1.5 + 0.8) + (a.gaze?.[1] ?? 0) * 0.06,
      });
    }
  }
  return b;
}

// موضع قبضة اليد في الصورة بعد دوران الذراع حول مفصلها
const HAND = {
  wave: { joint: [356, 241], at: [380, 180] },
  point: { joint: [325, 295], at: [392, 244] },
};
export function handAt(pose, rot) {
  const { joint, at } = HAND[pose];
  return transform(place({ x: joint[0], y: joint[1], rot, ax: joint[0], ay: joint[1] }), at);
}

// يرسم وضعية واحدة. size: ارتفاع الشخصية واقفةً بالبكسل. squash: ‎+‎ انضغاط، ‎-‎ تمدّد.
export function drawPose(
  rig,
  pose,
  { x, y, size, rot = 0, flip = false, alpha = 1, squash = 0, t = 0, anim = {}, before },
) {
  const P = POSES[pose];
  const s = (size / UNIT) * P.u;
  // الانضغاط حول القدمين لا حول المركز
  const drop = squash * size * FEET;
  const m = place({
    x,
    y: y + drop,
    scale: s,
    sx: (flip ? -1 : 1) * (1 + squash * 0.7),
    sy: 1 - squash,
    rot,
    ax: P.c[0],
    ay: P.c[1],
  });
  before?.(m); // ما تمسكه اليد يُرسم خلف الأصابع
  const args = { w: P.w, h: P.h, alpha, m, bones: rigFor(pose, t, anim), grid: [80, 96] };
  if (pose === 'wave') {
    const c = t % 3.8;
    const wave = (anim.wave ?? 1) * Math.min(1, c * 4) * Math.max(0, Math.min(1, (2.55 - c) * 3));
    const angle = anim.toss ?? 0.07 + 0.235 * S(c * 7.7) * wave;
    rig.sprite(P.file, { ...args, limb: [-1, 0] });
    rig.sprite(P.file, { ...args, limb: [1, angle] });
  } else if (pose === 'point') {
    const arm = (anim.arm ?? 0) + 0.075 * S(t * 2.4) * (anim.gesture ?? 1);
    rig.sprite(P.file, { ...args, limb: [2, arm] });
  } else rig.sprite(P.file, args);
}

export function drawLoaf(rig, { x, y, size, rot = 0, alpha = 1 }) {
  const P = POSES.balloon;
  rig.sprite('loaf', {
    w: P.w,
    h: P.h,
    alpha,
    m: place({ x, y, scale: (size / UNIT) * P.u, rot, ax: P.c[0], ay: P.c[1] }),
    grid: [1, 1],
  });
}

export function drawPeel(rig, { x, y, size, rot = 0, alpha = 1 }) {
  const P = POSES.surf;
  rig.sprite('peel', {
    w: P.w,
    h: P.h,
    alpha,
    m: place({ x, y, scale: size / UNIT, rot, ax: P.c[0], ay: P.c[1] }),
    grid: [1, 1],
  });
}
