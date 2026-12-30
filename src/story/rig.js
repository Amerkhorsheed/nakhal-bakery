// محرك التحريك: يشدّ شبكة نقاط فوق صورة الشخصية بواسطة "عظام"، فتتحرك الأطراف والرأس فعلياً
// بدل تكبير الصورة أو تحريكها ككتلة واحدة. WebGL فقط، بلا مكتبات.
//
// العظمة: { seg:[ax,ay,bx,by], r:[r0,r1], pivot:[x,y], rot, move:[x,y], scale:[sx,sy] }
//   كل النقاط الواقعة ضمن r0 من القطعة تتبع العظمة كلياً، ويتلاشى التأثير حتى r1.
// عظمة "نصفية": { half:[nx,ny,c0,c1], ... } تؤثر على كل ما بعد الخط (للأرجحة والانحناء).
// الإحداثيات كلها ببكسل الصورة المرجعية (width × height الممررين إلى sprite).

import { DUST, GRAIN, MAX_BONES, MESH, RIBBON, SHADOW } from './shaders.js';

function program(gl, { vertex, fragment }) {
  const p = gl.createProgram();
  for (const [t, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'a');
  gl.bindAttribLocation(p, 1, 'b');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const n = gl.getActiveUniform(p, i).name.replace('[0]', '');
    u[n] = gl.getUniformLocation(p, n);
  }
  return { p, u };
}

