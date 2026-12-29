// ركوة الشوكولا: ثمانية إطارات مصيّرة بميل حقيقي، فيبقى سطح الشوكولا مستوياً.
const FRAMES = 8;
const COLS = 4;

export const POT = { w: 320, h: 256, frames: FRAMES, step: Math.PI / 30 };

// موضعا اليد والفوهة في كل إطار
export const POT_HAND = [
  [64, 120],
  [70, 108],
  [77, 96],
  [86, 85],
  [96, 75],
  [107, 66],
  [119, 58],
  [131, 52],
];
export const POT_LIP = [
  [264, 117],
  [269, 124],
  [274, 131],
  [278, 139],
  [280, 147],
  [282, 156],
  [283, 164],
  [283, 173],
];

export function drawPot(rig, frame, m, alpha) {
  const u = (frame % COLS) / COLS;
  const v = frame >= COLS ? 0.5 : 0;
  rig.sprite('pot', { w: POT.w, h: POT.h, m, alpha, uv: [u, v, u + 0.25, v + 0.5], grid: [1, 1] });
}
