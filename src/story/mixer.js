import { doughGLSL } from './dough.js';
// خطّاف من أنبوب منحني حول محور رأسي. الإحداثيات محلية بالنسبة إلى مركز الرأس،
// بوحدة البكسل في خلفية المطبخ. اتجاه +Z إلى الأمام و+Y إلى أسفل.
const TAU = Math.PI * 2;
const X = 421;
const Y = 120;

const shaders = {
  vertex: `
    attribute vec3 a,b;
    uniform vec2 uRes, uOrigin;
    uniform vec4 uTurn;
    uniform float uScale;
    varying vec3 normal, local;
    vec3 rotate(vec3 p){
      return vec3(p.x*uTurn.x - p.z*uTurn.y, p.y, p.x*uTurn.y + p.z*uTurn.x);
    }
    void main(){
      normal = rotate(b);
      local = rotate(a);
      vec2 xy = local.xy + vec2(0., .078*local.x + .124*local.z);
      vec2 screen = (uOrigin + uScale * xy) / uRes;
      gl_Position = vec4(2.*screen.x-1., 1.-2.*screen.y, -local.z/180., 1.);
    }`,
  fragment: `
    precision highp float;
    varying vec3 normal, local;
    uniform vec4 uTurn;
    ${doughGLSL}
    float grain(vec2 xy){
      // ضجيج محدود المجال حتى لا تفقد الشاشات الكبيرة دقّة الإحداثيات الوسيطة.
      vec3 v=fract(floor(xy.xyx)*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z)-.5;
    }
    void main(){
      vec3 p=local;
      float y=p.y+.078*p.x+.124*p.z;
      // الحافة السفلى للرأس، العجين من الأمام والخلف، ثم شفة الوعاء المعدنية.
      if(y < .078*p.x - .3)discard;
      vec2 uv=vec2(p.x+421.,y+120.);
      float depth=32.;
      if(uv.y>194.){
        float dx=p.x-reach(uv.y,uTurn)*uTurn.x;
        depth=clearance(uv,doughUV(uv,uTurn),dx,p.z);
        if(depth<0.)discard;
      }
      vec3 n=normalize(normal);
      vec3 view=normalize(vec3(.006,-.124,1.));
      vec3 r=reflect(-view,n);
      // انعكاسات نافذة المطبخ ودفء سطح العمل على فولاذ مصقول.
      float facing=clamp(dot(n,view),0.,1.);
      if(facing<=0.)discard;
      float side=dot(n,normalize(vec3(-.72,-.36,.5)));
      vec3 metal=vec3(.253,.225,.202)+vec3(.166,.14,.122)*side;
      metal+=vec3(.43,.412,.397)*bell(r.x-.34*r.y+.92,.32)*smoothstep(-.76,.13,r.z);
      metal+=vec3(.23,.202,.16)*bell(r.x+.08*r.y-.88,.18);
      metal+=vec3(.22,.193,.151)*bell(r.y+.16*r.x+.77,.25);
      metal+=vec3(.27,.204,.128)*smoothstep(.15,.87,r.y);
      metal+=vec3(.34,.30,.23)*pow(1.-facing,3.);
      metal+=vec3(.22,.211,.195)*bell(n.x-.26*n.y+.43,.063);
      // خطّ النافذة الرفيع وانعكاس حافة الوعاء على جانب الفولاذ.
      metal+=vec3(.115,.12,.128)*bell(r.x+.14*r.y+.67,.047)*smoothstep(-.4,.28,r.z);
      metal*=1.-.24*bell(r.y+.17+.11*r.x,.15);
      float radial=length(p.xz);
      metal*=.78+.22*smoothstep(18.,38.,p.y+.09*radial);
      metal*=.44+.56*smoothstep(-3.,39.,p.y);
      metal+=vec3(.107,.064,.03)*smoothstep(78.,128.,p.y);
      metal*=.38+.62*smoothstep(-2.,12.,depth);
      float edge=smoothstep(0.,1.4,depth)*smoothstep(.01,.34,facing);
      // تمشي خدوش التلميع مع دوران الأنبوب، لا مع إحداثيات الشاشة.
      float axial=dot(p.xz,uTurn.xy);
      float tangent=dot(p.xz,vec2(-uTurn.y,uTurn.x));
      float brush=grain(vec2(.14*(p.y+axial),tangent*1.65+.08*axial));
      gl_FragColor=vec4((metal+.025*grain(gl_FragCoord.xy)+.029*brush)*edge,edge);
    }`,
};