export class Rig {
  // حواف الصور مُنعّمة بالشفافية، وحافة الخطّاف تُحسب في المظلّل لتبقى الطبقات متزامنة.
  constructor(canvas, { dprMax = 2 } = {}) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error('webgl unavailable');
    this.gl = gl;
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.canvas = canvas;
    this.dprMax = dprMax;
    this.tex = new Map();
    this.grids = new Map();
    this.meshProgram = program(gl, MESH);
    this.dustProgram = program(gl, DUST);
    this.shadowProgram = program(gl, SHADOW);
    this.quad = this.buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    this.stream = gl.createBuffer();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enableVertexAttribArray(0);
    this.bones = {
      seg: new Float32Array(MAX_BONES * 4),
      rp: new Float32Array(MAX_BONES * 4),
      x: new Float32Array(MAX_BONES * 4),
      s: new Float32Array(MAX_BONES * 2),
    };
  }

  program(shaders) {
    return program(this.gl, shaders);
  }

  buffer(data, type = this.gl.ARRAY_BUFFER) {
    const b = this.gl.createBuffer();
    this.gl.bindBuffer(type, b);
    this.gl.bufferData(type, data, this.gl.STATIC_DRAW);
    return b;
  }

  grid(n, m) {
    const key = `${n}x${m}`;
    if (!this.grids.has(key)) {
      const v = [];
      const idx = [];
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) v.push(i / n, j / m);
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const a = j * (n + 1) + i;
          const b = a + n + 1;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      this.grids.set(key, {
        v: this.buffer(new Float32Array(v)),
        i: this.buffer(new Uint16Array(idx), this.gl.ELEMENT_ARRAY_BUFFER),
        n: idx.length,
      });
    }
    return this.grids.get(key);
  }

  async load(name, url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (this.dead) return;
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    // بعض الهواتف لا تقبل أطلس الطاحونة بمقاسه الأصلي. نحافظ على نسبة الإطارات.
    let source = img;
    const edge = Math.max(img.naturalWidth, img.naturalHeight);
    if (edge > this.maxTextureSize) {
      const divisor = Math.ceil(edge / this.maxTextureSize);
      source = document.createElement('canvas');
      source.width = Math.round(img.naturalWidth / divisor);
      source.height = Math.round(img.naturalHeight / divisor);
      source.getContext('2d').drawImage(img, 0, 0, source.width, source.height);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.tex.set(name, t);
  }

  has(...names) {
    return names.every((n) => this.tex.has(n));
  }

  resize() {
    const c = this.canvas;
    const d = Math.min(window.devicePixelRatio || 1, this.dprMax);
    this.w = c.clientWidth;
    this.h = c.clientHeight;
    this.dpr = d;
    const W = Math.round(this.w * d);
    const H = Math.round(this.h * d);
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
  }

  begin() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  sprite(
    name,
    { w, h, m, bones = [], alpha = 1, uv = [0, 0, 1, 1], uv2, mix = 0, grid = [36, 40], stir, glow, limb },
  ) {
    const texture = this.tex.get(name);
    if (!texture || alpha <= 0) return;
    const gl = this.gl;
    const { p, u } = this.meshProgram;
    const g = this.grid(...grid);
    const z = this.bones;
    gl.useProgram(p);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.uniform2f(u.uSize, w, h);
    gl.uniformMatrix3fv(u.uM, false, m);
    const n = Math.min(MAX_BONES, bones.length);
    for (let i = 0; i < n; i++) {
      const b = bones[i];
      const pv = b.pivot || [b.seg[0], b.seg[1]];
      const mv = b.move || [0, 0];
      const s = b.scale || [1, 1];
      z.seg.set(b.half || b.seg, i * 4);
      z.rp.set([b.r ? b.r[0] : 0, b.r ? b.r[1] : 1, pv[0], pv[1]], i * 4);
      z.x.set([b.rot || 0, mv[0], mv[1], b.half ? 1 : 0], i * 4);
      z.s.set(s, i * 2);
    }
    gl.uniform2f(u.uLimb, limb?.[0] ?? 0, limb?.[1] ?? 0);
    gl.uniform1i(u.uN, n);
    gl.uniform4fv(u.uSeg, z.seg);
    gl.uniform4fv(u.uRP, z.rp);
    gl.uniform4fv(u.uX, z.x);
    gl.uniform2fv(u.uS, z.s);
    gl.uniform4fv(u.uUV, uv);
    gl.uniform4fv(u.uUV2, uv2 || uv);
    gl.uniform1f(u.uMix, uv2 ? mix : 0);
    gl.uniform1f(u.uA, alpha);
    gl.uniform4fv(u.uStir, stir || [0, 0, 0, 0]);
    gl.uniform4fv(u.uGlow, glow || [0, 0, 1, 0]);
    gl.bindBuffer(gl.ARRAY_BUFFER, g.v);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i);
    gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
  }

  // إطار من صفحة إطارات (للطاحونة) مع مزج ناعم بين الإطارين المتجاورين
  frames(name, turn, { cols, rows, count, ...o }) {
    const f = (((turn % 1) + 1) % 1) * count;
    const a = Math.floor(f) % count;
    const b = (a + 1) % count;
    const r = (i) => {
      const c = i % cols;
      const k = Math.floor(i / cols);
      return [c / cols, k / rows, (c + 1) / cols, (k + 1) / rows];
    };
    this.sprite(name, { ...o, uv: r(a), uv2: r(b), mix: f - Math.floor(f), grid: [1, 1] });
  }

  shadow(x, y, rx, ry, alpha, color = [0.2, 0.11, 0.05]) {
    if (alpha <= 0) return;
    const gl = this.gl;
    const { p, u } = this.shadowProgram;
    gl.useProgram(p);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.uniform4f(u.uE, x, y, rx, ry);
    gl.uniform4f(u.uC, ...color, alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  points(data, count, color) {
    if (!count) return;
    const gl = this.gl;
    const { p, u } = this.dustProgram;
    gl.useProgram(p);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.uniform3fv(u.uC, color);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.stream);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * 4), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  // برنامجا الحبات والشوكولا يُجهّزان عند الحاجة، أو مسبقاً بـ warm حتى لا تتلبك أول رشّة
  get grainProgram() {
    return (this._grain ??= program(this.gl, GRAIN));
  }
  get ribbonProgram() {
    return (this._ribbon ??= program(this.gl, RIBBON));
  }
  warm() {
    return [this.grainProgram, this.ribbonProgram];
  }

  // data: x, y, size, rot, cell, alpha, drop لكل حبة
  grains(name, data, count) {
    const texture = this.tex.get(name);
    const gl = this.gl;
    if (!count || !texture) return;
    const { p, u } = this.grainProgram;
    gl.useProgram(p);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.stream);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * 7), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disableVertexAttribArray(1);
  }

  // pts: [x, y, نصف العرض]
  ribbon(pts) {
    const gl = this.gl;
    const { p, u } = this.ribbonProgram;
    const d = new Float32Array(pts.length * 8);
    pts.forEach(([x, y, w], i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / L;
      const ny = -(b[0] - a[0]) / L;
      d.set([x - nx * w, y - ny * w, -1, 0, x + nx * w, y + ny * w, 1, 0], i * 8);
    });
    gl.useProgram(p);
    gl.uniform2f(u.uRes, this.w, this.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.stream);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, pts.length * 2);
  }

  destroy() {
    this.dead = true;
    if (!this.gl.isContextLost()) this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
