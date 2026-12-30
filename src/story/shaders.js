import { doughGLSL } from './dough.js';
// برامج الرسم على بطاقة الشاشة، ويستعملها rig.js وحده.

export const MAX_BONES = 14;

// تحويل بكسل الشاشة إلى إحداثيات WebGL
const CLIP = (p) => `vec4(${p}.x / uRes.x * 2. - 1., 1. - ${p}.y / uRes.y * 2., 0., 1.)`;

// ---------- صورة مشدودة على شبكة نقاط تحركها العظام
export const MESH = {
  vertex: `
attribute vec2 a;
uniform vec2 uRes, uSize;
uniform mat3 uM;
uniform vec4 uSeg[${MAX_BONES}];
uniform vec4 uRP[${MAX_BONES}];
uniform vec4 uX[${MAX_BONES}];
uniform vec2 uS[${MAX_BONES}];
uniform int uN;
uniform vec2 uLimb;
uniform vec4 uUV;
varying vec2 vUV;
varying vec2 vP;

float segmentDistance(vec2 p, vec4 s) {
  vec2 d = s.zw - s.xy;
  float t = clamp(dot(p - s.xy, d) / max(dot(d, d), 1e-4), 0., 1.);
  return length(p - s.xy - d * t);
}

void main() {
  vec2 p = a * uSize, o = vec2(0.);
  for (int i = 0; i < ${MAX_BONES}; i++) {
    if (i >= uN) break;
    float w;
    if (uX[i].w > .5) w = smoothstep(uSeg[i].z, uSeg[i].w, dot(p, uSeg[i].xy));
    else w = 1. - smoothstep(uRP[i].x, uRP[i].y, segmentDistance(p, uSeg[i]));
    if (w <= 0.) continue;
    vec2 q = p - uRP[i].zw;
    float c = cos(uX[i].x), s = sin(uX[i].x);
    vec2 k = q * uS[i];
    o += w * (vec2(c * k.x - s * k.y, s * k.x + c * k.y) + vec2(uX[i].y, uX[i].z) - q);
  }
  // لا تتحرك اللحية مع الكف. يُرسم الساعد في طبقة مستقلة تدور حول الرسغ.
  if(uLimb.x == 1.){
    float angle=uLimb.y*(1.-smoothstep(207.,244.,p.y));
    vec2 d=p-vec2(356.,241.);
    o+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d-d;
  }
  if(uLimb.x == 2.){
    float weight=smoothstep(316.,358.,p.x)*(1.-smoothstep(305.,339.,p.y));
    vec2 d=p-vec2(325.,295.);
    float angle=uLimb.y*weight;
    o+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d-d;
  }
  vP = p;
  vUV = mix(uUV.xy, uUV.zw, a);
  vec2 v = (uM * vec3(p + o, 1.)).xy;
  gl_Position = vec4(v / uRes * 2. - 1., 0., 1.);
  gl_Position.y *= -1.;
}`,
  fragment: `
precision highp float;
uniform sampler2D uT;
uniform float uA, uMix;
uniform vec2 uLimb;
uniform vec4 uUV, uUV2, uStir, uGlow;
${doughGLSL}
varying vec2 vUV;
varying vec2 vP;

void main() {
  if(abs(uLimb.x)==1.){
    bool hand=vP.x>333.-max(0.,vP.y-215.)*.58 && vP.y<253.;
    if(hand!=(uLimb.x>0.)) discard;
  }
  vec4 c=texture2D(uT,vUV);
  if (dot(uStir.xy,uStir.xy) > .5 && vP.x>276. && vP.x<585. && vP.y>200. && vP.y<274.) {
    // نعزل الطيّة القديمة والجديدة عن انعكاس الوعاء وحافته المعدنية الثابتة.
    vec2 sampleAt=doughUV(vP,uStir);
    float surface=sampleAt.y-doughTop(sampleAt.x);
    float inside=smoothstep(-11.,-3.,max(surface,vP.y-doughTop(vP.x)))
                *smoothstep(.2,3.8,bowlRim(vP.x)-vP.y);
    vec4 dough=texture2D(uT,vUV+(sampleAt-vP)/vec2(1350.,760.));
    float radius=reach(vP.y,uStir);
    float dx=vP.x-421.-radius*uStir.x;
    float z=radius*uStir.y+sqrt(max(0.,196.-dx*dx));
    float depth=clearance(vP,sampleAt,dx,z);
    float press=bell(dx,18.);
    float contact=press*bell(depth+1.,3.7);
    float shade=bell(dx-9.,24.)*bell(depth-3.,16.);
    float lip=press*bell(depth+5.,2.8);
    float skin=smoothstep(-3.,8.,surface);
    dough.rgb*=1.+skin*(.009*(sampleAt.y-vP.y)-.31*contact-.16*shade+.06*lip);
    c=mix(c,dough,inside);
  } else if (uMix>0.) {
    c=mix(c,texture2D(uT,vUV-uUV.xy+uUV2.xy),uMix);
  }
  if (uGlow.w > 0.) {
    vec2 g = (vP - uGlow.xy) / uGlow.z;
    c.rgb *= 1. + uGlow.w * exp(-dot(g, g));
  }
  gl_FragColor = c * uA;
}`,
};