// حلقات متتالية على امتداد الخط المحوري للأنبوب.
function geometry() {
  const vertices = [],
    indices = [];
  const sides = 32;
  function ring(point, connect) {
    const base = vertices.length / 6;
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides;
      vertices.push(...point(Math.cos(a), Math.sin(a)));
      if (!connect) continue;
      const j = base + i,
        k = base + ((i + 1) % sides);
      indices.push(j - sides, k - sides, j, j, k - sides, k);
    }
  }
  // وصلة العمود تدخل في رأس العجانة مع حافة مشطوفة عند اتصالها بالذراع.
  const hub = [
    [26, -6],
    [26, 9],
    [25, 10.5],
    [23.5, 11],
    [23.5, 14],
    [24, 15],
    [24, 18],
    [22.5, 19.5],
    [19, 20],
    [0, 20],
  ];
  for (let i = 1; i < hub.length; i++) {
    const [r0, y0] = hub[i - 1],
      [r1, y1] = hub[i];
    const len = Math.hypot(y1 - y0, r1 - r0);
    for (const [r, y] of [hub[i - 1], hub[i]]) {
      ring(
        (c, s) => [r * c, y, r * s, (c * (y1 - y0)) / len, (r0 - r1) / len, (s * (y1 - y0)) / len],
        y === y1,
      );
    }
  }
  // نصف قطر المسار والارتفاع: ينحني من المركز وينزل إلى ما دون سطح العجينة.
  const curve = [
    [0, -8],
    [0, 2],
    [0, 11],
    [2, 19],
    [6, 26],
    [13, 30],
    [21, 32],
    [44, 34],
    [67, 39],
    [84, 47],
    [94, 59],
    [96, 74],
    [89, 97],
    [74, 127],
    [52, 154],
    [32, 170],
  ];
  const path = [];
  for (let i = 1; i < curve.length - 2; i++) {
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      path.push(
        [0, 1].map((axis) => {
          const [a, b, c, d] = curve.slice(i - 1, i + 3).map((p) => p[axis]);
          return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
        }),
      );
    }
  }
  path.forEach(([x, y], i) => {
    const [ax, ay] = path[Math.max(0, i - 1)],
      [bx, by] = path[Math.min(path.length - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay);
    const radius = 15.8 - Math.min(1, y / 120) * 2;
    ring((c, s) => {
      const nx = (c * (by - ay)) / len,
        ny = (c * (ax - bx)) / len;
      return [x + radius * nx, y + radius * ny, radius * s, nx, ny, s];
    }, i > 0);
  });
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

export class Mixer {
  constructor(rig) {
    this.rig = rig;
    this.program = rig.program(shaders);
    const { vertices, indices } = geometry();
    this.v = rig.buffer(vertices);
    this.i = rig.buffer(indices, rig.gl.ELEMENT_ARRAY_BUFFER);
    this.count = indices.length;
  }

  rotation(turn, drive = 0) {
    const a = turn * TAU;
    const lag = a - 0.62 - 0.21 * drive;
    const tension = 1 + 0.17 * drive;
    return [Math.cos(a), Math.sin(a), tension * Math.cos(lag), tension * Math.sin(lag)];
  }

  draw(turn, matrix) {
    const { gl, w, h } = this.rig;
    const { p, u } = this.program;

    const k = matrix[0];
    const x = matrix[6] + X * k,
      y = matrix[7] + Y * k;

    gl.useProgram(p);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform2f(u.uOrigin, x, y);
    gl.uniform1f(u.uScale, k);
    gl.uniform4fv(u.uTurn, turn);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.v);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.i);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(1);
    gl.disable(gl.DEPTH_TEST);
  }
}