// ---------- طحين وبخار: نقاط ناعمة، والكبيرة منها سحابة غير منتظمة
export const DUST = {
  vertex: `
attribute vec4 a;
uniform vec2 uRes;
varying float v;
varying float s;
varying float z;

void main() {
  s = floor(a.w * .5);
  v = a.w - 2. * s;
  z = a.z;
  gl_Position = ${CLIP('a')};
  gl_PointSize = a.z;
}`,
  fragment: `
precision highp float;
uniform vec3 uC;
varying float v;
varying float s;
varying float z;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(hash(i), hash(i + vec2(1., 0.)), f.x),
    mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x),
    f.y
  );
}

void main() {
  vec2 q = gl_PointCoord - .5;
  float d = length(q) * 2.;
  float a = (1. - smoothstep(.0, 1., d)) * v;
  if (z > 24.) {
    vec2 p = q * 4. + s * 7.3;
    float f = noise(p) * .5 + noise(p * 2.3) * .28 + noise(p * 5.1) * .16 + noise(p * 11.) * .1;
    a = smoothstep(.12, .9, f * 1.5 - d * .72) * v * (1. - smoothstep(.75, 1., d)) * 1.25;
  }
  gl_FragColor = vec4(uC * a, a);
}`,
};

// ---------- ظل بيضوي ناعم تحت القدمين
export const SHADOW = {
  vertex: `
attribute vec2 a;
uniform vec2 uRes;
uniform vec4 uE;
varying vec2 v;

void main() {
  v = a * 2. - 1.;
  vec2 p = uE.xy + v * uE.zw;
  gl_Position = ${CLIP('p')};
}`,
  fragment: `
precision mediump float;
uniform vec4 uC;
varying vec2 v;

void main() {
  float d = length(v);
  float a = uC.a * pow(max(0., 1. - d), 1.6);
  gl_FragColor = vec4(uC.rgb * a, a);
}`,
};

// ---------- حبات السمسم والفستق: صورة من صفحة صغيرة لكل حبة، تدور وهي تسقط
export const GRAIN = {
  vertex: `
attribute vec4 a;
attribute vec3 b;
uniform vec2 uRes;
varying vec4 v;
varying float ch;

void main() {
  v = vec4(cos(a.w), sin(a.w), b.x, b.y);
  ch = b.z;
  gl_Position = ${CLIP('a')};
  gl_PointSize = a.z;
}`,
  fragment: `
precision mediump float;
uniform sampler2D uT;
varying vec4 v;
varying float ch;

void main() {
  vec2 q = (gl_PointCoord - .5) * 1.45;
  if (ch > .5) {
    // قطرة شوكولا
    float d = length(q * vec2(2.1, 1.7));
    float a = 1. - smoothstep(.62, .72, d);
    float shine = smoothstep(.3, .0, length(q - vec2(-.13, -.14)));
    gl_FragColor = vec4(mix(vec3(.17, .06, .025), vec3(.75, .5, .34), shine) * a, a);
    return;
  }
  vec2 p = vec2(v.x * q.x + v.y * q.y, -v.y * q.x + v.x * q.y);
  if (abs(p.x) > .49 || abs(p.y) > .49) discard;
  float c = mod(v.z, 4.), r = floor(v.z / 4.);
  gl_FragColor = texture2D(uT, vec2((c + .5 + p.x) / 4., (r + .5 + p.y) / 2.)) * v.w;
}`,
};

// ---------- خيط سائل لامع: شريط بمقطع أسطواني
export const RIBBON = {
  vertex: `
attribute vec4 a;
uniform vec2 uRes;
varying vec2 v;

void main() {
  v = a.zw;
  gl_Position = ${CLIP('a')};
}`,
  fragment: `
precision mediump float;
varying vec2 v;

void main() {
  float n = v.x, a = 1. - smoothstep(.8, 1., abs(n));
  float k = sqrt(max(0., 1. - n * n));
  vec3 c = mix(vec3(.10, .03, .012), vec3(.30, .12, .05), k * .8)
    + vec3(.85, .62, .45) * pow(max(0., 1. - abs(n + .38) * 2.6), 2.) * .65
    + vec3(.4, .2, .1) * pow(max(0., 1. - abs(n - .6) * 4.), 2.) * .4;
  gl_FragColor = vec4(c * a, a);
}`,
};
