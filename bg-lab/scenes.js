Stdout: /* ==========================================================================
 * Bg-Lab · WebGL 动态背景图鉴 —— 23 套着色器场景
 *
 * 每个场景：{ id, name, en, desc, tags, colors, palettes, fragment, particles?, step?(env) }
 *   - colors：着色器中与配色对应的 vec4 uniform 名（顺序与 palettes[].colors 对齐）
 *   - palettes：手工配色表 [{ name, accent?, light?, colors: [hex...] }]
 *       accent：该配色对应的界面强调色（随配色切换平滑过渡）
 *       light：标记浅色画面，切换时四周遮罩与文字阴影随之调整；缺省沿用场景的 light
 *       colors：与 colors 字段一一对应的主色（首项通常为底色）
 *   - step(env)：逐帧设置场景专属 uniform；env.set(name, value) 即可
 *   - particles：'ripple' | 'moon' —— 使用水滴 / 叶片粒子系统
 *   - sim / simFragment：'ink' 场景走独立密度反馈模拟
 *   - textureUniform / textureSrc：可选，真实影像贴图（如月相使用 NASA LRO 月面反照率图）
 *
 * GLSL 均为 WebGL1 / GLSL ES 1.00，无扩展依赖。
 * ========================================================================== */

(function () {
  'use strict';

  /* ---------- 公共片段 ---------- */

  const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uForce;
`;

  const NOISE = `
float hash11(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453123); }
float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
vec2 hash22(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += amp * noise(p);
    p = m * p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return v;
}
float fbm3(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return v;
}
vec3 screenBlend(vec3 c, vec3 light) { return 1.0 - (1.0 - c) * (1.0 - min(light, vec3(1.0))); }
vec3 grain(vec2 pos) { return vec3((hash21(pos * 1.31 + vec2(0.7, 3.3)) - 0.5) * 0.014); }
`;

  /* ---------- 星野（黑洞 / 巨行星 / 月相共用） ---------- */

  const STARFIELD = `
vec3 starField(vec3 d, float t, float density) {
  vec3 col = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float sc = 30.0 + 34.0 * fk;
    vec3 a = abs(d);
    vec2 uv;
    float face;
    if (a.x > a.y && a.x > a.z) { uv = d.yz / a.x; face = sign(d.x) * 1.0; }
    else if (a.y > a.z) { uv = d.xz / a.y; face = sign(d.y) * 2.0; }
    else { uv = d.xy / a.z; face = sign(d.z) * 3.0; }
    vec2 g = uv * sc + face * 7.31 + fk * 19.7;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float h = hash21(id + face * 11.7 + fk * 41.3);
    vec2 off = (hash22(id + 3.1 + fk * 5.3) - 0.5) * 0.55;
    float star = 1.0 - smoothstep(0.0, 0.085, length(f - off));
    float on = step(1.0 - density, h);
    float tw = 0.72 + 0.28 * sin(t * (0.7 + h * 2.2) + h * 39.0);
    vec3 tint = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.9, 0.78), hash21(id + 8.3 + fk));
    col += star * on * tw * (0.45 + 0.55 * hash21(id + 5.9)) * tint * (1.0 - 0.42 * fk);
  }
  return col;
}
`;

  /* ======================================================================
   * 01 · 极光 AURORA（移植自 webgl-bg.js，幕布 + 湖面倒影 + 星空）
   * ==================================================================== */

  const AURORA_FRAG = HEAD + `
uniform float uBass;
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
const float horizon = 0.8;

vec3 curtain(float x, float y, float t, float n) {
  float xs = x * (1.0 + 0.6 * n) + n * 3.7;
  float w1 = xs * 1.7 + t * 0.15 + n * 2.1;
  float w2 = xs * 3.9 - t * 0.23 + n * 4.7;
  float u = xs + 0.2 * sin(w1) + 0.08 * sin(w2);
  float press = 1.0 / (0.35 + abs(1.0 + 0.34 * cos(w1) + 0.312 * cos(w2)));
  float hem = 0.52 - 0.25 * n + 0.085 * sin(xs * 0.8 + t * 0.1 + n) + 0.05 * sin(u * 2.3 - t * 0.18);
  float d = hem - y;
  if (d < -0.08) return vec3(0.0);
  float fine = 0.6 * noise(vec2(u * 13.0, t * 0.3 + n * 7.0)) + 0.4 * noise(vec2(u * 31.0 + 4.0, t * 0.45));
  float broad = noise(vec2(u * 4.0 + n * 11.0, t * 0.16));
  float surge = smoothstep(0.3, 0.8, noise(vec2(u * 0.8 - t * 0.3, t * 0.06 + n * 3.0)));
  float beat = smoothstep(0.35, 0.75, noise(vec2(u * 1.6 - t * 1.1, n * 5.0)));
  float life = 0.3 + 0.7 * smoothstep(0.28, 0.62, noise(vec2(xs * 0.45 + 3.0 + n * 9.0, t * 0.045)));
  float power = life * (0.72 + 0.72 * surge + 0.7 * uBass * beat);
  float reach = (0.3 + 1.3 * broad * broad) * (0.7 + 0.5 * surge + 0.4 * uBass);
  float up = max(d, 0.0);
  float body = exp(-up * (2.7 + 2.6 * n) / reach);
  float hot = exp(-up * 30.0);
  float ray = 0.3 + 0.7 * smoothstep(0.25, 0.75, 0.5 * broad + 0.5 * fine);
  float v = smoothstep(-0.08, 0.012, d) * (body * ray + 0.3 * hot * (0.55 + 0.45 * fine)) * press * power * (0.66 - 0.28 * n);
  vec3 col = mix(uA.rgb, uB.rgb, smoothstep(0.02 * reach, 0.5 * reach, up));
  col = mix(col, uC.rgb, 0.35 * hot);
  return col * v * 1.4;
}

float hill(float x) {
  return horizon - 0.003 - 0.02 * noise(vec2(x * 1.4 + 3.0, 1.0)) - 0.007 * noise(vec2(x * 5.0, 7.0));
}

vec3 sky(float x, float y, float t) {
  vec3 c = uDeep.rgb * (0.85 + 0.9 * y * y);
  c += uB.rgb * 0.03 * smoothstep(0.1, 0.85, y);
  c += uA.rgb * 0.09 * smoothstep(0.36, horizon, y) * (0.7 + 0.6 * uBass);
  c = screenBlend(c, curtain(x, y, t, 1.0));
  c = screenBlend(c, curtain(x, y, t, 0.0));
  return mix(c, uDeep.rgb * 0.4, smoothstep(0.0, 0.005, y - hill(x)));
}

vec3 starColor(float warm) {
  return mix(vec3(0.76, 0.85, 1.0), vec3(1.0, 0.9, 0.76), smoothstep(0.35, 0.95, warm));
}
vec2 starLayer(vec2 pos, float cell, float seed, float dense, float rad) {
  vec2 sp = pos / cell;
  vec2 id = floor(sp) + vec2(seed, seed * 1.7);
  float h = hash21(id);
  if (h > dense) return vec2(0.0);
  vec2 at = vec2(hash21(id + vec2(1.3, 2.9)), hash21(id + vec2(8.1, 4.3))) * 0.7 + 0.15;
  float bright = hash21(id + vec2(5.7, 0.9));
  float d = length((fract(sp) - at) * cell) / (rad * (0.75 + 0.5 * bright));
  float glint = 0.72 + 0.28 * sin(uTime * (0.5 + 1.6 * bright) + h * 90.0);
  return vec2(exp(-d * d * 1.4) * (0.25 + 0.75 * bright * bright) * glint, hash21(id + vec2(2.2, 6.1)));
}
vec2 starFlare(vec2 pos, float cell, float seed, float dense) {
  vec2 sp = pos / cell;
  vec2 id = floor(sp) + vec2(seed, seed * 1.7);
  float h = hash21(id);
  if (h > dense) return vec2(0.0);
  vec2 at = vec2(hash21(id + vec2(1.3, 2.9)), hash21(id + vec2(8.1, 4.3))) * 0.6 + 0.2;
  float bright = hash21(id + vec2(5.7, 0.9));
  vec2 rel = (fract(sp) - at) * cell;
  float d = length(rel);
  float glint = 0.8 + 0.2 * sin(uTime * (0.4 + 1.1 * bright) + h * 90.0);
  float v = exp(-d * d * 0.55) + (0.1 + 0.08 * uBass) * exp(-d * 0.22);
  float spike = exp(-abs(rel.x) * 0.16) * exp(-rel.y * rel.y * 1.1) + exp(-abs(rel.y) * 0.16) * exp(-rel.x * rel.x * 1.1);
  v += 0.28 * spike * smoothstep(0.45, 0.9, bright) * glint;
  return vec2(v * (0.6 + 0.4 * bright) * glint, hash21(id + vec2(2.2, 6.1)));
}

void main() {
  vec2 size = uRes;
  vec2 pos = vec2(vUv.x, 1.0 - vUv.y) * size;
  vec2 uv = pos / size;
  float x = uv.x * size.x / size.y;
  float t = uTime;
  vec3 c = vec3(0.0);
  if (uv.y < horizon) {
    c = sky(x, uv.y, t);
  } else {
    float depth = (uv.y - horizon) / (1.0 - horizon);
    float wob = noise(vec2(x * 16.0, uv.y * 90.0 - t * 0.5)) - 0.5;
    c = sky(x + 0.01 * wob * depth, horizon - (uv.y - horizon) * 2.3 - 0.035 * wob * (0.3 + depth), t);
    c = c * (0.85 - 0.35 * depth) + uDeep.rgb * 0.06;
    c += uA.rgb * 0.05 * smoothstep(0.7, 0.9, noise(vec2(x * 9.0, uv.y * 160.0 + t * 0.4))) * (1.0 - depth);
  }
  c += grain(pos);
  vec2 turn = vec2(t * 0.35, t * 0.09);
  vec2 sa = starLayer(pos + turn, 44.0, 1.0, 0.225, 0.8);
  vec2 sb = starLayer(pos + turn * 1.3, 96.0, 5.0, 0.225, 1.1);
  vec2 sf = starFlare(pos + turn * 1.6, 230.0, 9.0, 0.315);
  vec3 light = starColor(sa.y) * sa.x * 0.75 + starColor(sb.y) * sb.x + mix(starColor(sf.y), uC.rgb, 0.15) * sf.x;
  light *= (1.0 - smoothstep(horizon - 0.25, horizon - 0.02, uv.y)) * (1.0 - 0.3 * uv.y);
  c = screenBlend(c, min(light, vec3(1.0)) * 0.85);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 02 · 星云 NEBULA（域扭曲 fbm 云气 + 暗尘带 + 星点）
   * ==================================================================== */

  const NEBULA_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime * 0.045;
  vec2 q = p * 1.5 - m * 0.16;

  float w1 = fbm(q + vec2(0.0, t));
  float w2 = fbm(q + vec2(5.2, 1.3) - t);
  vec2 warp = vec2(w1, w2) - 0.5;

  float f1 = fbm(q + warp * 2.2 + vec2(t * 1.6, 0.0));
  float f2 = fbm(q * 1.7 - warp * 1.6 + vec2(-t * 1.1, t * 0.7));
  float cloud = smoothstep(0.3, 0.8, f1) * (0.58 + 0.85 * smoothstep(0.2, 0.76, f2));
  float lane = smoothstep(0.42, 0.72, fbm(q * 1.25 + warp * 1.4 + 7.3));

  vec3 col = uDeep.rgb * (0.75 + 0.5 * length(p));
  vec3 cloudCol = mix(uA.rgb, uB.rgb, smoothstep(0.34, 0.74, f2 + 0.2 * warp.x));
  col += cloudCol * cloud * (1.2 + 0.25 * uForce);
  col += uB.rgb * pow(cloud, 1.9) * smoothstep(0.32, 0.8, f2) * 1.0;
  col += uC.rgb * pow(smoothstep(0.44, 0.88, f1), 2.2) * smoothstep(0.36, 0.76, f2) * 1.35;
  col *= 0.66 + 0.52 * lane;

  // 星点：三层旋转错位的随机星野，叠加星云遮挡（被挡部分变暗）与成团分布
  vec2 suv = vUv * vec2(aspect, 1.0);
  float stars = 0.0;
  vec3 starCol = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float cell = 78.0 + fi * 74.0;
    float sd = 1.3 + fi * 3.7;
    vec2 sp = suv * cell;
    float ca = cos(sd * 2.3), sa = sin(sd * 2.3);
    sp = vec2(ca * sp.x - sa * sp.y, sa * sp.x + ca * sp.y);
    vec2 id = floor(sp) + vec2(sd * 13.7, sd * 5.3);
    vec2 fr = fract(sp) - 0.5;
    vec2 off = (vec2(hash21(id + 1.3), hash21(id + 7.7)) - 0.5) * 0.96;
    float h = hash21(id + 4.1);
    float h2 = hash21(id + 8.9);
    float d = length(fr - off);
    float rr = 0.02 + 0.06 * h2 * h2;
    float tw = 0.58 + 0.42 * sin(uTime * (0.5 + 1.7 * h) + h * 52.0);
    float cluster = 0.3 + 0.95 * smoothstep(0.26, 0.72, fbm(q * 1.8 + vec2(sd * 2.3, sd)));
    float val = smoothstep(rr, 0.0, d) * step(0.58 + fi * 0.04, h) * tw * (0.3 + 0.8 * h2) * cluster;
    stars += val;
    starCol += mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.88, 0.74), h2) * val;
  }
  float dust = smoothstep(0.4, 0.78, f2);
  float occl = clamp(cloud * 1.05 + 0.3 * dust + 0.12 * smoothstep(0.5, 0.8, lane), 0.0, 1.0);
  float starVis = 1.0 - 0.92 * smoothstep(0.1, 0.72, occl);
  col = mix(col, col * 0.92 + cloudCol * 0.05, 1.0 - starVis);
  col += mix(starCol, cloudCol * stars, 0.3 * (1.0 - starVis)) * 1.5 * starVis;

  col *= 1.0 - 0.34 * dot(p * 0.72, p * 0.72);
  col += grain(vUv * uRes);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 03 · 月夜 MOON（移植自 webgl-bg.js，月轮 + 远山 + 水面倒影 + 涟漪）
   * ==================================================================== */

  const MOON_FRAG = HEAD + `
uniform float uBass;
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform vec4 uDrops[8];
` + NOISE + `
const float horizon = 0.32;
const float life = 4.5;
const float moonAt = 0.6;
const float moonUp = 0.105;
const float moonR = 0.028;

vec2 plane(float x, float y) {
  float z = 1.0 / (y - horizon + 0.2);
  return vec2(x * z * 0.45, z);
}
float peak(float x) { return 1.0 - abs(sin(x)); }

vec3 sky(float x, float up, float mx, float t, float soft) {
  vec3 c = uDeep.rgb * (0.42 + 1.0 * exp(-max(up, 0.0) * 3.4));
  vec2 rel = vec2(x - mx, up - moonUp);
  float d = length(rel);
  float veil = smoothstep(0.4, 0.82, fbm(vec2(x * 1.9 + t * 0.012, up * 9.0) + vec2(3.1, 0.7)));
  float wide = 1.0 / (1.0 + d * d * 10.0);
  float near = exp(-d * 7.5);
  c += uA.rgb * wide * (0.24 + 0.1 * uBass);
  c += mix(uA.rgb, uB.rgb, 0.6) * near * (0.26 + 0.12 * uBass);
  c += mix(uB.rgb, uC.rgb, 0.5) * 0.2 * exp(-d * 24.0);
  c += mix(uA.rgb, uB.rgb, 0.5) * veil * (0.025 + 0.2 * near + 0.09 * wide);
  vec3 face = mix(uB.rgb, uC.rgb, 0.75);
  float disc = (1.0 - smoothstep(moonR - 0.008, moonR + 0.005, d)) * (1.0 - soft);
  if (disc > 0.0) {
    float seas = noise(rel * 42.0 + vec2(4.3, 1.9)) + 0.5 * noise(rel * 95.0 + vec2(1.1, 7.7)) - 0.75;
    c = mix(c, max(face * (0.93 - 0.16 * d * d / (moonR * moonR) + 0.13 * seas), c * (1.12 + 0.13 * seas)), disc * (0.97 - 0.3 * veil));
  }
  c += face * 0.8 * exp(-d * d * 330.0) * soft;
  float under = 1.0 / (1.0 + (x - mx) * (x - mx) * 5.0);
  float far = (0.02 + 0.1 * (0.5 * peak(x * 1.3 + 0.4) + 0.32 * peak(x * 2.9 + 2.0) + 0.18 * (0.5 + 0.5 * sin(x * 7.1 + 1.0)))) * (1.0 - 0.5 * exp(-(x - mx) * (x - mx) * 7.0));
  c = mix(c, uDeep.rgb * 0.52 + uA.rgb * (0.02 + 0.07 * under), 0.85 * smoothstep(0.0, 0.009, far - up));
  float nigh = 0.006 + 0.055 * (0.6 * peak(x * 2.3 + 5.0) + 0.4 * (0.5 + 0.5 * sin(x * 5.9 + 1.3))) * (0.3 + 0.7 * (0.5 + 0.5 * sin(x * 1.1 + 3.6)));
  c = mix(c, uDeep.rgb * 0.3 + uA.rgb * 0.02 * under, 0.94 * smoothstep(0.0, 0.007, nigh - up));
  float mist = exp(-abs(up) * 27.0) * (0.55 + 0.45 * noise(vec2(x * 2.2 + t * 0.02, 1.7)));
  c = mix(c, uDeep.rgb * 0.75 + uA.rgb * 0.05 + uB.rgb * (0.13 + 0.27 * under), 0.78 * mist);
  return c;
}

vec2 turnDir(vec2 p) {
  float a = hash21(p) * 6.2831853;
  return vec2(cos(a), sin(a));
}
float wave(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(turnDir(i), f);
  float b = dot(turnDir(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(turnDir(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(turnDir(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec2 swell(vec2 pl, float t, float px) {
  float z2 = pl.y * pl.y;
  float f1 = smoothstep(1.5, 4.5, 0.085 * px / z2);
  float f2 = smoothstep(1.5, 4.5, 0.039 * px / z2);
  float f3 = smoothstep(1.5, 4.5, 0.019 * px / z2);
  vec2 pa = vec2(0.906 * pl.x + 0.423 * pl.y, -0.423 * pl.x + 0.906 * pl.y);
  vec2 pb = vec2(0.94 * pl.x - 0.342 * pl.y, 0.342 * pl.x + 0.94 * pl.y);
  float away = 1.3 * f1 * (wave(pa * vec2(6.2, 20.0) + vec2(t * 0.1, t * 0.3)) + wave(pb * vec2(5.4, 23.0) + vec2(40.0 - t * 0.08, -t * 0.26)));
  away += 0.8 * f2 * (wave(pb * vec2(14.0, 44.0) + vec2(t * 0.16, t * 0.5)) + wave(pa * vec2(12.0, 51.0) + vec2(17.0 - t * 0.13, -t * 0.44)));
  away += 0.5 * f3 * (wave(pa * vec2(30.0, 90.0) + vec2(t * 0.2, t * 0.8)) + wave(pb * vec2(27.0, 101.0) + vec2(9.0 - t * 0.2, -t * 0.7)));
  float across = 1.5 * f1 * wave(pb * vec2(7.0, 17.0) + vec2(71.0 + t * 0.09, t * 0.2)) + 1.0 * f2 * wave(pa * vec2(15.0, 40.0) + vec2(53.0 - t * 0.12, -t * 0.4)) + 0.6 * f3 * wave(pb * vec2(31.0, 83.0) + vec2(23.0 + t * 0.2, t * 0.6));
  float gust = 0.55 + 0.9 * noise(pl * vec2(2.6, 1.1) + vec2(t * 0.05, 3.0));
  return vec2(across, away) * gust;
}

vec3 starColor(float warm) {
  return mix(vec3(0.76, 0.85, 1.0), vec3(1.0, 0.9, 0.76), smoothstep(0.35, 0.95, warm));
}
vec2 starLayer(vec2 pos, float cell, float seed, float dense, float rad) {
  vec2 sp = pos / cell;
  vec2 id = floor(sp) + vec2(seed, seed * 1.7);
  float h = hash21(id);
  if (h > dense) return vec2(0.0);
  vec2 at = vec2(hash21(id + vec2(1.3, 2.9)), hash21(id + vec2(8.1, 4.3))) * 0.7 + 0.15;
  float bright = hash21(id + vec2(5.7, 0.9));
  float d = length((fract(sp) - at) * cell) / (rad * (0.75 + 0.5 * bright));
  float glint = 0.72 + 0.28 * sin(uTime * (0.5 + 1.6 * bright) + h * 90.0);
  return vec2(exp(-d * d * 1.4) * (0.25 + 0.75 * bright * bright) * glint, hash21(id + vec2(2.2, 6.1)));
}
vec2 starFlare(vec2 pos, float cell, float seed, float dense) {
  vec2 sp = pos / cell;
  vec2 id = floor(sp) + vec2(seed, seed * 1.7);
  float h = hash21(id);
  if (h > dense) return vec2(0.0);
  vec2 at = vec2(hash21(id + vec2(1.3, 2.9)), hash21(id + vec2(8.1, 4.3))) * 0.6 + 0.2;
  float bright = hash21(id + vec2(5.7, 0.9));
  vec2 rel = (fract(sp) - at) * cell;
  float d = length(rel);
  float glint = 0.8 + 0.2 * sin(uTime * (0.4 + 1.1 * bright) + h * 90.0);
  float v = exp(-d * d * 0.55) + (0.1 + 0.08 * uBass) * exp(-d * 0.22);
  float spike = exp(-abs(rel.x) * 0.16) * exp(-rel.y * rel.y * 1.1) + exp(-abs(rel.y) * 0.16) * exp(-rel.x * rel.x * 1.1);
  v += 0.28 * spike * smoothstep(0.45, 0.9, bright) * glint;
  return vec2(v * (0.6 + 0.4 * bright) * glint, hash21(id + vec2(2.2, 6.1)));
}

void main() {
  vec2 size = uRes;
  vec2 pos = vec2(vUv.x, 1.0 - vUv.y) * size;
  vec2 uv = pos / size;
  float aspect = size.x / size.y;
  float x = uv.x * aspect;
  float mx = moonAt * aspect;
  float t = uTime;
  vec3 c = vec3(0.0);
  if (uv.y < horizon) {
    c = sky(x, horizon - uv.y, mx, t, 0.0);
  } else {
    float below = uv.y - horizon;
    float depth = below / (1.0 - horizon);
    vec2 pl = plane(x - 0.5 * aspect, uv.y);
    vec2 ring = vec2(0.0);
    float splash = 0.0;
    for (int i = 0; i < 8; i++) {
      vec4 dr = uDrops[i];
      float age = t - dr.z;
      if (dr.w > 0.0 && age > 0.0 && age < life) {
        vec2 off = pl - plane((dr.x - 0.5) * aspect, 0.5 + 0.46 * dr.y);
        float d = length(off);
        float r = 0.012 + 0.058 * age;
        float u = d - r;
        float k = (u + 0.036) / 0.052;
        float left = 1.0 - age / life;
        float amp = dr.w * smoothstep(0.0, 0.15, age) * pow(left, 1.3) / (1.0 + 3.0 * r);
        ring += off / max(d, 0.0001) * (cos(u * 150.0) * exp(-k * k) * amp);
        splash += exp(-d * d * 7000.0) * dr.w * (1.0 - smoothstep(0.0, 0.32, age));
      }
    }
    ring *= smoothstep(1.5, 4.0, 0.042 * size.y / (pl.y * pl.y));
    vec2 tilt = swell(pl, t, size.y) * (0.78 + 0.34 * uBass) + ring * 2.0;
    float up = max(below * (1.0 + tilt.y), 0.002);
    c = sky(x + tilt.x * (0.012 + 0.24 * below), up, mx, t, 1.0);
    float hot = smoothstep(0.38, 0.72, max(c.r, max(c.g, c.b)));
    c *= mix(0.88 - 0.46 * depth, 0.96, hot);
    c += uDeep.rgb * 0.04;
    c += mix(uA.rgb, uB.rgb, 0.6) * 0.07 * exp(-below * 9.0) * (0.4 + 0.9 * fbm(vec2(x * 1.6 + t * 0.016, below * 14.0) + vec2(1.3, 6.1)));
    float lit = dot(ring, normalize(vec2((mx - x) * 0.7, 1.0)));
    float path = 1.0 / (1.0 + (x - mx) * (x - mx) * 7.0);
    c += mix(uA.rgb, uC.rgb, 0.55) * max(lit, 0.0) * (0.5 + 0.9 * path);
    c *= 1.0 - 0.45 * clamp(-lit, 0.0, 1.0);
    c += uC.rgb * 0.45 * min(splash, 1.0);
  }
  float g = length((uv - vec2(0.56, 0.36)) * vec2(1.0, 1.15));
  c *= 1.05 - 0.4 * smoothstep(0.3, 1.0, g);
  c += grain(pos);
  vec2 starTurn = vec2(t * 0.35, t * 0.09);
  vec2 sa = starLayer(pos + starTurn, 44.0, 1.0, 0.3, 0.8);
  vec2 sb = starLayer(pos + starTurn * 1.3, 96.0, 5.0, 0.3, 1.1);
  vec2 sf = starFlare(pos + starTurn * 1.6, 230.0, 9.0, 0.42);
  vec3 light = starColor(sa.y) * sa.x * 0.75 + starColor(sb.y) * sb.x + mix(starColor(sf.y), uC.rgb, 0.15) * sf.x;
  light *= (1.0 - smoothstep(0.27 - 0.108, 0.27 - 0.02, uv.y)) * (1.0 - 0.3 * uv.y);
  vec2 moonUV = vec2(0.6, 0.215);
  light *= smoothstep(0.028, 0.14, length((uv - moonUV) * vec2(size.x / size.y, 1.0)));
  c = screenBlend(c, min(light, vec3(1.0)) * 0.85);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 04 · 熔岩 LAVA（动态 Voronoi 裂隙 + 流动热浪）
   * ==================================================================== */

  const LAVA_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
float cells(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + 0.5 + 0.42 * sin(t * 0.7 + 6.2831 * o) - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
  }
  return sqrt(d2) - sqrt(d1);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  // 整体缓慢漂移 + 更强的域扭曲，让岩壳与岩浆一起流动
  vec2 q = p * 1.15 - m * 0.22 + vec2(sin(t * 0.022) * 0.07, cos(t * 0.018) * 0.055);
  vec2 w = vec2(
    fbm(q * 0.9 + vec2(0.0, t * 0.032)),
    fbm(q * 0.9 + vec2(4.7, 1.2) - vec2(t * 0.026, 0.0))
  ) - 0.5;
  vec2 qq = q + w * 1.15;

  // 只保留一层较大的裂块，减少细碎纹样
  float e1 = cells(qq * 1.75 + w * 1.4 + vec2(0.0, t * 0.012), t * 0.16);
  float crack = smoothstep(0.115, 0.0, e1);
  float heat = pow(crack, 1.9);
  // 岩浆流动感：沿裂隙缓慢奔涌的明暗
  float flow = 0.76 + 0.24 * sin(t * 0.38 + qq.x * 3.4 + qq.y * 2.6 + fbm(qq * 1.7 - vec2(0.0, t * 0.045)) * 4.0);
  flow *= 0.9 + 0.1 * sin(t * 0.19 + qq.x * 1.3);
  float wash = smoothstep(0.22, 0.85, fbm(qq * 1.3 + vec2(t * 0.026, -t * 0.018)));

  vec3 rock = mix(uDeep.rgb, uC.rgb, wash * 0.8);
  rock *= 0.7 + 0.55 * fbm(qq * 3.2 + vec2(t * 0.015, t * 0.01));
  vec3 glow = mix(uA.rgb, uB.rgb, smoothstep(0.08, 1.0, heat * flow + 0.16 * wash)) * flow;
  vec3 col = rock + glow * heat * 1.32;
  // 裂隙附近的岩石被烘热
  col += uA.rgb * 0.2 * smoothstep(0.3, 0.0, e1) * flow;
  // 鼠标热源
  vec2 dm = q - m;
  col += uB.rgb * 0.3 * exp(-dot(dm, dm) * 4.0) * (0.5 + 0.6 * uForce);
  col += uA.rgb * 0.1 * wash * flow;

  col *= 1.0 - 0.28 * dot(p * 0.62, p * 0.62);
  col += grain(vUv * uRes) * 1.6;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 05 · 深海 OCEAN（焦散光网 + 水面波光 + 丁达尔光柱 + 浮游微粒）
   * ==================================================================== */

  const OCEAN_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
float caustic(vec2 uv, float t) {
  vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1))) + 1.0;
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 7.0);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y);
  float t = uTime * 0.55;
  vec2 q = p;
  q.x += sin(vUv.y * 5.0 - t * 0.6) * 0.045;
  float c1 = caustic(q * 1.35 + vec2(0.0, 0.2), t * 0.8);
  float c2 = caustic(q * 2.1 - vec2(0.4, 0.0), t * 0.5 + 1.0);
  float ca = min(c1 * 0.9 + c2 * 0.55, 1.6);

  float depth = 1.0 - vUv.y;
  vec3 col = mix(uA.rgb, uDeep.rgb, smoothstep(0.04, 0.96, depth));
  // 水面波光
  float surf = smoothstep(0.15, 0.0, depth) * (0.5 + 0.5 * sin(vUv.x * 26.0 + t * 1.6 + sin(vUv.x * 9.0 - t)));
  col += uB.rgb * surf * 0.35;
  // 焦散光网
  float fade = smoothstep(0.95, 0.12, depth + 0.12 * sin(p.x * 2.2 + t * 0.3));
  col += uC.rgb * ca * fade * 0.72;
  col += uB.rgb * ca * fade * 0.3;
  // 丁达尔光柱
  float ray = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float rx = p.x * (2.0 + fi * 1.2) + sin(t * (0.25 + fi * 0.1) + fi * 2.0) * 0.6 + fi * 3.1;
    ray += pow(max(sin(rx * 3.0 + sin(rx * 1.7 + t * 0.3) * 1.5), 0.0), 6.0) * (0.55 / (1.0 + fi));
  }
  col += uB.rgb * ray * smoothstep(0.85, 0.1, depth) * 0.3;
  // 浮游微粒
  vec2 g = vec2(vUv.x * aspect, vUv.y) * 34.0;
  g.y += t * 0.5;
  vec2 id = floor(g);
  float h = hash21(id + 1.7);
  float tw = 0.5 + 0.5 * sin(uTime * (0.7 + h * 2.0) + h * 30.0);
  float pd = length(fract(g) - 0.5 - (hash22(id + 4.2) - 0.5) * 0.6);
  col += uC.rgb * smoothstep(0.055, 0.0, pd) * step(0.86, h) * tw * 0.5 * (0.3 + 0.7 * vUv.y);

  col *= 1.0 - 0.5 * dot(vUv - 0.5, vUv - 0.5);
  col += grain(vUv * uRes);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 06 · 波纹 RIPPLE（移植自 webgl-bg.js，泳池水色 + 焦散 + 水滴 + 叶片）
   * ==================================================================== */

  const RIPPLE_FRAG = HEAD + `
uniform float uBass;
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform vec4 uDrops[8];
uniform vec4 uLeaves[6];
` + NOISE + `
const float life = 3.4;

float reach(float age) { return 0.34 * (1.0 - exp(-0.7 * age)); }
vec2 dropAt(vec4 dr, float aspect) { return vec2(dr.x * aspect, 0.08 + 0.84 * dr.y); }
vec2 leaf(vec2 p, vec4 lf, float aspect, float soft) {
  if (lf.w <= 0.0) return vec2(0.0);
  vec2 rel = p - vec2(lf.x * aspect, lf.y);
  vec2 l = vec2(rel.x * cos(lf.z) + rel.y * sin(lf.z), rel.y * cos(lf.z) - rel.x * sin(lf.z)) / lf.w;
  float wide = 0.34 * (1.0 - l.x * l.x);
  return vec2(smoothstep(0.0, soft / lf.w, wide - abs(l.y)), l.y / 0.34);
}
vec2 spot(vec2 g, float t) {
  vec2 h = vec2(hash21(g), hash21(g + vec2(17.3, 5.1)));
  return 0.5 + 0.36 * sin(t * 0.45 + 6.2831853 * h);
}
float net(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  vec2 mg = vec2(0.0);
  vec2 mr = vec2(0.0);
  float md = 8.0;
  for (int j = 0; j < 3; j++) {
    for (int i = 0; i < 3; i++) {
      vec2 g = vec2(float(i) - 1.0, float(j) - 1.0);
      vec2 r = g + spot(n + g, t) - f;
      float d = dot(r, r);
      if (d < md) { md = d; mr = r; mg = g; }
    }
  }
  md = 8.0;
  for (int j = 0; j < 3; j++) {
    for (int i = 0; i < 3; i++) {
      vec2 g = mg + vec2(float(i) - 1.0, float(j) - 1.0);
      vec2 r = g + spot(n + g, t) - f;
      if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
    }
  }
  return md;
}

void main() {
  vec2 size = uRes;
  vec2 pos = vec2(vUv.x, 1.0 - vUv.y) * size;
  vec2 uv = pos / size;
  float aspect = size.x / size.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = uTime;

  vec2 bend = vec2(0.0);
  float wash = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 dr = uDrops[i];
    float age = t - dr.z;
    if (dr.w > 0.0 && age > 0.0 && age < life) {
      vec2 off = p - dropAt(dr, aspect);
      float d = length(off);
      float u = d - reach(age);
      float env = exp(-u * u / 0.0012) * dr.w * (1.0 - age / life);
      bend += off / max(d, 0.0001) * (sin(u * 110.0) * env * 0.012);
      wash += env * smoothstep(0.0, 0.3, age);
    }
  }
  float v = 0.5 + 0.25 * sin(p.x * 3.1 + t * 0.07 + 1.3 * sin(p.y * 2.3 - t * 0.05)) + 0.25 * sin(p.y * 3.7 - t * 0.06 + 1.1 * sin(p.x * 2.9 + t * 0.04));
  v += 0.3 * (0.5 - 0.5 * (uv.x + uv.y)) + 0.05 * uBass;
  float e = 2.2 / size.y;
  vec3 water = uDeep.rgb;
  water = mix(water, uA.rgb, smoothstep(-e, e, v - 0.56));
  water = mix(water, uB.rgb, smoothstep(-e, e, v - 0.8));
  water = mix(water, uB.rgb, min(0.3 * wash, 0.4));
  for (int n = 0; n < 6; n++) {
    vec2 lf = leaf(p + bend - vec2(0.012, 0.018), uLeaves[n], aspect, 5.0 / size.y);
    water = mix(water, uDeep.rgb * 0.76, 0.5 * lf.x);
  }
  water += grain(pos);

  float thick = max(1.0, size.y / 820.0);
  vec3 col = vec3(0.0);
  float al = 0.0;
  float ring = 0.0;
  vec2 ringBend = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 dr = uDrops[i];
    float age = t - dr.z;
    if (dr.w > 0.0 && age > 0.0 && age < life) {
      vec2 off = p - dropAt(dr, aspect);
      float d = length(off);
      float r = reach(age);
      float u = d - r;
      ringBend += off / max(d, 0.0001) * (sin(u * 110.0) * exp(-u * u / 0.0012) * dr.w * (1.0 - age / life) * 0.012);
      float left = 1.0 - age / life;
      float fade = min(dr.w * 1.2, 1.0) * pow(left, 1.5);
      float w = thick * (1.9 - 1.1 * age / life);
      for (int k = 0; k < 3; k++) {
        float n = float(k);
        float rr = r * (1.0 - 0.28 * n);
        float far = abs(d - rr) * size.y;
        float wk = w * (1.0 - 0.22 * n);
        float show = smoothstep(0.012, 0.03, rr) * (1.0 - 0.33 * n);
        ring = max(ring, (1.0 - smoothstep(wk - 0.7, wk + 0.7, far)) * fade * show);
      }
    }
  }
  vec2 sway = vec2(sin(p.y * 6.3 + t * 0.31) + 0.45 * sin(p.y * 15.0 + p.x * 4.0 - t * 0.42), cos(p.x * 5.7 - t * 0.27) + 0.45 * cos(p.x * 14.0 + p.y * 5.0 + t * 0.37));
  vec2 q = (p + ringBend + 0.04 * sway) * 3.6;
  float netDist = net(q, t) / 3.6 * size.y;
  float netW = 0.0022 * size.y * (0.75 + 0.6 * smoothstep(-0.6, 0.8, sin(q.x * 1.3 + q.y * 0.9 + t * 0.2)));
  float web = (1.0 - smoothstep(netW - 0.7, netW + 0.7, netDist)) * (0.36 + 0.3 * uBass);
  col = uC.rgb * web;
  al = web;
  col = col * (1.0 - ring) + uC.rgb * ring;
  al = al * (1.0 - ring) + ring;

  float cell = size.y / 3.3;
  vec2 sp = pos / cell;
  vec2 id = floor(sp);
  float h = hash21(id + vec2(3.7, 9.1));
  if (h < 0.62) {
    float h2 = hash21(id + vec2(8.3, 1.9));
    vec2 at = vec2(hash21(id + vec2(1.3, 2.9)), hash21(id + vec2(6.1, 4.3))) * 0.6 + 0.2;
    float tw = pow(max(sin(t * (0.5 + 0.7 * h2) + h * 60.0), 0.0), 5.0);
    float rad = (0.015 + 0.016 * h2) * size.y * (0.4 + 0.6 * tw) * (0.9 + 0.3 * uBass);
    vec2 rel = abs((fract(sp) - at) * cell) / rad;
    float star = pow(rel.x, 0.55) + pow(rel.y, 0.55);
    float m = (1.0 - smoothstep(0.9, 1.0, star)) * smoothstep(0.0, 0.25, tw);
    col = col * (1.0 - m) + vec3(1.0) * m;
    al = al * (1.0 - m) + m;
  }

  for (int k = 0; k < 6; k++) {
    vec2 lf = leaf(p, uLeaves[k], aspect, 1.4 / size.y);
    if (lf.x > 0.0) {
      vec3 green = mix(vec3(0.62, 0.82, 0.36), vec3(0.8, 0.92, 0.46), step(0.0, lf.y));
      green = mix(vec3(0.5, 0.72, 0.3), green, smoothstep(0.03, 0.09, abs(lf.y)));
      col = col * (1.0 - lf.x) + green * lf.x;
      al = al * (1.0 - lf.x) + lf.x;
    }
  }
  vec3 outC = water * (1.0 - al) + col;
  gl_FragColor = vec4(clamp(outC, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 07 · 丝绸 SILK（移植自 webgl-bg.js，梯度噪声折叠 + 法线高光 + 指针搅动）
   * ==================================================================== */

  const SILK_FRAG = HEAD + `
uniform float uBass;
uniform float uHigh;
uniform vec4 uDeep;
uniform vec4 uC1;
uniform vec4 uC2;
uniform vec4 uC3;
uniform vec4 uC4;
uniform vec4 uPointer;
uniform vec2 uPull;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
vec2 slope(vec2 p) {
  vec2 q = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(q) * 43758.5453);
}
float wave(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(slope(i), f);
  float b = dot(slope(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(slope(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(slope(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float folds(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * wave(p);
    p = vec2(0.8 * p.x + 0.6 * p.y, -0.6 * p.x + 0.8 * p.y) * 2.03 + 11.7;
    amp *= 0.5;
  }
  return v;
}
vec2 strands(vec2 p) {
  vec2 d = p - uPointer.xy;
  float g = exp(-dot(d, d) * 7.0) * uPointer.z;
  p += vec2(-d.y, d.x) * g * 0.9 + uPull * g * 0.35;
  return vec2(0.878 * p.x + 0.479 * p.y, -0.479 * p.x + 0.878 * p.y) * vec2(0.26, 0.9);
}
float band(float x, float sharp) {
  return pow(0.5 + 0.5 * sin(x), sharp);
}

void main() {
  vec2 size = uRes;
  vec2 pos = vec2(vUv.x, 1.0 - vUv.y) * size;
  float px = 1.0 / size.y;
  vec2 p = vec2(pos.x - 0.5 * size.x, 0.5 * size.y - pos.y) * px;
  float t = uTime;
  vec2 s = strands(p);
  vec2 q = vec2(folds(s * 1.1 + vec2(0.0, t * 0.11)), folds(s * 1.1 + vec2(4.7, 1.9 - t * 0.09)));
  vec2 sr = s * 1.2 + q * 1.5;
  vec2 r = vec2(folds(sr + vec2(1.7, 9.2) + t * 0.06), folds(sr + vec2(8.3, 2.8) - t * 0.05));
  float f = folds(s + r * 1.7 + vec2(t * 0.03, 0.0));
  float ph = f * 1.5 + r.x * 0.8 + q.y * 0.4;
  float m1 = smoothstep(-0.22, 0.14, q.x);
  float m2 = smoothstep(-0.16, 0.2, q.y);
  float m3 = smoothstep(-0.1, 0.22, r.y);
  float m4 = smoothstep(0.0, 0.26, r.x - q.x);
  float swell = 0.92 + 0.14 * uBass;
  vec3 c = uDeep.rgb;
  c = mix(c, uC1.rgb, band(ph * 6.0, 2.6) * m1 * 0.92 * swell);
  c = mix(c, uC2.rgb, band(ph * 5.0 + 2.1, 3.4) * m2 * 0.85 * swell);
  c = mix(c, uC3.rgb, band(ph * 9.0 + 4.0, 8.0) * m3 * 0.8 * swell);
  c = mix(c, uC4.rgb, band(ph * 15.0 + 1.0, 18.0) * m4 * 0.9);
  float fx = folds(strands(p + vec2(px, 0.0)) + r * 1.7 + vec2(t * 0.03, 0.0));
  float fy = folds(strands(p + vec2(0.0, px)) + r * 1.7 + vec2(t * 0.03, 0.0));
  vec2 gr = vec2((fx - f) * 1.5, (fy - f) * 1.5) * size.y * 0.045;
  vec3 n = normalize(vec3(-gr.x, -gr.y, 1.0));
  float lit = dot(n, normalize(vec3(0.35, 0.55, 0.76)));
  c *= 0.7 + 0.42 * lit;
  float spec = pow(max(dot(n, normalize(vec3(0.2, 0.4, 0.9))), 0.0), 40.0);
  c += spec * 0.1 * (1.0 + 0.8 * uHigh) * (0.5 + uC4.rgb);
  vec2 vc = pos / size - 0.5;
  c *= 1.0 - 0.3 * dot(vc, vc);
  c += (hash(pos * 1.31 + vec2(0.7, 3.3)) - 0.5) * 0.008;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 08 · 烟雾 FOG（移植自 webgl-bg.js，fbm + 域扭曲 + 上升浮尘）
   * ==================================================================== */

  const FOG_FRAG = HEAD + `
uniform float uBass;
uniform vec4 uDeep;
uniform vec4 uFog;
` + NOISE + `
void main() {
  vec2 size = uRes;
  vec2 pos = vec2(vUv.x, 1.0 - vUv.y) * size;
  vec2 uv = pos / size;
  vec2 p = pos / size.y * 2.4;
  float t = uTime;
  vec2 rise = vec2(0.0, t * 0.1);
  vec2 q = vec2(fbm(p + rise + vec2(0.0, t * 0.04)), fbm(p + rise + vec2(5.2, 1.3) - vec2(t * 0.05, 0.0)));
  float f = fbm(p + rise + 0.9 * q);
  float bank = fbm(p * 0.45 + rise * 0.6 + vec2(3.7, 0.0));
  float cloud = smoothstep(0.3 - 0.06 * uBass, 0.78, f) * (0.45 + 0.75 * smoothstep(0.3, 0.65, bank));
  float m = smoothstep(-0.1, 0.4, uv.y) * (1.0 - 0.5 * smoothstep(0.65, 1.0, uv.y));
  vec3 c = mix(uDeep.rgb, uFog.rgb, min(cloud * m * (0.85 + 0.35 * uBass), 1.0));
  float g = length((uv - vec2(0.5, 0.42)) * vec2(1.0, 1.25));
  c *= 1.08 - 0.45 * smoothstep(0.2, 0.85, g);
  float cell = size.y / 22.0;
  vec2 sp = (pos + vec2(0.0, t * cell * 0.9)) / cell;
  vec2 id = floor(sp);
  float h = hash21(id + vec2(3.1, 7.7));
  if (h > 0.93) {
    vec2 at = vec2(hash21(id + vec2(1.3, 2.9)), hash21(id + vec2(8.1, 4.3))) * 0.8 + 0.1;
    float d = length((fract(sp) - at) * cell) / max(cell * 0.05, 0.7);
    float glint = 0.5 + 0.5 * sin(t * (1.5 + 2.0 * h) + h * 40.0);
    c += vec3(0.75, 0.82, 1.0) * exp(-d * d) * glint * (0.25 + 0.3 * m);
  }
  gl_FragColor = vec4(c, 1.0);
}
`;

  /* ======================================================================
   * 09 · 浮光 BOKEH（暗场散景光斑 + 漂浮微尘）
   * ==================================================================== */

  const BOKEH_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform vec4 uD;
` + NOISE + `
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  vec3 col = uDeep.rgb * (0.75 + 0.5 * (1.0 - length(p) * 0.7));
  vec2 g0 = p - vec2(0.2, 0.1);
  col += uA.rgb * 0.07 * exp(-dot(g0, g0) * 2.0);

  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    float h1 = hash11(fi * 1.37 + 0.5);
    float h2 = hash11(fi * 2.91 + 3.7);
    float h3 = hash11(fi * 5.13 + 9.1);
    float sp1 = 0.028 + 0.042 * h1;
    float sp2 = 0.024 + 0.036 * h2;
    vec2 c = vec2(
      sin(t * sp1 + h1 * 6.2831) * (0.35 + 0.45 * h2) + (h3 - 0.5) * 0.5,
      cos(t * sp2 + h2 * 6.2831) * (0.25 + 0.3 * h3) + (h1 - 0.5) * 0.3
    );
    // 缓慢的呼吸式漂移，让光斑像悬浮在空气里
    c += vec2(sin(t * 0.11 + fi * 1.7), cos(t * 0.09 + fi * 2.3)) * 0.045;
    c -= m * (0.05 + 0.12 * h3);
    float rad = 0.07 + 0.15 * h3 * h3;
    float d = length(p - c);
    float body = smoothstep(rad, rad * 0.8, d);
    float rim = smoothstep(rad, rad * 0.95, d) * (1.0 - smoothstep(rad * 0.95, rad * 0.74, d));
    float inner = exp(-d * d / (rad * rad * 1.1)) * 0.16;
    float halo = exp(-d * d / (rad * rad * 3.8)) * 0.28;
    float bloom = exp(-d / (rad * 3.1)) * 0.07;
    vec3 cc = uA.rgb;
    if (i == 1 || i == 5) cc = uB.rgb;
    else if (i == 2 || i == 6) cc = uC.rgb;
    else if (i == 3 || i == 8) cc = uD.rgb;
    float dep = 0.35 + 0.65 * h2;
    float flick = 0.84 + 0.16 * sin(t * (0.4 + h1 * 0.8) + h3 * 30.0);
    col += cc * (body * 0.26 + rim * 0.4 + inner + halo + bloom) * dep * flick * (1.0 + 0.25 * uForce);
  }

  // 微尘
  vec2 g = p * 46.0;
  g.y += t * 0.22;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(id + 2.1);
  vec2 at = (hash22(id + 6.3) - 0.5) * 0.6;
  float tw = 0.5 + 0.5 * sin(t * (0.45 + 1.1 * h) + h * 50.0);
  col += vec3(1.0, 0.95, 0.85) * smoothstep(0.09, 0.0, length(f - at)) * step(0.82, h) * tw * 0.5;

  col *= 1.0 - 0.5 * dot(vUv - 0.5, vUv - 0.5);
  col += grain(vUv * uRes) * 1.5;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 10 · 万花筒 KALEIDO（六重镜像折叠 fbm）
   * ==================================================================== */

  const KALEIDO_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform vec4 uD;
` + NOISE + `
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  p -= m * 0.08;
  float t = uTime;
  float r = length(p);
  float a = atan(p.y, p.x) + t * 0.06;
  float sec = 1.0471976;
  a = mod(a + sec * 0.5, sec) - sec * 0.5;
  a = abs(a);
  vec2 q = vec2(cos(a), sin(a)) * r;
  vec2 z = q * 3.4;

  vec2 w = vec2(fbm(z * 0.9 + vec2(0.0, t * 0.08)), fbm(z * 0.9 + vec2(5.2, 1.3) - vec2(t * 0.06, 0.0)));
  vec2 fw = vec2(fbm(z * 0.8 + w * 1.6 + vec2(t * 0.05, 0.0)), fbm(z * 0.8 - w * 1.4 + vec2(2.7, 4.1))) - 0.5;
  float f = fbm(z * 1.1 + fw * 1.8);
  float rings = 0.5 + 0.5 * sin(r * 26.0 - t * 1.1 + w.x * 6.0);
  float petal = smoothstep(0.3, 0.72, f + 0.2 * rings * smoothstep(0.85, 0.1, r));

  vec3 col = uDeep.rgb * (0.75 + 0.6 * (1.0 - r));
  col = mix(col, uA.rgb, petal * 0.95);
  col = mix(col, uB.rgb, smoothstep(0.06, 0.32, fw.x) * petal * 0.9);
  col = mix(col, uC.rgb, pow(smoothstep(0.46, 0.95, rings * (0.55 + 0.45 * f)), 1.6) * 0.78 * smoothstep(0.04, 0.3, r));
  col = mix(col, uD.rgb, pow(max(0.0, 1.0 - r * 3.4), 2.5) * 0.85);
  col += uD.rgb * 0.25 * exp(-r * 9.0);

  col *= 1.0 - 0.5 * smoothstep(0.35, 0.95, r);
  col += grain(vUv * uRes);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 11 · 水墨 INK（宣纸 + 朱印底，墨为水中墨：GPU 密度场模拟 + 指针涡旋 / 注墨）
   * ==================================================================== */

  const INK_FRAG = HEAD + `
uniform vec4 uDeep;   /* 宣纸底色 */
uniform vec4 uA;      /* 墨色 */
uniform vec4 uB;      /* 淡墨 / 纸纹灰 */
uniform vec4 uC;      /* 朱印 */
uniform sampler2D uInk;
` + NOISE + `
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  /* 宣纸：底色 + 旧色云斑 + 横竖纸纤维 */
  vec3 col = uDeep.rgb;
  float cloud = fbm(p * 1.35 + vec2(3.1, 1.7));
  col = mix(col, uB.rgb, 0.15 * smoothstep(0.32, 0.86, cloud));
  float fiber = noise(vec2(p.x * 42.0, p.y * 5.0)) * 0.5 + noise(vec2(p.x * 7.0, p.y * 55.0)) * 0.5;
  col *= 0.93 + 0.12 * fiber;

  /* 墨：采样流体模拟的墨量，叠加纸纹抖动得到丝缕 */
  vec2 wob = vec2(fbm(p * 2.3 + vec2(0.0, t * 0.1)), fbm(p * 2.3 + vec2(4.1, 1.7) - vec2(t * 0.08, 0.0))) - 0.5;
  vec2 wob2 = vec2(fbm(p * 4.6 + vec2(t * 0.06, 2.0)), fbm(p * 4.6 + vec2(7.3, 5.1) - vec2(0.0, t * 0.05))) - 0.5;
  float d0 = texture2D(uInk, uv + wob * 0.02).r;
  float d1 = texture2D(uInk, uv + wob * 0.05 + wob2 * 0.028 + vec2(0.002, 0.001)).r;
  float d2 = texture2D(uInk, uv + wob * 0.09 - wob2 * 0.05 + vec2(-0.004, 0.003)).r;
  float d3 = texture2D(uInk, uv + wob * 0.13 + wob2 * 0.075 + vec2(0.006, -0.005)).r;
  float body = d0 * 0.62 + d1 * 0.42 + d2 * 0.3 + d3 * 0.22;
  float streak = smoothstep(0.36, 0.72, fbm(p * 3.4 + wob * 2.2 + vec2(t * 0.07, 0.0)));
  float vein = fbm(p * 6.0 - wob * 2.0 + vec2(0.0, t * 0.05));
  body *= 0.72 + 0.3 * streak + 0.16 * vein;

  float inkA = smoothstep(0.03, 0.7, body);
  float core = smoothstep(0.42, 1.1, body);
  vec3 wash = mix(uB.rgb, uA.rgb, 0.36);
  vec3 inkCol = mix(wash, uA.rgb, smoothstep(0.04, 0.42, body));
  inkCol = mix(inkCol, uA.rgb * 0.4, core * 0.55);

  col = mix(col, inkCol, clamp(inkA * 0.95, 0.0, 1.0));

  /* 纸纹颗粒与四角压暗 */
  col += (hash21(uv * uRes + 3.0) - 0.5) * 0.035;
  vec2 vc = uv - 0.5;
  col *= 1.0 - 0.16 * dot(vc, vc);

  /* 朱印：竖屏时上移并缩小，避开左下角说明文字与右下角按钮 */
  vec2 pos = aspect < 0.8 ? vec2(0.84, 0.36) : vec2(0.9, 0.2);
  vec2 sp = vec2(uv.x - pos.x, uv.y - pos.y);
  sp.x *= aspect;
  sp /= (aspect < 0.8 ? 0.8 : 1.0);
  float box = max(abs(sp.x), abs(sp.y));
  float seal = (1.0 - smoothstep(0.041, 0.045, box)) * smoothstep(0.026, 0.03, box);
  float erode = smoothstep(0.2, 0.38, noise(sp * 260.0) * 0.6 + noise(sp * 90.0) * 0.5);
  vec2 sg = (sp + 0.03) / 0.06;
  float carve = step(0.42, hash21(floor(sg * 7.0) + 2.0));
  seal *= erode * mix(0.45, 1.0, carve);
  col = mix(col, uC.rgb, seal * 0.92);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* 水墨流体模拟：RGBA8 密度场，半拉格朗日平流 + 旋度水流 + 指针涡旋/拖曳/注墨 */
  const INK_SIM_FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uSimRes;
uniform float uTime;
uniform float uDt;
uniform vec2 uMouse;
uniform vec2 uMousePrev;
uniform vec2 uVel;
uniform float uForce;
uniform float uPress;
uniform float uActive;
` + NOISE + `
float psi(vec2 q) {
  return fbm3(q * 1.3 + vec2(uTime * 0.05, -uTime * 0.035))
       + 0.45 * noise(q * 3.4 - vec2(uTime * 0.09, uTime * 0.02))
       + 0.22 * noise(q * 7.0 + vec2(uTime * 0.13, -uTime * 0.07));
}
void main() {
  float aspect = uSimRes.x / uSimRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  /* 环境水流：流函数的旋度，近似无散，墨随水流舒展 */
  float e = 0.05;
  float dx = psi(p + vec2(e, 0.0)) - psi(p - vec2(e, 0.0));
  float dy = psi(p + vec2(0.0, e)) - psi(p - vec2(0.0, e));
  vec2 vel = vec2(dy, -dx) / (2.0 * e) * 0.19;

  /* 指针：涡旋 + 拖曳 */
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  vec2 mp = (uMousePrev - 0.5) * vec2(aspect, 1.0);
  vec2 dm = p - m;
  float g = exp(-dot(dm, dm) * 10.0) * uActive;
  vel += vec2(-dm.y, dm.x) * g * (2.3 + 1.8 * sin(t * 0.9)) * (0.45 + uForce + 0.5 * uPress);
  vel += uVel * g * 1.5;

  float vm = length(vel);
  if (vm > 2.6) vel *= 2.6 / vm;

  /* 半拉格朗日平流 + 轻微扩散 + 衰减 */
  vec2 src = vUv - vec2(vel.x / aspect, vel.y) * uDt;
  float c = texture2D(uPrev, src).r;
  vec2 tx = vec2(1.0 / uSimRes.x, 0.0);
  vec2 ty = vec2(0.0, 1.0 / uSimRes.y);
  float nb = (texture2D(uPrev, src + tx).r + texture2D(uPrev, src - tx).r + texture2D(uPrev, src + ty).r + texture2D(uPrev, src - ty).r) * 0.25;
  float dens = mix(c, nb, clamp(uDt * 4.2, 0.0, 0.6));
  dens *= pow(0.5, uDt / 6.5);

  /* 随机墨源：每个时间槽在画面随机位置出现一滴墨，持续注入约 2.6 秒；
     同一时刻约有 2~3 处墨源在吐墨，墨量更足、位置每次都不同 */
  float period = 1.15;
  float tc = t / period;
  float slotF = floor(tc);
  float frc = tc - slotF;
  float inj = 0.0;
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float slot = slotF - fk;
    float age = (frc + fk) * period;
    float life = 2.6;
    if (age < life) {
      vec2 r1 = hash22(vec2(slot * 1.37 + 11.0, slot * 0.73 + 4.7));
      vec2 r2 = hash22(vec2(slot * 2.11 + 3.3, slot * 1.53 + 8.1));
      vec2 ep = vec2((r1.x - 0.5) * aspect * 0.84, (r1.y - 0.5) * 0.84);
      ep += vec2(sin(age * 1.2 + r2.x * 6.0), cos(age * 0.95 + r2.y * 6.0)) * 0.03;
      float env = smoothstep(0.0, 0.16, age) * (1.0 - smoothstep(0.9, life, age));
      float rad = 0.055 + 0.055 * r2.x;
      inj += smoothstep(rad, 0.0, length(p - ep)) * env * (0.95 + 1.35 * r2.y) * 2.0;
    }
  }

  /* 指针沿线注入墨（胶囊形，快速划动也不断线），边缘柔化 */
  if (uActive > 0.5) {
    vec2 pa = p - mp;
    vec2 ba = m - mp;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    float sd = length(pa - ba * h);
    float rad = 0.036 + 0.016 * uPress;
    inj += smoothstep(rad, rad * 0.1, sd) * (0.1 + 0.28 * uForce + 0.95 * uPress) * 0.95;
  }
  dens += inj * uDt;
  dens = clamp(dens, 0.0, 1.0);
  gl_FragColor = vec4(dens, dens, dens, 1.0);
}
`;

  /* ======================================================================
   * 12 · 隐现·噪点 LATENT DITHER（移植自 webgl-bg.js，六色网格 + Bayer 抖动像素光带）
   * ==================================================================== */

  const LATENT_FRAG = HEAD + `
uniform float uMeshTime;
uniform float uMeshZoom;
uniform float uDistortion;
uniform float uSwirl;
uniform float uSat;
uniform float uBri;
uniform float uPx;
uniform float uSmooth;
uniform float uScale;
uniform float uGrainZoom;
uniform float uOpacity;
uniform float uOver;
uniform vec4 uBg;
uniform vec4 uBack;
uniform vec4 uFront;
uniform vec4 uC0;
uniform vec4 uC1;
uniform vec4 uC2;
uniform vec4 uC3;
uniform vec4 uC4;
uniform vec4 uC5;

vec3 meshAt(vec2 p, vec2 size) {
  vec2 q = (p - 0.5 * size) / uMeshZoom;
  vec2 uv = vec2(q.x, -q.y) / min(size.x, size.y) + 0.5;
  float t = 0.5 * (uMeshTime + 41.5);
  float rad = smoothstep(0.0, 1.0, length(uv - 0.5));
  float ce = 1.0 - rad;
  for (int i = 1; i <= 2; i++) {
    float fi = float(i);
    uv.x += uDistortion * ce / fi * sin(t + fi * 0.4 * smoothstep(0.0, 1.0, uv.y)) * cos(0.2 * t + fi * 2.4 * smoothstep(0.0, 1.0, uv.y));
    uv.y += uDistortion * ce / fi * cos(t + fi * 2.0 * smoothstep(0.0, 1.0, uv.x));
  }
  float a = -3.0 * uSwirl * rad;
  vec2 d = uv - 0.5;
  vec2 ur = vec2(cos(a) * d.x - sin(a) * d.y, sin(a) * d.x + cos(a) * d.y) + 0.5;
  vec3 col = vec3(0.0);
  float tw = 0.0;
  vec2 at;
  float w;
  at = 0.5 + 0.5 * vec2(sin(t * 0.6), cos(t * 1.05));
  w = 1.0 / (pow(length(ur - at), 3.5) + 0.001); col += uC0.rgb * w; tw += w;
  at = 0.5 + 0.5 * vec2(sin(t * 0.9 + 0.37), cos(t * 1.3 + 0.555));
  w = 1.0 / (pow(length(ur - at), 3.5) + 0.001); col += uC1.rgb * w; tw += w;
  at = 0.5 + 0.5 * vec2(sin(t * 1.2 + 0.74), cos(t * 1.55 + 1.11));
  w = 1.0 / (pow(length(ur - at), 3.5) + 0.001); col += uC2.rgb * w; tw += w;
  at = 0.5 + 0.5 * vec2(sin(t * 0.6 + 1.11), cos(t * 0.8 + 1.665));
  w = 1.0 / (pow(length(ur - at), 3.5) + 0.001); col += uC3.rgb * w; tw += w;
  at = 0.5 + 0.5 * vec2(sin(t * 0.9 + 1.48), cos(t * 1.05 + 2.22));
  w = 1.0 / (pow(length(ur - at), 3.5) + 0.001); col += uC4.rgb * w; tw += w;
  at = 0.5 + 0.5 * vec2(sin(t * 1.2 + 1.85), cos(t * 1.3 + 2.775));
  w = 1.0 / (pow(length(ur - at), 3.5) + 0.001); col += uC5.rgb * w; tw += w;
  col /= tw;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  return clamp(mix(vec3(l), col, uSat) * uBri, 0.0, 1.0);
}

float warpAt(vec2 cell) {
  vec2 su = (cell / uGrainZoom / 0.6 + 0.5) * 0.003;
  float t = 0.5 * uTime;
  for (int i = 1; i < 6; i++) {
    float fi = float(i);
    su.x += 0.6 / fi * cos(fi * 2.5 * su.y + t);
    su.y += 0.6 / fi * cos(fi * 1.5 * su.x + t);
  }
  float sh = 0.15 / max(0.001, abs(sin(t - su.y - su.x)));
  return smoothstep(0.02, 1.0, sh);
}

float bayer2(vec2 p) {
  p = floor(p);
  return mod(2.0 * p.x + 3.0 * p.y, 4.0);
}
float bayer4(vec2 c) {
  vec2 q = mod(c, 4.0);
  vec2 lo = mod(q, 2.0);
  vec2 hi = floor(q / 2.0);
  return (4.0 * bayer2(lo) + bayer2(hi)) / 16.0;
}
vec3 softLight(vec3 b, vec3 s) {
  vec3 d = mix(((16.0 * b - 12.0) * b + 4.0) * b, sqrt(b), step(vec3(0.25), b));
  return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(vec3(0.5), s));
}

void main() {
  vec2 size = uRes;
  vec2 pos = vec2(vUv.x, 1.0 - vUv.y) * size;
  vec3 col = meshAt(pos, size);
  float res;
  if (uSmooth > 0.5) {
    vec2 smoothCell = (pos - 0.5 * size) / max(uScale, 0.001);
    float wv = warpAt(vec2(smoothCell.x, -smoothCell.y));
    res = smoothstep(0.18, 0.92, wv);
  } else {
    float px = max(0.5, uPx * uScale);
    px = max(1.0, floor(px + 0.5));
    vec2 g = (pos - 0.5 * size) / px;
    vec2 cell = (floor(g) + 0.5) * px / uScale;
    res = step(0.5, warpAt(vec2(cell.x, -cell.y)) + bayer4(floor(g)) - 0.5);
  }
  vec3 band = mix(uBack.rgb, uFront.rgb, res);
  col = mix(col, softLight(col, band), uOpacity);
  col = mix(col, uBg.rgb, uOver);
  gl_FragColor = vec4(col, 1.0);
}
`;

  /* ======================================================================
   * 15 · 等高线 CONTOUR（地形图：开阔起伏的有机地形 + 细灰线与加粗主线，光标处隆起为峰）
   * ==================================================================== */

  const CONTOUR_FRAG = HEAD + `
uniform vec4 uDeep;   /* 底色 */
uniform vec4 uA;      /* 主等高线（粗） */
uniform vec4 uB;      /* 次等高线（细） */
uniform vec4 uC;      /* 预留 */
` + NOISE + `
/* 高度场：域扭曲 fbm 得到自然蜿蜒的地形，光标处叠加一座平滑山包 */
float cHeight(vec2 p, vec2 m, float t) {
  vec2 w = vec2(
    fbm3(p * 0.95 + vec2(1.7, 9.2) + vec2(t * 0.011, -t * 0.007)),
    fbm3(p * 0.95 + vec2(8.3, 2.8) - vec2(t * 0.008, t * 0.006))
  ) - 0.5;
  float h = fbm(p * 1.02 + w * 1.3 + vec2(t * 0.004, -t * 0.002));
  h += 0.22 * (fbm3(p * 2.2 + w * 1.0 + vec2(4.1, 1.3)) - 0.5);
  h += 0.12 * (fbm3(p * 4.1 + w * 0.8 + vec2(2.3, 7.7)) - 0.5);
  h = 0.55 * clamp(h * 1.04 - 0.02, 0.0, 1.0);
  vec2 dm = (p - m) + w * 0.18;
  h += 0.44 * exp(-dot(dm, dm) * 8.0);
  return h;
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  float px = 1.0 / uRes.y;

  float levels = 20.0;
  float h0 = cHeight(p, m, t);
  float e = 0.0018;
  float hx = cHeight(p + vec2(e, 0.0), m, t);
  float hy = cHeight(p + vec2(0.0, e), m, t);
  vec2 g = vec2(hx - h0, hy - h0) / e;

  /* 高程映射到等高线坐标；用梯度换算到屏幕距离，线宽恒定、任意平缓处都不会糊成块 */
  float bands = h0 * levels;
  float df = abs(fract(bands + 0.5) - 0.5);
  float gm = max(length(g) * levels, 1e-3);
  float dist = df / gm;
  float idx = floor(bands + 0.5);
  float isMajor = 1.0 - step(0.5, mod(idx, 5.0));

  float hw = mix(0.0006, 0.00155, isMajor);
  float aa = px * 0.7;
  float cov = 1.0 - smoothstep(hw - aa, hw + aa, dist);

  vec3 col = uDeep.rgb;
  vec3 lineCol = mix(uB.rgb, uA.rgb, isMajor);
  col = mix(col, lineCol, cov * mix(0.88, 1.0, isMajor));

  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.05 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.2;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 14 · 樱 SAKURA（暖光落日 + 三层纸雕山峦 + 随机飘落的樱瓣与细雪）
   * ==================================================================== */

  const PAPER_CUT_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
/* 单片樱瓣：由自身网格单元决定摆动/翻转/尺寸，位置连续，不会因换列而突变 */
vec4 petalOne(vec2 id, vec2 f, float t, float seed) {
  vec2 s0 = hash22(id + seed * 7.3);
  if (s0.x < 0.40) return vec4(0.0);
  float ph = s0.y * 6.2831853;
  vec2 s1 = hash22(id + 19.7 + seed);
  float sp = 0.75 + 0.70 * s1.x;
  float h1 = s1.y;
  vec2 s2 = hash22(id + 1.7 + seed);
  vec2 at = (s2 - 0.5) * 0.44
          + vec2(sin(t * sp + ph) * 0.12, sin(t * sp * 0.8 + ph * 1.7) * 0.09);
  vec2 l = f - at;
  if (dot(l, l) > 0.072) return vec4(0.0); /* 花瓣最大半径约 0.20，先剔除远端邻域 */
  float ang = hash21(id + 9.3 + seed) * 6.2831853 + t * (0.3 + 0.7 * h1) * sign(s0.x - 0.5);
  float ca = cos(ang), sa = sin(ang);
  vec2 r = vec2(l.x * ca - l.y * sa, l.x * sa + l.y * ca);
  float flip = 0.28 + 0.72 * abs(cos(t * (0.7 + 1.1 * h1) + s0.x * 20.0));
  r.x /= flip;
  vec2 s3 = hash22(id + 3.1 + seed);
  float size = 0.095 + 0.105 * s3.x;
  float tone = s3.y;
  vec2 e = r / size;
  float shape = 1.0 - smoothstep(0.8, 1.0, length(vec2(e.x * 1.45, e.y)));
  shape *= 1.0 - 0.8 * smoothstep(0.45, 0.9, e.y) * (1.0 - smoothstep(0.0, 0.4, abs(e.x)));
  vec3 baseCol = mix(uC.rgb, uB.rgb, 0.36 + 0.64 * tone);
  vec3 pink = mix(vec3(1.0, 0.62, 0.77), vec3(1.0, 0.83, 0.89), tone);
  vec3 pc = mix(baseCol, pink, 0.52);
  pc = mix(pc, uB.rgb, smoothstep(0.1, 0.95, e.y) * 0.32);
  pc = mix(pc, vec3(1.0), 0.10);
  pc *= 0.86 + 0.22 * smoothstep(-1.0, 1.0, e.x);
  return vec4(pc, shape);
}
/* 樱瓣层：连续风场 + 3x3 邻域采样，花瓣可完整穿过任意网格边界 */
vec4 petalLayer(vec2 p, float t, float sc, float wind, float fall, float seed, float alphaMul) {
  vec2 q = p * sc + vec2(seed * 3.7 + t * wind, seed * 1.3 + t * fall);
  q.x += sin(q.y * 0.62 + t * 0.45 + seed) * 0.34;
  q.y += sin(q.x * 0.55 - t * 0.35 + seed * 2.0) * 0.18;
  vec2 baseId = floor(q);
  vec2 f0 = fract(q);
  vec3 accRgb = vec3(0.0);
  float accA = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 off = vec2(float(i), float(j));
      vec4 s = petalOne(baseId + off, f0 - off, t, seed);
      float a = s.a * alphaMul;
      accRgb += s.rgb * a * (1.0 - accA);
      accA += a * (1.0 - accA);
    }
  }
  return vec4(accA > 0.001 ? accRgb / accA : vec3(0.0), accA);
}
/* 细小雪白粒子：网格抖动 + 柔和圆点 + 轻微闪烁 */
float snowLayer(vec2 p, float t, float sc, float wind, float fall, float seed, float dens) {
  vec2 q = p * sc + vec2(t * wind, t * fall) + vec2(seed * 3.1, seed * 7.7);
  q.x += sin(q.y * 0.55 + t * 0.5 + seed) * 0.3;
  q.y += sin(q.x * 0.45 + t * 0.35 + seed * 1.7) * 0.18;
  vec2 id = floor(q);
  vec2 f = fract(q) - 0.5;
  float h = hash21(id + seed * 5.3);
  if (h > dens) return 0.0;
  vec2 at = (vec2(hash21(id + 1.3 + seed), hash21(id + 4.1 + seed)) - 0.5) * 0.66;
  float d = length(f - at);
  float rad = 0.036 + 0.062 * hash21(id + 2.7 + seed);
  float tw = 0.68 + 0.32 * sin(t * (1.0 + 2.0 * h) + h * 50.0);
  return (1.0 - smoothstep(rad * 0.3, rad, d)) * tw;
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  float x = p.x + 0.5 * aspect;

  // 天空：暖橙地平线 → 深紫夜空
  vec3 col = mix(uC.rgb, uDeep.rgb, smoothstep(0.0, 0.8, vUv.y + 0.05 * sin(p.x * 1.3)));
  col += uC.rgb * 0.2 * exp(-vUv.y * 4.0);
  // 落日圆盘 + 光晕（比山峦更远的一层，随指针轻微浮动）
  vec2 sunPos = vec2(-0.2, -0.03) + m * 0.022;
  float sd = length(p - sunPos);
  float sun = 1.0 - smoothstep(0.15, 0.165, sd);
  col = mix(col, mix(uB.rgb, uC.rgb, 0.35), sun * 0.92);
  col += uC.rgb * 0.32 * exp(-sd * 3.0) + uB.rgb * 0.12 * exp(-sd * 9.0);
  // 薄云带
  float cl = fbm(vec2(p.x * 1.4 + t * 0.01, vUv.y * 6.0 + 1.3));
  col += mix(uC.rgb, uB.rgb, 0.5) * smoothstep(0.55, 0.85, cl) * 0.16 * smoothstep(0.32, 0.7, vUv.y);

  // 三层纸雕山峦：远浅近深，整体压在画面下方约三分之一
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float baseY = -0.205 - fi * 0.10;
    float amp = 0.034 + fi * 0.007;
    float ridge = baseY
      + amp * (fbm(vec2(x * (1.35 + fi * 0.42) + fi * 4.7 + t * (0.012 + fi * 0.005), fi * 2.7 + 1.0)) - 0.5) * 2.2
      + 0.010 * sin(x * (2.2 + fi * 1.25) + fi * 1.7 + t * 0.08);
    float shMask = smoothstep(ridge - 0.004, ridge + 0.014, p.y) * (1.0 - smoothstep(ridge + 0.024, ridge + 0.1, p.y));
    col *= 1.0 - 0.34 * shMask * smoothstep(0.0, 2.0, fi);
    float cover = 1.0 - smoothstep(ridge - 0.0025, ridge + 0.0025, p.y);
    float depth = fi / 2.0;
    vec3 lc = mix(mix(uB.rgb, uC.rgb, 0.22), uA.rgb, pow(depth, 0.78));
    lc = mix(lc, uC.rgb, 0.22 * (1.0 - depth));
    lc *= 0.8 + 0.3 * smoothstep(ridge - 0.09, ridge, p.y);
    // 上缘受落日镶边
    float rim = smoothstep(ridge - 0.022, ridge, p.y) * cover;
    lc += mix(uB.rgb, uC.rgb, 0.45) * 0.38 * (1.0 - depth * 0.6) * rim;
    col = mix(col, lc, cover);
  }

  // 樱吹雪：三层花瓣斜斜掠过山峦，带轻微视差，指针拂过会跟着偏
  vec4 p0 = petalLayer(p - m * 0.02, t, 11.0, 0.5, 1.2, 1.0, 0.50);
  col = mix(col, p0.rgb, p0.a);
  vec4 p1 = petalLayer(p - m * 0.04, t, 7.6, 0.85, 2.0, 2.0, 0.80);
  col = mix(col, p1.rgb, p1.a);
  vec4 p2 = petalLayer(p - m * 0.07, t, 5.2, 1.3, 3.1, 3.0, 0.86);
  col = mix(col, p2.rgb, p2.a);

  // 细雪白粒子（三层，随风斜落）
  float snow = snowLayer(p - m * 0.02, t, 25.0, 1.5, 3.0, 1.0, 0.50) * 0.5
             + snowLayer(p - m * 0.045, t, 17.0, 2.3, 3.9, 2.0, 0.46) * 0.75
             + snowLayer(p - m * 0.08, t, 11.0, 3.2, 4.6, 3.0, 0.40) * 0.9;
  snow = clamp(snow, 0.0, 1.0);
  col = mix(col, mix(uB.rgb, vec3(1.0), 0.85), snow * 0.9);
  col += vec3(1.0, 0.99, 1.0) * snow * 0.06;

  col *= 0.985 + 0.03 * noise(p * 42.0);
  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.16 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.2;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 16 · 欧普 OP ART（方向场条纹：竖→斜→横轮转 + 局部涡卷；粗细交替 + 指针拧转）
   * ==================================================================== */

  const OPART_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  vec2 q = p;

  // 指针附近局部拧转：靠近光标的条纹被拧成弧线
  vec2 dm = q - m;
  float mt = 1.35 * exp(-dot(dm, dm) * 7.0);
  float mc = cos(mt), ms = sin(mt);
  q = m + vec2(mc * dm.x - ms * dm.y, ms * dm.x + mc * dm.y);

  // 轻微的域扭曲：让笔直的条纹带上一点手绘般的起伏
  float w1 = fbm(q * 0.8 + vec2(t * 0.05, 0.0)) - 0.5;
  float w2 = fbm(q * 0.8 + vec2(4.7, -t * 0.045)) - 0.5;
  vec2 qw = q + vec2(w1, w2) * 0.24;

  // 方向场：整体朝向缓慢轮转（竖 → 斜 → 横），局部再连续旋转，
  // 条纹被拧成波浪与弧线，而不再只是一排竖线
  float a0 = 1.35 * sin(t * 0.15 + 0.4);
  float ang = a0
            + 0.50 * sin(qw.y * 1.25 + t * 0.21)
            + 0.38 * sin(qw.x * 0.95 - t * 0.17 + 1.0);
  float s = (qw.x * cos(ang) + qw.y * sin(ang)) * 32.0;

  // 中心鼓起呼吸 + 指针推波
  float r = length(q);
  s += (1.8 + 0.65 * sin(t * 0.23)) * exp(-r * r * 2.4);
  s += 2.1 * exp(-dot(dm, dm) * 7.0);

  // 粗细变化：改变黑白阈值（占空比），条纹忽粗忽细，边缘仍清晰
  float thr = 0.5 * sin(s * 0.41 + 1.2 * sin(t * 0.27 + q.x * 0.8)) + 0.22 * sin(s * 0.175 - t * 0.2);
  float v = sin(s) - thr;
  float band = smoothstep(-0.025, 0.025, v);

  vec3 col = mix(uA.rgb, uDeep.rgb, band);
  float hl = 0.5 + 0.5 * sin(s * 0.44 - t * 0.25);
  col *= 0.9 + 0.16 * hl;
  float edge = 1.0 - abs(band * 2.0 - 1.0);
  col = mix(col, uB.rgb, edge * 0.14);

  col *= 0.94 + 0.06 * noise(p * 70.0);
  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.22 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.3;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
  /* ======================================================================
   * 17 · 磁场 FIELD（第一版单极圆族磁感线；指针是同性质的弱磁场，磁感线连成一体）
   * ==================================================================== */

  const FIELD_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  float px = 1.0 / uRes.y;

  // 中心磁场（第一版）：单极圆族等值线，只有一个主磁极
  vec2 base = vec2(0.0, -0.06) + m * 0.025;

  // 指针是同样性质的磁场，但强度只有中心的 k 倍，磁感线更稀、更暗、磁极更小
  float k = 0.34;
  vec2 c = base;
  vec2 mp = m;

  vec2 q = p - c;
  vec2 w = p - mp;
  float rC2 = max(dot(q, q), 1e-6);
  float rP2 = max(dot(w, w), 1e-6);
  float rC = sqrt(rC2);
  float rP = sqrt(rP2);

  // 流函数叠加：两个磁场同一性质，磁感线在两者之间自然连成一体
  float psiC = q.x / rC2;
  float psiP = k * w.x / rP2;
  float psi = psiC + psiP;
  float levels = 3.2 * clamp(aspect / 1.35, 0.55, 1.0);   // 磁感线密度 3.2；竖屏适当减少，避免过密
  float v = psi * levels;
  float f = abs(fract(v + 0.5) - 0.5);

  // 解析梯度 → 屏幕距离，线宽恒定
  vec2 gC = vec2(rC2 - 2.0 * q.x * q.x, -2.0 * q.x * q.y) / (rC2 * rC2);
  vec2 gP = k * vec2(rP2 - 2.0 * w.x * w.x, -2.0 * w.x * w.y) / (rP2 * rP2);
  vec2 gv = (gC + gP) * levels;
  float gm = max(length(gv), 1e-4);
  float dist = f / gm;
  float hw = px * 1.1;
  float cov = 1.0 - smoothstep(hw * 0.45, hw * 1.45, dist);
  float glow = exp(-dist / (px * 8.0)) * 0.5;

  // 归属权重：靠近指针的磁感线明显更弱（磁力更小）
  float wC = abs(psiC);
  float wP = abs(psiP);
  float shareP = wP / (wC + wP + 1e-5);
  float gain = mix(1.0, 0.46, smoothstep(0.35, 0.8, shareP));

  // 沿磁力线流动的脉冲（沿用第一版按圆族圆心取角的方式，两团各按自己的节奏）
  float ccC = abs(psiC) > 1e-3 ? 0.5 / psiC : 0.0;
  float sgnC = psiC > 0.0 ? 1.0 : -1.0;
  float angC = atan(q.y, q.x - ccC);
  float pulseC = 0.62 + 0.38 * sin(angC * 3.0 * sgnC - t * 2.0);

  float ccP = abs(psiP) > 1e-4 ? k * 0.5 / psiP : 0.0;
  float sgnP = psiP > 0.0 ? 1.0 : -1.0;
  float angP = atan(w.y, w.x - ccP);
  float pulseP = 0.62 + 0.38 * sin(angP * 2.0 * sgnP - t * 2.7 + 1.0);
  float pulse = mix(pulseC, pulseP, smoothstep(0.35, 0.8, shareP));

  float poleFade = smoothstep(0.045, 0.19, rC) * smoothstep(0.024, 0.09, rP);
  float outerFade = 1.0 - 0.8 * smoothstep(1.1, 1.7, length(p));

  // 背景
  vec3 col = uDeep.rgb * (0.8 + 0.4 * smoothstep(0.7, -0.6, vUv.y));
  col += uC.rgb * 0.16 * exp(-rC * 2.2);
  col += uA.rgb * 0.08 * exp(-rC * 5.5);
  col += uA.rgb * 0.06 * exp(-rP * 6.5);

  // 磁感线与辉光
  float lineK = (0.50 + 0.42 * pulse) * poleFade * outerFade * gain;
  col += uA.rgb * glow * (0.4 + 0.6 * pulse) * poleFade * outerFade * gain;
  vec3 lineCol = mix(uA.rgb, uB.rgb, 0.3 + 0.55 * pulse);
  col = mix(col, lineCol, cov * lineK);

  // 中心磁极：第一版的大光球（暖核）
  float pcore = 1.0 - smoothstep(0.028, 0.050, rC);
  float phalo = exp(-rC * 16.0);
  col += uC.rgb * phalo * 0.85 + uB.rgb * pcore * 1.1;
  col += uC.rgb * 0.35 * exp(-rC * 4.0) * (0.7 + 0.3 * sin(t * 2.0));

  // 指针磁极：同性质但小得多、弱得多（冷核 + 小光晕）
  float pcoreP = 1.0 - smoothstep(0.012, 0.026, rP);
  float phaloP = exp(-rP * 26.0);
  col += uA.rgb * phaloP * 0.55 + uB.rgb * pcoreP * 0.7;
  col += uA.rgb * 0.16 * exp(-rP * 7.0) * (0.7 + 0.3 * sin(t * 2.4 + 1.0));

  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.35 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.2;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
  /* ======================================================================
   * 18 · 半调 HALFTONE（双色印刷网点 + 流动密度场；深色大波点避开光标、网点更疏）
   * ==================================================================== */

  const HALFTONE_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
float dots(vec2 p, float rot, float density) {
  float cr = cos(rot), sr = sin(rot);
  vec2 q = vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y);
  vec2 g = q * 27.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  vec2 jit = (vec2(hash21(id + 1.3), hash21(id + 7.7)) - 0.5) * 0.08;
  float d = length(f - jit);
  float r = clamp(density, 0.0, 1.0) * 0.56;
  float aa = 0.06;
  return 1.0 - smoothstep(r - aa, r + aa, d);
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  float wav = sin(p.x * 2.0 + t * 0.32 + sin(p.y * 1.5 - t * 0.26) * 1.6);
  float field = 0.5 + 0.44 * wav * (0.62 + 0.38 * cos(p.y * 1.25 + t * 0.18));
  field += 0.5 * (fbm(p * 1.15 + vec2(t * 0.05, -t * 0.03)) - 0.5);
  field = clamp(field, 0.0, 1.0);

  // 光标附近深色大波点让开（密度归零），整体点阵更疏；下层网点保持固定角度不旋转
  float av = exp(-dot(p - m, p - m) * 6.5);
  float fieldInk = clamp(field - 0.9 * av, 0.0, 1.0) * (1.0 - 0.75 * av) * 0.70;
  float fieldWarm = clamp(field - 0.3 * av, 0.0, 1.0) * 0.56;

  vec3 col = uDeep.rgb * (0.97 + 0.05 * noise(p * 55.0));
  float k1 = dots(p + vec2(0.012, -0.009), 0.35, fieldWarm - 0.18);
  col = mix(col, uB.rgb, k1 * 0.85);
  float k2 = dots(p, 0.7854, fieldInk);
  col = mix(col, uA.rgb, k2 * 0.92);
  float k3 = dots(p, 0.2, (0.34 - field) * 1.08) * (1.0 - smoothstep(0.25, 0.55, field));
  col = mix(col, uC.rgb, k3 * 0.65 * (1.0 - 0.6 * av));

  col *= 0.94 + 0.1 * fbm(p * 1.8 + 3.0);
  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.26 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.6;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
  /* ======================================================================
   * 19 · 脉络 PLEXUS（神经般弯曲连线 + 胞体光晕节点 + 节点/指针间歇传导信号脉冲）
   * ==================================================================== */

  const PLEXUS_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + `
vec2 nodePos(vec2 cid, float t) {
  vec2 h = hash22(cid * 1.37 + 3.1);
  vec2 h2 = hash22(cid * 2.11 + 7.3);
  return cid + 0.5 + 0.3 * vec2(sin(t * (0.2 + 0.26 * h.x) + h2.x * 6.2831),
                                cos(t * (0.18 + 0.24 * h.y) + h2.y * 6.2831));
}
/* 神经纤维般的弯曲连线：返回 (线覆盖, 基础辉光, 信号脉冲) */
vec3 linkLayer(vec2 pf, vec2 a, vec2 b, float maxD, float t, float fromMouse) {
  vec2 ba = b - a;
  float dl = length(ba);
  if (dl > maxD) return vec3(0.0);
  vec2 pa = pf - a;
  vec2 bn = ba / max(dl, 1e-4);
  vec2 perp = vec2(-bn.y, bn.x);
  float along = dot(pa, bn);
  float h = clamp(along / max(dl, 1e-4), 0.0, 1.0);
  float ex = max(0.0, max(-along, along - dl));
  float sd = hash21(a * 1.7 + b * 0.9 + 4.1);
  // 连线只有很轻的弯弧 + 极轻微的缓慢波动（弧度压得很低，纤维接近直线）
  float curve = (sd - 0.5) * 0.10 * dl * sin(3.14159 * h)
              + 0.004 * sin(h * 7.0 + t * 0.12 + sd * 6.0) * sin(3.14159 * h);
  float dd = length(vec2(dot(pa, perp) - curve, ex));
  float fade = 1.0 - smoothstep(maxD * 0.7, maxD, dl);
  float taper = 0.72 + 0.28 * sin(3.14159 * h);
  float cov = (1.0 - smoothstep(0.012 * taper, 0.046 * taper, dd)) * fade;
  float gl = exp(-dd * 11.0) * fade * 0.45;
  float prox = 1.0 - smoothstep(0.012, 0.085, dd);

  float pulse = 0.0;
  if (fromMouse > 0.5) {
    // 指针节点间歇释放信号：周期放慢到 3 秒一批，起落更柔和，不再突然闪一下
    float pt = t / 3.0;
    float slot = floor(pt);
    float frac = pt - slot;
    float gate = smoothstep(0.3, 0.75, hash21(vec2(slot * 1.3 + 7.7, sd * 5.0)));
    float prog = frac * 1.15 - 0.08;
    float band = exp(-(h - prog) * (h - prog) * 42.0);
    float burst = smoothstep(0.0, 0.16, frac) * (1.0 - smoothstep(0.68, 0.96, frac));
    pulse = band * burst * gate * prox * 0.9;
  } else {
    // 节点之间的自发脉冲：更慢、更宽、更暗
    float sp = 0.10 + sd * 0.13;
    float prog = fract(t * sp + sd * 7.0);
    float band = exp(-(h - prog) * (h - prog) * 46.0);
    pulse = band * smoothstep(0.0, 0.2, prog) * (1.0 - smoothstep(0.8, 1.0, prog)) * 0.55 * prox;
  }
  return vec3(cov, gl, pulse * fade);
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime;

  vec3 col = uDeep.rgb * (0.75 + 0.45 * smoothstep(0.75, -0.65, vUv.y));
  col += uC.rgb * 0.12 * exp(-dot(p, p) * 2.4);
  col += uA.rgb * 0.05 * smoothstep(0.35, 0.75, fbm(p * 1.3 + vec2(t * 0.02, 0.0)));

  // 背景细节：缓慢流动的云雾、拉长的纤维暗纹与细密星尘，让暗部更有层次
  float mist = fbm(p * 2.1 + vec2(-t * 0.014, t * 0.009) + 6.0);
  col += mix(uC.rgb, uA.rgb, 0.35) * 0.048 * smoothstep(0.42, 0.88, mist);
  float mist2 = fbm(p * 5.4 + vec2(t * 0.018, -t * 0.012) + 1.5);
  col += uC.rgb * 0.026 * smoothstep(0.55, 0.92, mist2);
  float weave = fbm(vec2(p.x * 9.0 + t * 0.01, p.y * 2.2));
  col += uA.rgb * 0.02 * smoothstep(0.56, 0.92, weave);
  vec2 dg = p * 46.0;
  vec2 did = floor(dg);
  vec2 df = fract(dg) - 0.5;
  float dh = hash21(did + 21.3);
  vec2 dpos = (vec2(hash21(did + 3.7), hash21(did + 8.9)) - 0.5) * 0.68;
  float dust = (1.0 - smoothstep(0.015, 0.075, length(df - dpos))) * step(0.84, dh)
             * (0.45 + 0.55 * sin(t * (0.7 + 1.4 * dh) + dh * 40.0));
  col += mix(uC.rgb, vec3(1.0), 0.35) * dust * 0.30;

  float cell = 0.2;
  vec2 ip = floor(p / cell);
  vec2 pf = p / cell;
  vec2 mf = m / cell;
  float maxD = 1.24;
  float nodeD = 9.0;
  float linkCov = 0.0;
  float linkGlow = 0.0;
  float pulseMax = 0.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cid = ip + vec2(float(i), float(j));
      vec2 an = nodePos(cid, t);
      nodeD = min(nodeD, length(pf - an) - 0.06);
      vec2 bh = nodePos(cid + vec2(1.0, 0.0), t);
      vec2 bv = nodePos(cid + vec2(0.0, 1.0), t);
      vec3 lh = linkLayer(pf, an, bh, maxD, t, 0.0);
      vec3 lv = linkLayer(pf, an, bv, maxD, t, 0.0);
      // 指针节点与周围节点相连，并从指针端发出信号
      vec3 lm = linkLayer(pf, mf, an, maxD * 0.95, t, 1.0);
      linkCov = max(linkCov, max(lh.x, max(lv.x, lm.x * 0.9)));
      linkGlow += lh.y + lv.y + lm.y * 0.9;
      pulseMax = max(pulseMax, max(lh.z, max(lv.z, lm.z)));
    }
  }
  linkGlow = min(linkGlow, 1.4);

  col += uC.rgb * linkGlow * 0.085 + uA.rgb * linkGlow * 0.055;
  col = mix(col, uA.rgb, clamp(linkCov * 0.55, 0.0, 0.68));
  // 传导中的信号：柔和的亮白脉冲，不再刺眼
  col += mix(uB.rgb, uC.rgb, 0.3) * pulseMax * 0.5;
  col = mix(col, uB.rgb, clamp(pulseMax * 0.5, 0.0, 0.46));

  // 节点：柔和胞体光晕
  float nodeCore = 1.0 - smoothstep(0.0, 0.02, nodeD);
  float nodeHalo = exp(-max(nodeD, 0.0) * 15.0) * 0.7;
  col += uC.rgb * nodeHalo * 0.48;
  col = mix(col, uB.rgb, nodeCore * 0.86);

  // 指针节点 + 缓慢的呼吸光晕（去掉原先每 1.9s 一次的高频蓄能闪烁）
  vec2 dm = p - m;
  float mCore = 1.0 - smoothstep(0.0, 0.028, length(dm));
  float mHalo = exp(-length(dm) * 20.0);
  col += uC.rgb * mHalo * 0.55;
  col = mix(col, uB.rgb, mCore * 0.92);
  float breathe = 0.5 + 0.5 * sin(t * 6.28318 / 3.4);
  col += uC.rgb * exp(-length(dm) * 10.0) * (0.08 + 0.12 * breathe);

  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.34 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.2;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 22 · 月相 LUNAR PHASE（深空巨月：左右拨月相，底部沉出画面）
   * ==================================================================== */

  const LUNAR_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform sampler2D uMoonTex;
` + NOISE + STARFIELD + `
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  float px = 1.0 / uRes.y;

  // 巨月：再放大一档（半径 0.66，竖向占约八成），中心沉到画面下缘之外，仍只露出约 60% 的直径
  float R = min(0.66, aspect * 0.70);
  float vis = 0.60;
  vec2 mc = vec2(0.0, -0.5 + (2.0 * vis - 1.0) * R);
  vec2 q = (p - mc) / R;
  float rr = length(q);

  // 鼠标左右 → 朔望相位（中间是满月，两侧盈亏）
  float mx = clamp(uMouse.x, 0.0, 1.0);
  float phi = (mx * 2.0 - 1.0) * 3.14159265;
  vec3 L = vec3(sin(phi), 0.0, cos(phi));

  // 深空底色 + 星野 + 淡淡星云
  vec3 col = uDeep.rgb * (0.85 + 0.55 * smoothstep(0.8, -0.5, vUv.y));
  col += uC.rgb * 0.045 * (0.4 + 0.6 * fbm(p * 1.7 + 4.0));
  col += starField(normalize(vec3(p, 1.35)), t, 0.11) * 0.95;

  // 球面法线
  float r2 = min(rr * rr, 1.0);
  float nz = sqrt(max(1.0 - r2, 0.0));
  vec3 n = vec3(q, nz);

  // 月面：直接采样 NASA LRO 真实月面反照率图（等距圆柱投影，近地面朝向观者）
  float lon = atan(n.x, n.z);
  float lat = asin(clamp(n.y, -1.0, 1.0));
  vec2 tuv = vec2(0.5 + lon / 6.2831853, 0.5 - lat / 3.14159265);
  vec3 tex = texture2D(uMoonTex, tuv).rgb;

  // 保留真实月海的明暗与辐射纹，只把色相染上当前配色
  float tl = dot(tex, vec3(0.299, 0.587, 0.114));
  float lum = clamp(tl * 1.10, 0.0, 1.0);
  vec3 tintCol = mix(vec3(1.0), uA.rgb, 0.58);
  vec3 surf = mix(tex * 1.04, vec3(lum) * tintCol * 1.05, 0.72) * 1.06;

  // 月相光照：受光半球 + 柔和晨昏线 + 球缘微暗
  float ndl = dot(n, L);
  float lit = smoothstep(-0.04, 0.10, ndl);
  float es = mix(0.10, 0.26, (1.0 - cos(phi)) * 0.5);    // 地球反照：越接近新月，暗面越可见
  vec3 earthLit = uC.rgb * es * (0.55 + 0.45 * nz);
  float limb = 0.80 + 0.20 * pow(nz, 0.5);
  vec3 litCol = surf * (1.04 + 0.10 * pow(max(ndl, 0.0), 2.0)) * limb;
  vec3 darkCol = surf * 0.42 * earthLit;

  // 外缘抗锯齿合成
  float inMoon = 1.0 - smoothstep(1.0 - px / R, 1.0 + px / R, rr);
  col = mix(col, darkCol + litCol * lit, inMoon);

  // 月晕：冷白柔光
  float halo = exp(-max(rr - 1.0, 0.0) * R * 15.0) * (1.0 - inMoon);
  col += mix(uA.rgb, uB.rgb, 0.5) * halo * 0.11;

  float vg = dot(vUv - 0.5, vUv - 0.5);
  col *= 1.0 - 0.3 * vg;
  col += grain(vUv * uRes) * 1.2;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 21 · 巨行星 GIANTS（上土星、下木星；两颗永远出画裁切，指针上下调占比、左右错位）
   * ==================================================================== */

  const GIANTS_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform sampler2D uSaturnTex;
uniform sampler2D uJupiterTex;
` + NOISE + STARFIELD + `
// 土星环径向密度（参照哈勃 2024 可见光真彩：C 环暗、B 环最亮、卡西尼缝、A 环、恩克缝）
float ringDensity(float rn) {
  float d = 0.0;
  d += 0.26 * smoothstep(1.12, 1.17, rn) * (1.0 - smoothstep(1.22, 1.27, rn));
  d += 0.24 * smoothstep(1.22, 1.28, rn) * (1.0 - smoothstep(1.40, 1.45, rn));
  d += 0.98 * smoothstep(1.42, 1.47, rn) * (1.0 - smoothstep(1.855, 1.90, rn));
  d -= 0.92 * smoothstep(1.85, 1.875, rn) * (1.0 - smoothstep(1.93, 1.955, rn));
  d += 0.76 * smoothstep(1.925, 1.965, rn) * (1.0 - smoothstep(2.235, 2.275, rn));
  d *= 1.0 - 0.86 * smoothstep(2.070, 2.086, rn) * (1.0 - smoothstep(2.102, 2.118, rn));
  d *= 1.0 - 0.50 * smoothstep(2.250, 2.262, rn) * (1.0 - smoothstep(2.274, 2.286, rn));
  // 外侧细细的 F 环
  d += 0.16 * smoothstep(2.315, 2.326, rn) * (1.0 - smoothstep(2.334, 2.344, rn));
  return clamp(d, 0.0, 1.0);
}
// 土星环一层：返回 rgb + alpha
vec4 saturnRing(vec2 qS, float rS, float kRing, float cRing, vec3 Ldir, float t) {
  float v = qS.y / kRing;
  float rm = length(vec2(qS.x, v));
  float rn = rm / rS;
  float dens = ringDensity(rn);
  if (dens < 0.0015 || rn > 2.36) return vec4(0.0);
  float th = atan(v, qS.x);
  // 环粒细密条纹：径向细环 + 环内团块明暗
  float tex = 0.56 + 0.44 * fbm(vec2(rn * 27.0 + 2.0, th * 2.0 - t * 0.016));
  float bandR = 0.74 + 0.26 * sin(rn * 104.0 + 2.6 * fbm(vec2(rn * 9.0, th * 1.5 + 2.0)));
  bandR *= 0.88 + 0.12 * sin(rn * 236.0 + th * 2.0);
  tex *= bandR;
  tex *= 0.84 + 0.32 * noise(vec2(rn * 50.0, th * 8.0 - t * 0.025));
  // 星球投在环上的影子
  vec3 P3 = vec3(qS.x, v * kRing, -v * cRing);
  float dsh = length(cross(P3, Ldir));
  float shadow = 1.0;
  if (dot(P3, Ldir) < 0.0) shadow = mix(0.12, 1.0, smoothstep(rS * 0.88, rS * 1.08, dsh));
  // 冰白色环粒，随配色略偏
  vec3 ice = vec3(0.82, 0.88, 0.94);
  vec3 rc = mix(mix(uA.rgb * 0.80, uC.rgb, 0.50), ice, 0.40) * (0.52 + 0.72 * tex);
  // 内侧 C 环偏暖暗，外侧 A/F 环略偏冷
  rc *= mix(vec3(0.78, 0.74, 0.68), vec3(1.0), smoothstep(1.20, 1.45, rn));
  rc = mix(rc, mix(rc, ice * 0.96, 0.40), smoothstep(1.90, 2.28, rn));
  // 靠观众一侧（下半）更亮：前向散射
  rc *= 0.84 + 0.22 * smoothstep(0.25, -0.25, qS.y / max(rS, 1e-4));
  rc *= shadow;
  float a = clamp(dens * (0.74 + 0.26 * tex), 0.0, 0.96);
  return vec4(rc, a);
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  float px = 1.0 / uRes.y;

  float mx = clamp(uMouse.x, 0.0, 1.0);
  float my = clamp(uMouse.y, 0.0, 1.0);

  // 上下占比：鼠标在上 → 土星份额大、木星小；鼠标在下反过来
  float shareS = clamp(mix(0.38, 0.62, smoothstep(0.0, 1.0, my)) + 0.008 * sin(t * 0.21), 0.36, 0.64);
  float shareJ = 1.0 - shareS;
  float gap = 0.05;
  // 裁切：中心落在画面边缘附近 x·R 处（x 为负表示中心已在画外）→ 只露出不足半个球面。
  // 五五开时 x ≈ -0.04：直径只露出约 48%、面积约 47%，但整颗星球比之前更大、弧面更宽。
  float xS = clamp(-0.04 + (shareS - 0.5) * 1.12, -0.16, 0.08);
  float xJ = clamp(-0.04 + (shareJ - 0.5) * 1.12, -0.16, 0.08);
  float rcap = aspect * 0.95;                 // 竖屏时限制半径，避免裁切过度
  float rS = min((shareS - gap * 0.5) / (1.0 + xS), rcap);
  float rJ = min((shareJ - gap * 0.5) / (1.0 + xJ), rcap);
  float yS =  0.5 - xS * rS + 0.004 * sin(t * 0.19);
  float yJ = -0.5 + xJ * rJ - 0.004 * sin(t * 0.17 + 1.0);
  // 左右错位：鼠标在左 → 土星偏左、木星偏右；鼠标在右 → 反过来
  float bias = (0.5 - mx) * 2.0;
  float biasAmt = 0.085 * aspect;
  vec2 cS = vec2(-bias * biasAmt + 0.014 * sin(t * 0.11), yS);
  vec2 cJ = vec2( bias * biasAmt + 0.014 * sin(t * 0.13 + 2.0), yJ);

  // 深空背景
  vec3 col = uDeep.rgb * (0.85 + 0.55 * smoothstep(0.8, -0.6, vUv.y));
  float neb = fbm(p * 1.5 + vec2(3.0, 1.0) + vec2(t * 0.008, 0.0));
  col += mix(uB.rgb, uC.rgb, 0.4) * 0.055 * pow(neb, 2.2);
  col += starField(normalize(vec3(p * 0.95, 1.25)), t, 0.125) * 1.05;

  vec3 Ldir = normalize(vec3(-0.45, 0.52, 0.72));
  float kRing = 0.34;
  float cRing = sqrt(1.0 - kRing * kRing);

  // ================= 土星 =================
  vec2 qS = p - cS;
  float dS = length(qS);
  vec4 rl = saturnRing(qS, rS, kRing, cRing, Ldir, t);
  // 1) 远侧环（上半，会被行星遮住）
  col = mix(col, rl.rgb, rl.a * step(0.0, qS.y));

  // 2) 行星球体：采样真实土星影像，保留光照与环影
  float sm = smoothstep(0.0, 2.6 * px, rS - dS);
  if (sm > 0.0) {
    vec2 qn = qS / max(rS, 1e-4);
    float nz = sqrt(max(1.0 - min(dot(qn, qn), 1.0), 0.0));
    vec3 n = vec3(qn, nz);
    float lat = n.y;
    float lon = atan(n.x, n.z);
    vec2 tuv = vec2(0.5 + lon / 6.2831853, 0.5 - lat / 3.14159265);
    vec3 tex = texture2D(uSaturnTex, tuv).rgb;
    float tl = dot(tex, vec3(0.299, 0.587, 0.114));
    vec3 surf = mix(tex * 1.08, vec3(tl) * mix(vec3(1.0), uA.rgb, 0.30) * 1.08, 0.16);
    surf *= 0.96 + 0.08 * fbm(vec2(lon * 8.0, lat * 28.0));
    float ndl = max(dot(n, Ldir), 0.0);
    float light = 0.12 + 0.98 * pow(ndl, 0.82);
    float limb = 0.50 + 0.50 * pow(nz, 0.48);
    vec3 sc = surf * light * limb;
    // 环投在球面上的影子（按环平面求交）
    vec3 Nring = vec3(0.0, cRing, kRing);
    float dn = dot(Ldir, Nring);
    float sP = -dot(vec3(qS.x, qS.y, nz * rS), Nring) / dn;
    if (sP > 0.0) {
      vec3 Pw = vec3(qS.x, qS.y, nz * rS) + Ldir * sP;
      float u = Pw.x;
      float vv = Pw.y * kRing - Pw.z * cRing;
      float rnc = length(vec2(u, vv)) / max(rS, 1e-4);
      float sh = ringDensity(rnc);
      sc *= 1.0 - 0.62 * sh * smoothstep(0.0, 0.25, sP);
    }
    sc += uC.rgb * pow(1.0 - nz, 3.2) * 0.12;
    col = mix(col, sc, sm);
  }

  // 3) 近侧环（下半，压在球体前面）
  col = mix(col, rl.rgb, rl.a * (1.0 - step(0.0, qS.y)));

  // ================= 木星 =================
  vec2 qJ = p - cJ;
  float dJ = length(qJ);
  float jm = smoothstep(0.0, 2.6 * px, rJ - dJ);
  if (jm > 0.0) {
    vec2 qn = qJ / max(rJ, 1e-4);
    float nz = sqrt(max(1.0 - min(dot(qn, qn), 1.0), 0.0));
    vec3 n = vec3(qn, nz);
    // 自转轴翻过来，让大红斑所在的南半球正对观者
    float lat = -asin(clamp(n.y, -1.0, 1.0));
    float lon = atan(n.x, n.z);
    vec2 tuv = vec2(0.5 + lon / 6.2831853, 0.5 - lat / 3.14159265);
    vec3 tex = texture2D(uJupiterTex, tuv).rgb;
    float tl = dot(tex, vec3(0.299, 0.587, 0.114));
    vec3 surf = mix(tex * 1.06, vec3(tl) * mix(vec3(1.0), uB.rgb, 0.30) * 1.06, 0.16);
    surf *= 0.96 + 0.08 * fbm(vec2(lon * 10.0, lat * 34.0));
    float ndl = max(dot(n, Ldir), 0.0);
    float light = 0.07 + 1.02 * pow(ndl, 0.86) + 0.04 * (1.0 - ndl);
    float limb = 0.48 + 0.52 * pow(nz, 0.50);
    vec3 jc = surf * light * limb;
    jc += mix(uC.rgb, vec3(0.60, 0.72, 0.88), 0.40) * pow(1.0 - nz, 3.0) * 0.12;
    col = mix(col, jc, jm);
  }

  // 大气柔光（只加在球体外侧）
  float glS = exp(-max(dS - rS, 0.0) * 42.0) * (1.0 - sm);
  col += mix(uA.rgb, uC.rgb, 0.5) * glS * 0.13;
  float glJ = exp(-max(dJ - rJ, 0.0) * 56.0) * (1.0 - jm);
  col += mix(uB.rgb, uC.rgb, 0.5) * glJ * 0.11;

  // 收尾
  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.24 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.15;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 20 · 黑洞 BLACK HOLE（实时施瓦西光线步进：吸积盘 + 引力透镜 + 光子环）
   *     指针 = 轨道相机：上下调俯仰（向下为俯视），左右调距离（左近右远）
   * ==================================================================== */

  const BLACKHOLE_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
` + NOISE + STARFIELD + `
vec3 bhAccel(vec3 p, float h2) {
  float r2 = max(dot(p, p), 1e-4);
  float r = sqrt(r2);
  return -1.5 * h2 * p / (r2 * r2 * r);
}
// 远处深空：底色 + 银河带 + 星野
vec3 bhSpace(vec3 d, float t) {
  vec3 col = uDeep.rgb * 1.15;
  vec3 bn = normalize(vec3(0.30, 0.84, -0.45));
  float band = exp(-pow(dot(d, bn), 2.0) * 14.0);
  float neb = fbm3(d.xy * 2.8 + d.z * 1.6 + vec2(t * 0.008, 3.0));
  col += mix(uC.rgb, uA.rgb, 0.5) * band * (0.25 + neb) * 0.12;
  col += mix(uDeep.rgb * 3.0, uB.rgb, 0.12) * 0.4 * band;
  col += starField(d, t, 0.115) * (0.85 + 0.5 * band);
  return col;
}
// 吸积盘一次穿越的发光（pc：盘面交点，rv：光线方向）
vec3 bhDisk(vec3 pc, vec3 rv, float t) {
  float rc = length(pc);
  float rr = clamp((rc - 2.7) / (10.6 - 2.7), 0.0, 1.0);
  // 差速旋转的盘面纹理（在盘面坐标里按开普勒角速度旋转采样，跨角连续）
  float rot = t * 1.45 / (rc * sqrt(max(rc, 0.5)));
  float twist = 0.85 * log(max(rc, 1.0));         // 对数螺旋：采样坐标随半径扭转，纹理被拉成旋臂细丝
  float ca = cos(rot + twist), sa = sin(rot + twist);
  vec2 q = vec2(ca * pc.x - sa * pc.z, sa * pc.x + ca * pc.z);
  float f1 = fbm(q * 4.4 + 3.7);
  float f2 = fbm(q * 9.4 + vec2(f1 * 3.2, rc * 2.2));
  float fil = smoothstep(0.20, 0.88, 0.40 * f2 + 0.60 * f1);   // 拉开明暗对比：清晰的亮丝与暗缝
  float rings = 0.80 + 0.20 * sin(rc * 8.6 + fil * 6.5) * (0.55 + 0.45 * sin(rc * 21.0 + 1.3));
  float micro = 0.92 + 0.08 * noise(q * 26.0 + 9.0);
  // 多普勒束射 + 引力红移
  vec3 tang = normalize(vec3(-pc.z, 0.0, pc.x));
  float beta = min(0.68, sqrt(0.5 / max(rc - 1.0, 0.7)));
  vec3 khat = -normalize(rv);
  float dop = 1.0 / (sqrt(1.0 - beta * beta) * (1.0 - dot(tang * beta, khat)));
  float gr = sqrt(max(0.08, 1.0 - 1.0 / max(rc, 1.2)));
  float shift = clamp(gr * dop, 0.3, 2.4);
  // 颜色：内圈白热 → 中段主色 → 外圈暗红；蓝移偏蓝白，红移偏橙红
  vec3 dcol = mix(uB.rgb, uA.rgb, smoothstep(0.03, 0.58, rr));
  dcol = mix(dcol, uA.rgb * vec3(0.55, 0.25, 0.18), smoothstep(0.62, 1.0, rr));
  dcol = mix(dcol, vec3(0.70, 0.82, 1.0), clamp((shift - 1.15) * 0.8, 0.0, 0.30));
  dcol = mix(dcol, uA.rgb * vec3(1.0, 0.5, 0.3), clamp((0.88 - shift) * 0.7, 0.0, 0.34));
  dcol = mix(dcol, mix(uB.rgb, vec3(1.0), 0.35), 0.22 * fil * (1.0 - smoothstep(0.0, 0.7, rr)));   // 内圈细丝白热
  float edge = smoothstep(2.6, 3.05, rc) * (1.0 - smoothstep(7.4, 10.6, rc));
  float inten = edge * (0.38 + 1.12 * fil * rings * micro) * pow(shift, 2.6) * (0.30 + 1.08 * (1.0 - rr) * (1.0 - rr));
  return dcol * inten;
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  float t = uTime;
  float px = 1.0 / uRes.y;

  // 指针 = 轨道相机：上下调俯仰（向下滑为正 → 俯视），左右调距离（左近右远）
  float mx = smoothstep(0.0, 1.0, uMouse.x);
  float my = smoothstep(0.0, 1.0, uMouse.y);
  float hh = clamp((my - 0.06) / 0.88, 0.0, 1.0);
  float elev = mix(1.31, 0.09, pow(hh, 0.5));
  float rcam = mix(15.0, 34.0, mx) * mix(1.38, 1.0, smoothstep(0.55, 1.25, aspect));
  float se = sin(elev), ce = cos(elev);
  vec3 camPos = vec3(0.0, rcam * se, rcam * ce);
  vec3 fwd = normalize(-camPos);
  vec3 right = vec3(1.0, 0.0, 0.0);
  vec3 up = vec3(0.0, ce, -se);
  float F = 1.6;
  vec3 rv = normalize(fwd * F + right * p.x + up * p.y);
  vec3 ro = camPos;

  float h2 = dot(cross(ro, rv), cross(ro, rv));
  vec3 acc = vec3(0.0);
  float captured = 0.0;
  float escaped = 0.0;
  float maxSteps = clamp(uRes.y * 0.078, 42.0, 86.0);
  vec3 prevP = ro;
  float prevY = ro.y;

  for (int i = 0; i < 90; i++) {
    if (float(i) >= maxSteps) break;
    float r2 = dot(ro, ro);
    float r = sqrt(r2);
    if (r < 1.025) { captured = 1.0; break; }
    if (r > 40.0 && dot(ro, rv) > 0.0) { escaped = 1.0; break; }
    float dt = clamp(0.085 * r, 0.04, 1.2);
    dt = min(dt, 0.14 + 0.28 * max(r - 1.0, 0.0));
    vec3 a1 = bhAccel(ro, h2);
    vec3 vh = rv + a1 * (0.5 * dt);
    vec3 pn = ro + vh * dt;
    // 穿过赤道盘面 → 叠加一次盘面发光（高阶像自然形成光子环）
    if (prevY * pn.y <= 0.0 && abs(pn.y - prevY) > 1e-5) {
      float f = clamp(prevY / (prevY - pn.y), 0.0, 1.0);
      vec3 pc = mix(prevP, pn, f);
      float rc = length(pc);
      if (rc > 2.55 && rc < 11.2) {
        acc += bhDisk(pc, normalize(rv), t);
      }
    }
    // 盘面附近的薄辉，给一点柔光晕
    float rd = length(pn.xz);
    float halo = exp(-pn.y * pn.y * 24.0) * smoothstep(2.2, 3.4, rd) * (1.0 - smoothstep(7.2, 10.6, rd));
    acc += uA.rgb * halo * 0.02 * dt * 12.0;
    vec3 a2 = bhAccel(pn, h2);
    rv = vh + a2 * (0.5 * dt);
    prevY = pn.y;
    prevP = pn;
    ro = pn;
  }
  if (dot(ro, ro) < 1.25) captured = 1.0;
  if (captured < 0.5 && escaped < 0.5) {
    // 步数耗尽：停在光子球附近的多半是被捕获的轨道
    if (dot(ro, ro) < 3.0) captured = 1.0;
    else escaped = 1.0;
  }

  vec3 col = acc;
  if (captured < 0.5) {
    col += bhSpace(normalize(rv), t);
  }
  // 色调映射
  col = 1.0 - exp(-col * 0.72);
  // 轻微冷调
  col = pow(max(col, 0.0), vec3(0.96));
  col += grain(vUv * uRes) * 1.1;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ======================================================================
   * 23 · 蓝星 BLUE PLANET（真实地球日面 / 夜灯 / 云层 + 大气散射）
   * ==================================================================== */

  const BLUE_MARBLE_FRAG = HEAD + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;
uniform sampler2D uEarthDayTex;
uniform sampler2D uEarthNightTex;
uniform sampler2D uEarthCloudsTex;
uniform float uSpin;
` + NOISE + STARFIELD + `
void main() {
  float t = uTime;
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec2 m = uMouse - 0.5;
  vec3 col = uDeep.rgb * (0.72 + 0.48 * smoothstep(0.9, -0.5, vUv.y));
  col += starField(normalize(vec3(p * 0.9, 1.3)), t, 0.12) * 0.95;

  // 指针向上（m.y 增大）地球缩小，向下放大；中心固定，纯粹的尺度变化
  float R = 0.68 - 0.18 * m.y;
  vec2 c = vec2(-0.13, -0.54);
  vec2 q = p - c;
  float d = length(q);
  float edge = smoothstep(0.0, 2.2 / uRes.y, R - d);
  vec3 Ldir = normalize(vec3(0.56, 0.44, 0.70));

  // 大气层外辉光
  float atm = exp(-max(d - R, 0.0) * 24.0) * (1.0 - edge);
  col += mix(uC.rgb, vec3(0.35, 0.68, 1.0), 0.55) * atm * 0.52;
  col += mix(uB.rgb, vec3(0.22, 0.48, 0.95), 0.45) * exp(-max(d - R, 0.0) * 7.0) * (1.0 - edge) * 0.11;

  if (edge > 0.0) {
    vec2 qn = q / R;
    float nz = sqrt(max(1.0 - min(dot(qn, qn), 1.0), 0.0));
    vec3 n = vec3(qn, nz);
    float lat = asin(clamp(n.y, -1.0, 1.0));
    // uSpin 由 JS 按指针水平位置积分累加：右为正（自西向东），左为负（自东向西），居中近乎停滞
    float lon = atan(n.x, n.z) - uSpin;
    vec2 tuv = vec2(0.5 + lon / 6.2831853, 0.5 - lat / 3.14159265);
    vec3 day = texture2D(uEarthDayTex, tuv).rgb;
    vec3 night = texture2D(uEarthNightTex, tuv).rgb;
    float cLon = lon - uSpin * 0.30 + 0.45;
    vec2 cuv = vec2(0.5 + cLon / 6.2831853, 0.5 - lat / 3.14159265);
    float clouds = texture2D(uEarthCloudsTex, cuv).r;
    float ndl = dot(n, Ldir);
    float dayLight = smoothstep(-0.16, 0.40, ndl);
    vec3 surf = day * (0.10 + 1.02 * pow(max(ndl, 0.0), 0.78));
    surf = mix(surf, mix(vec3(0.94, 0.97, 1.0), uC.rgb, 0.25) * (0.12 + 0.95 * max(ndl, 0.0)), clouds * 0.50 * dayLight);
    surf += night * (1.0 - dayLight) * 1.05;
    float ocean = smoothstep(0.06, 0.20, day.b - day.r) * (1.0 - clouds * 0.6);
    vec3 H = normalize(Ldir + vec3(0.0, 0.0, 1.0));
    surf += vec3(0.88, 0.94, 1.0) * pow(max(dot(n, H), 0.0), 34.0) * ocean * 0.42 * dayLight;
    float fres = pow(1.0 - nz, 3.2);
    surf += mix(vec3(0.30, 0.62, 1.0), uC.rgb, 0.35) * fres * (0.24 + 0.62 * dayLight);
    surf = mix(surf, surf * (0.85 + 0.30 * uA.rgb) + uB.rgb * 0.035, 0.16);
    col = mix(col, surf, edge);
  }
  vec2 vc = vUv - 0.5;
  col *= 1.0 - 0.18 * dot(vc, vc);
  col += grain(vUv * uRes) * 1.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ---------- 第 4 轮新增（24-26）：故障 / 点阵 / 浮膜 ---------- */

  const EXTRA_BASE = `
float inv(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }
float lineAt(float x, float w) { return 1.0 - smoothstep(0.0, w, abs(x)); }
float hash11(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453123); }
float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
vec2 hash22(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += amp * noise(p);
    p = m * p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return v;
}
float fbm3(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return v;
}
vec2 rot2(vec2 p, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 grain(vec2 pos) { return vec3((hash21(pos * 1.31 + vec2(0.7, 3.3)) - 0.5) * 0.014); }
`;

  /* 24 · 故障 GLITCH */
  const GLITCH_FRAG = HEAD + EXTRA_BASE + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;

vec3 baseArt(vec2 uv, float tt) {
  float asp = uRes.x / uRes.y;
  vec2 q = vec2((uv.x - 0.5) * asp, uv.y - 0.5);
  float w = fbm3(q * 2.2 + vec2(tt * 0.14, -tt * 0.10));
  float band = 0.5 + 0.5 * sin((q.y * 3.2 + w * 2.6 + q.x * 0.9) * 3.0 + tt * 0.55);
  vec3 c = mix(uDeep.rgb * 1.28, uA.rgb, smoothstep(0.10, 0.82, band));
  float b2 = 0.5 + 0.5 * sin(q.x * 4.2 - q.y * 2.6 + tt * 0.35 + w * 1.5);
  c = mix(c, uB.rgb, smoothstep(0.46, 0.94, b2) * 0.85);
  c += uC.rgb * 0.38 * pow(band, 6.0);
  c += uC.rgb * 0.20 * smoothstep(0.45, 0.495, abs(fract(q.y * 13.0 + 0.4 * sin(q.x * 3.0 + tt)) - 0.5));
  c *= 0.84 + 0.30 * w;
  return c;
}

void main() {
  float asp = uRes.x / uRes.y;
  float t = uTime;
  vec2 uv = vUv;

  // 间歇性爆发 + 偶发强脉冲
  float burstA = smoothstep(0.50, 0.92, sin(t * 0.85) * 0.5 + 0.5 + 0.14 * sin(t * 3.1));
  float burstB = step(0.80, hash11(floor(t * 5.0) + 2.0));
  float glitch = clamp(burstA + 0.65 * burstB, 0.0, 1.0);

  // 横向撕裂
  float rows = 26.0;
  float row = floor(uv.y * rows);
  float rowT = floor(t * 8.0);
  float hRow = hash21(vec2(row, rowT));
  float sliceOn = step(1.0 - 0.40 * glitch, hRow);
  float shift = (hash21(vec2(row + 7.3, rowT + 1.7)) - 0.5) * 0.22 * glitch * sliceOn;
  float bandId = floor(uv.y * 6.0 + sin(t * 0.7));
  float bandH = hash21(vec2(bandId, floor(t * 4.0)));
  float bandShift = (bandH - 0.5) * 0.09 * glitch * step(0.62, bandH);
  float nearM = exp(-pow((uv.y - uMouse.y) * 12.0, 2.0));
  shift += (hash21(vec2(row + 3.3, rowT + 5.1)) - 0.5) * 0.55 * nearM * (0.22 + 0.55 * uForce + 0.25 * glitch);

  vec2 suv = uv + vec2(shift + bandShift, 0.0);
  suv.x = fract(suv.x + 1.0);

  // RGB 通道错位
  float ca = 0.004 + 0.020 * glitch + 0.024 * nearM * (0.4 + uForce);
  vec2 dir = vec2(1.0, 0.14);
  vec3 col;
  col.r = baseArt(clamp(suv + dir * ca, 0.001, 0.999), t).r;
  col.g = baseArt(clamp(suv, 0.001, 0.999), t).g;
  col.b = baseArt(clamp(suv - dir * ca, 0.001, 0.999), t).b;

  // 色块噪点
  vec2 blk = vec2(floor(uv.x * 9.0), floor(uv.y * 13.0));
  float bh = hash21(blk + floor(t * 6.0) * 1.3);
  float blockM = step(0.955, bh) * (0.35 + 0.65 * glitch);
  vec3 blockCol = mix(uA.rgb, uB.rgb, hash21(blk + 2.2));
  col = mix(col, blockCol, blockM * 0.55);

  // 竖向坏列
  float colX = floor(uv.x * 140.0);
  float colOn = step(0.985, hash11(colX * 2.7 + floor(t * 9.0) * 3.1));
  col = mix(col, uC.rgb * 0.85, colOn * 0.55 * (0.35 + 0.65 * glitch));

  // 滚动跟踪条
  float trackY = fract(t * 0.11 + 0.1);
  float bandD = abs(fract(uv.y - trackY + 0.5) - 0.5);
  float trackM = exp(-pow(bandD / 0.032, 2.0));
  float snow = hash21(vec2(floor(uv.y * 320.0), floor(uv.x * 64.0 + t * 40.0)));
  col += vec3(snow) * trackM * 0.30;
  col = mix(col, vec3(0.72 + 0.28 * snow), trackM * 0.10);

  // 扫描线 / 静电 / 噪线
  col *= 0.92 + 0.08 * sin(uv.y * uRes.y * 1.1 + t * 8.0);
  float st = hash21(vec2(floor(uv.x * 300.0), floor(uv.y * 170.0 + t * 60.0)));
  col += (st - 0.5) * 0.09;
  float lineId = floor(uv.y * 74.0);
  float lineT = floor(t * 12.0);
  float lineH = hash11(lineId * 1.7 + lineT * 3.1);
  float nline = exp(-pow((fract(uv.y * 74.0) - 0.5) / 0.07, 2.0)) * step(0.78, lineH);
  col += uC.rgb * nline * (0.10 + 0.22 * glitch);

  // 边缘暗角与胶片颗粒
  col *= 1.0 - 0.32 * dot(vUv - 0.5, vUv - 0.5);
  col += grain(vUv * uRes);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* 25 · 点阵 LED MATRIX */
  const MATRIX_FRAG = HEAD + EXTRA_BASE + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;

void main() {
  float asp = uRes.x / uRes.y;
  float t = uTime;
  vec2 uv = vUv;
  float cols = 48.0;
  float rows = floor(cols / max(asp, 0.35) + 0.5);
  vec2 g = vec2(uv.x * cols, uv.y * rows);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float cellY = (id.y + 0.5) / rows;
  float cellX = (id.x + 0.5) / cols;
  vec2 p = vec2((cellX - 0.5) * asp, cellY - 0.5);
  vec2 mp = vec2((uMouse.x - 0.5) * asp, uMouse.y - 0.5);

  // 流动波纹 + 指针涟漪
  float w1 = sin(p.x * 5.5 + t * 1.3 + sin(p.y * 6.5 - t * 0.9) * 1.6);
  float w2 = sin(length(p - vec2(0.0, 0.02)) * 15.0 - t * 2.4);
  float w3 = sin(p.y * 9.0 - t * 1.7 + p.x * 2.0);
  float w4 = sin(p.x * 11.0 + p.y * 3.0 - t * 2.9);
  float v = 0.5 + 0.5 * (0.38 * w1 + 0.26 * w2 + 0.20 * w3 + 0.16 * w4);
  v = smoothstep(0.42, 0.66, v) * 0.85 + 0.15 * smoothstep(0.30, 0.80, 0.5 + 0.5 * w2);

  float dm = length(p - mp);
  v += 0.55 * exp(-pow((dm - 0.085) * 9.0, 2.0));
  v += 0.28 * exp(-dm * dm * 9.0);
  v = clamp(v, 0.0, 1.2);

  float scanY = fract(t * 0.12);
  float scan = exp(-pow((cellY - scanY) * 9.0, 2.0));

  // LED 灯珠
  float fd = length(f);
  float r0 = 0.305;
  float dotMask = inv(r0 - 0.070, r0 + 0.022, fd);
  float lit = smoothstep(0.16, 0.34, v);
  vec3 lc = mix(uB.rgb, uA.rgb, smoothstep(0.14, 0.56, v));
  lc = mix(lc, uC.rgb, smoothstep(0.72, 1.04, v));
  lc *= 0.72 + 0.55 * smoothstep(0.16, 0.82, v);
  lc *= 0.92 + 0.08 * sin(t * 6.0 + hash21(id + 1.3) * 30.0);

  float halo = exp(-pow(fd / 0.42, 2.0));
  vec3 bg = uDeep.rgb * (0.88 + 0.12 * sin(cellY * 28.0 - t * 2.0));
  bg += uB.rgb * 0.10 * inv(0.30, 0.42, fd);
  // 未点亮的灯珠留一点暗底，显出点阵网格
  bg += mix(uB.rgb, uDeep.rgb, 0.50) * dotMask * (0.16 + 0.07 * hash21(id + 4.7)) * (1.0 - lit);

  vec3 col = bg + lc * (dotMask * lit + halo * lit * 0.22) * (0.82 + 0.42 * scan);
  col += uA.rgb * 0.05 * exp(-dot(p, p) * 3.0);
  col += uC.rgb * 0.10 * exp(-pow((uv.y - fract(t * 0.11 + 0.4)) * 34.0, 2.0));

  col *= 1.0 - 0.32 * dot(vUv - 0.5, vUv - 0.5);
  col += grain(vUv * uRes);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* 26 · 浮膜 SOAP FILM */
  const SOAP_FILM_FRAG = HEAD + EXTRA_BASE + `
uniform vec4 uDeep;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uC;

void main() {
  float asp = uRes.x / uRes.y;
  float t = uTime;
  vec2 uv = vUv;
  vec2 q = vec2((uv.x - 0.5) * asp, uv.y - 0.5);
  vec2 mp = vec2((uMouse.x - 0.5) * asp, uMouse.y - 0.5);

  // 缓慢流动的膜厚场
  vec2 fl1 = vec2(fbm(q * 1.7 + vec2(0.0, t * 0.055)), fbm(q * 1.7 + vec2(5.2, -t * 0.045)));
  vec2 fl2 = vec2(fbm(q * 2.9 - vec2(t * 0.04, 1.3) + fl1 * 1.35), fbm(q * 2.9 + vec2(2.7, t * 0.03) + fl1 * 1.35));
  float th = fbm(q * 1.5 + fl1 * 1.25 + vec2(0.0, t * 0.03));
  th += 0.42 * fbm(q * 3.6 + fl2 * 1.05 + vec2(t * 0.05, 0.0));

  // 指尖轻触：一圈厚度涟漪（幅度不变，只收小影响半径）
  vec2 dv = q - mp;
  float dm = length(dv);
  th += 0.16 * exp(-dm * dm * 42.0) * cos(dm * 30.0 - t * 1.4);

  // 归一化到膜厚值（0 附近是黑膜/破洞）
  float fth = th * 1.55 - 0.24;
  float holes = smoothstep(0.20, 0.05, fth);

  // 薄膜干涉：R/G/B 三个波长的相位差
  vec3 phase = 6.2831853 * 0.62 * fth / vec3(0.640, 0.545, 0.465);
  vec3 irid = 0.5 + 0.5 * cos(phase);
  irid = mix(irid, vec3(luma(irid)), 0.30);
  irid = pow(irid, vec3(0.90));

  // 受配色调制
  vec3 tint = mix(uA.rgb, uC.rgb, smoothstep(0.10, 0.90, irid.g));
  tint = mix(tint, uB.rgb, 0.40 * (1.0 - smoothstep(0.0, 0.55, irid.r)));
  vec3 film = irid * (0.62 + 0.36 * tint);
  film = mix(film, vec3(0.92), 0.10);

  // 流纹高光与干涉细纹
  float sheen = pow(0.5 + 0.5 * cos(6.2831853 * fth * 0.62 + 1.7), 5.0);
  film += mix(uC.rgb, vec3(1.0), 0.5) * sheen * 0.26;
  float fringe = pow(0.5 + 0.5 * cos(6.2831853 * fth * 2.4 + 0.6), 14.0);
  film += mix(uC.rgb, vec3(1.0), 0.55) * fringe * 0.16;

  vec3 col = uDeep.rgb * 0.62 + film * 0.78;
  col = mix(col, uDeep.rgb * 0.26, holes * 0.94);

  // 皂膜边框
  float ex = min(uv.x, 1.0 - uv.x) * asp;
  float ey = min(uv.y, 1.0 - uv.y);
  float ed = min(ex, ey);
  float mask = smoothstep(0.012, 0.060, ed);
  float rim = exp(-pow((ed - 0.034) / 0.013, 2.0));
  col = col * mask + uDeep.rgb * 0.22 * (1.0 - mask);
  col += mix(uB.rgb, uC.rgb, 0.6) * rim * 0.45;

  col *= 1.0 - 0.26 * dot(vUv - 0.5, vUv - 0.5);
  col += grain(vUv * uRes);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  /* ---------- 场景定义 ---------- */

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

  var SCENES = [
    {
      id: 'aurora',
      name: '极光',
      en: 'AURORA',
      desc: '夜幕下光幕轻摆，星子悬在湖面之上，极光随指尖的搅动呼吸般明灭。',
      tags: ['极地', '幕布', '星野'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '极夜', accent: '#45eba5', colors: ['#020711', '#2fe08c', '#27a7e8', '#c8ffe4'] },
        { name: '紫岚', accent: '#ff7fd0', colors: ['#06041a', '#ff5fbf', '#3ce6b0', '#ffe6ff'] },
        { name: '冰岚', accent: '#66d9ff', colors: ['#020a16', '#3fd8ff', '#5f7dff', '#e4f7ff'] },
        { name: '绯夜', accent: '#ff7d6e', colors: ['#0a0410', '#ff4f6d', '#ff9a5c', '#ffe2cf'] }
      ],
      fragment: AURORA_FRAG,
      step: function (e) {
        e.set('uBass', clamp01(0.14 + 0.05 * Math.sin(e.time * 0.27) + 0.55 * e.force));
      }
    },
    {
      id: 'nebula',
      name: '星云',
      en: 'NEBULA',
      desc: '气体与尘埃在引力里缓慢翻涌，紫与粉的光晕深处藏着刚刚诞生的星。',
      tags: ['深空', '流体', '星尘'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '紫星云', accent: '#b18cff', colors: ['#05030f', '#5b2be0', '#e03a8a', '#3ab7ff'] },
        { name: '猎户座', accent: '#8fa8ff', colors: ['#04060f', '#2f5fd0', '#c93a6e', '#ffd9a0'] },
        { name: '玫瑰', accent: '#ff7aa2', colors: ['#0b0309', '#c81e5c', '#ff6f91', '#ffe0ea'] },
        { name: '翡翠', accent: '#4fe0b4', colors: ['#020a09', '#0e7d66', '#2fd6a4', '#ffe6a0'] },
        { name: '马头', accent: '#ff7a4d', colors: ['#07030a', '#6a1b2e', '#e04a2e', '#ffc78a'] }
      ],
      fragment: NEBULA_FRAG
    },
    {
      id: 'moon',
      name: '月夜',
      en: 'MOON',
      desc: '月轮悬于薄云与水雾之上，远山沉睡，涟漪把碎银一层层推近岸边。',
      tags: ['夜色', '倒影', '涟漪'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '霜月', accent: '#8fb4ff', colors: ['#040918', '#3f6fe0', '#7fa8ff', '#fff3d6'] },
        { name: '赤月', accent: '#ff7a5c', colors: ['#0d0406', '#d8462e', '#ff7d55', '#ffe2c4'] },
        { name: '鎏金', accent: '#ffc56b', colors: ['#070a14', '#d99442', '#ffcc7a', '#fff7e4'] },
        { name: '青瓷', accent: '#66d8c4', colors: ['#03100f', '#2aa898', '#8fe0d0', '#f2fffa'] },
        { name: '樱夜', accent: '#ff8fbb', colors: ['#0c0616', '#c050a8', '#ff9dc0', '#fff0f6'] }
      ],
      fragment: MOON_FRAG,
      particles: 'moon',
      step: function (e) {
        e.set('uBass', clamp01(0.12 + 0.05 * Math.sin(e.time * 0.3) + 0.5 * e.force));
        e.set('uDrops', e.drops);
      }
    },
    {
      id: 'lava',
      name: '熔岩',
      en: 'LAVA',
      desc: '黑色玄武岩壳被缓慢撕裂，裂隙之下是流动的橙金色岩浆与心跳般的脉动。',
      tags: ['地心', '裂隙', '热浪'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '熔金', accent: '#ff8a3d', colors: ['#0d0504', '#ff4d00', '#ffd24a', '#3a1208'] },
        { name: '蓝焰', accent: '#5fc8ff', colors: ['#03060d', '#1f7dff', '#9ff0ff', '#0e1a2c'] },
        { name: '碧焰', accent: '#4fe08e', colors: ['#040a06', '#19c26b', '#e8ff8a', '#0e2016'] },
        { name: '血珀', accent: '#ff5a3d', colors: ['#0c0303', '#e02a1e', '#ff9a3c', '#33100e'] }
      ],
      fragment: LAVA_FRAG
    },
    {
      id: 'ocean',
      name: '深海',
      en: 'OCEAN',
      desc: '光从水面碎成摇曳的焦散落在渐深的蓝里，丁达尔光柱穿过悬浮的微尘。',
      tags: ['水下', '焦散', '光柱'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '深海', accent: '#4fd6e8', colors: ['#01101f', '#0a4a6b', '#1686a8', '#c8fbff'] },
        { name: '碧湾', accent: '#4fe0cc', colors: ['#02201d', '#0a7d78', '#27c8b0', '#e8fff6'] },
        { name: '暮紫', accent: '#8f9bff', colors: ['#080a24', '#2a2f80', '#6a78e0', '#ffdff0'] },
        { name: '珊瑚', accent: '#ff9a55', colors: ['#140806', '#5a2414', '#c25a2a', '#ffe2a8'] },
        { name: '翡翠湖', accent: '#3fd090', colors: ['#02140e', '#0a4a30', '#1f9a6a', '#dcffe8'] }
      ],
      fragment: OCEAN_FRAG
    },
    {
      id: 'ripple',
      name: '波纹',
      en: 'RIPPLE',
      desc: '泳池般清透的水面，水珠定时坠落，焦散光网与涟漪一圈圈交叠，叶子随波漂移。',
      tags: ['水波', '焦散', '落珠'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '清池', accent: '#6fe0ef', colors: ['#072c3d', '#17657f', '#4fb4cb', '#f0fdff'] },
        { name: '碧湾', accent: '#5fe6d0', colors: ['#04302c', '#0e7a72', '#3fc9b8', '#e8fff6'] },
        { name: '暮泳', accent: '#f08ac0', colors: ['#1b1030', '#5a2f7a', '#c06aa8', '#ffe0e8'] },
        { name: '粉湖', accent: '#ff8fb0', colors: ['#3a0d22', '#8a2350', '#e06a90', '#fff0f4'] },
        { name: '月池', accent: '#7f9cff', colors: ['#050a24', '#1a2a7a', '#3a5ad8', '#dfeeff'] }
      ],
      fragment: RIPPLE_FRAG,
      particles: 'ripple',
      step: function (e) {
        e.set('uBass', clamp01(0.12 + 0.05 * Math.sin(e.time * 0.3) + 0.5 * e.force));
        e.set('uDrops', e.drops);
        e.set('uLeaves', e.leaves);
      }
    },
    {
      id: 'silk',
      name: '丝绸',
      en: 'SILK',
      desc: '层层叠叠的绸面在暗处翻折，金属光泽随褶皱滑动，鼠标轻搅便漾开一片。',
      tags: ['绸缎', '褶皱', '流动'],
      colors: ['uDeep', 'uC1', 'uC2', 'uC3', 'uC4'],
      palettes: [
        { name: '暮金', accent: '#f0c07a', colors: ['#1a0b10', '#6b2a24', '#d98a3a', '#e2555f', '#ffd9a0'] },
        { name: '青金', accent: '#58c7e0', colors: ['#04171e', '#0d5563', '#b97a2c', '#df6a8b', '#58b7d8'] },
        { name: '霜蓝', accent: '#9fc4f0', colors: ['#081426', '#1f3c6e', '#4b7bb5', '#8fb6e8', '#d8ecff'] },
        { name: '松绿', accent: '#9fe0a8', colors: ['#06170f', '#15553a', '#a38b2c', '#d96f5a', '#a8e6b0'] },
        { name: '紫夜', accent: '#c48aff', colors: ['#120a24', '#3a2470', '#a35cff', '#ff5fa2', '#ffe1a8'] }
      ],
      fragment: SILK_FRAG,
      step: function (e) {
        e.set('uBass', 0);
        e.set('uHigh', 0.35 + 0.45 * e.force);
        e.set('uPointer', [e.px, e.py, e.force, 0]);
        e.set('uPull', [e.pullX, e.pullY]);
      }
    },
    {
      id: 'fog',
      name: '烟雾',
      en: 'FOG',
      desc: '浓淡不一的雾团自下而上缓慢升腾，浮尘在光里明灭，像尚未显影的画面。',
      tags: ['雾气', '噪波', '浮尘'],
      colors: ['uDeep', 'uFog'],
      palettes: [
        { name: '夜雾', accent: '#8b9cff', colors: ['#050814', '#6b7cf0'] },
        { name: '晨霭', accent: '#b8cce0', colors: ['#0c121c', '#9fb4cc'] },
        { name: '松岚', accent: '#5fe0b0', colors: ['#03110d', '#3fbf94'] },
        { name: '暮霭', accent: '#e08ab8', colors: ['#140a16', '#c06a9a'] },
        { name: '赤岚', accent: '#e09a66', colors: ['#140a06', '#c07a4a'] }
      ],
      fragment: FOG_FRAG,
      step: function (e) {
        e.set('uBass', clamp01(0.12 + 0.05 * Math.sin(e.time * 0.27) + 0.55 * e.force));
      }
    },
    {
      id: 'bokeh',
      name: '浮光',
      en: 'BOKEH',
      desc: '失焦的光斑在暗场里缓缓浮沉，像夏夜隔着泪眼看去的远处灯火。',
      tags: ['光斑', '散景', '梦幻'],
      colors: ['uDeep', 'uA', 'uB', 'uC', 'uD'],
      palettes: [
        { name: '夏夜', accent: '#ffbe7a', colors: ['#07060f', '#ff9a5c', '#ff5c8a', '#5ca8ff', '#ffd76a'] },
        { name: '霓虹', accent: '#ff5fc0', colors: ['#07051a', '#ff3fa4', '#00e0ff', '#b06bff', '#ffe14d'] },
        { name: '萤火', accent: '#c8f06a', colors: ['#04100a', '#d4ff6a', '#5fe6a8', '#ffd166', '#8fd8ff'] },
        { name: '蓝调', accent: '#7ab8ff', colors: ['#040a18', '#5aa8ff', '#8f7aff', '#4fd6e8', '#ffd9a0'] },
        { name: '樱雾', accent: '#ff9fbe', colors: ['#120812', '#ff9ab8', '#ff6a8a', '#c9a0ff', '#ffe0c8'] }
      ],
      fragment: BOKEH_FRAG
    },
    {
      id: 'kaleido',
      name: '万花筒',
      en: 'KALEIDO',
      desc: '六重镜像把流动的色彩折叠成不断旋转的宝石花纹，每一次呼吸都换一颗。',
      tags: ['对称', '镜像', '宝石'],
      colors: ['uDeep', 'uA', 'uB', 'uC', 'uD'],
      palettes: [
        { name: '红宝', accent: '#ffd166', colors: ['#08031a', '#ff2f7e', '#2ee6ff', '#ffd166', '#ffe9c4'] },
        { name: '祖母绿', accent: '#4fe0a8', colors: ['#02120d', '#12b886', '#8fe388', '#ffd166', '#f4ffe0'] },
        { name: '紫水晶', accent: '#b48aff', colors: ['#0a0420', '#8a5cff', '#ff6ad5', '#ffe1a8', '#f3e9ff'] },
        { name: '蓝宝石', accent: '#5fa0ff', colors: ['#020a1e', '#2f6bff', '#2ee6ff', '#9ff0ff', '#eaf6ff'] },
        { name: '琥珀', accent: '#ffb066', colors: ['#140606', '#ff6a3d', '#ffb347', '#ffe9a8', '#fff6e6'] }
      ],
      fragment: KALEIDO_FRAG
    },
    {
      id: 'ink',
      name: '水墨',
      en: 'INK',
      desc: '宣纸为底、朱印落款，墨在水中缓缓晕成游丝；轻移鼠标搅起涡流，按住拖拽便落笔成迹。',
      tags: ['水中墨', '宣纸', '朱印'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '宣纸', accent: '#e0704f', light: true, colors: ['#ece5d6', '#16181c', '#8d8a84', '#b63a2b'] },
        { name: '绢本', accent: '#c86a3a', light: true, colors: ['#e6d6b8', '#2a1c10', '#a08862', '#9c3a22'] },
        { name: '青花', accent: '#4f86c6', light: true, colors: ['#eef1f4', '#122a4a', '#8aa0b8', '#b63a2b'] },
        { name: '松烟', accent: '#4f9a8a', light: true, colors: ['#e4e8de', '#14241c', '#7d9488', '#b5452e'] },
        { name: '夜宣', accent: '#e8704f', light: false, colors: ['#15171c', '#f0ede4', '#8b8e96', '#e0533a'] }
      ],
      fragment: INK_FRAG,
      sim: 'ink',
      simFragment: INK_SIM_FRAG
    },
    {
      id: 'latent',
      name: '隐现·噪点',
      en: 'LATENT DITHER',
      desc: '六色网格在暗场里缓慢游移，光带化作噪点扫过画面，像信号在深处忽明忽暗。',
      tags: ['像素', '抖动', '噪点'],
      colors: ['uBg', 'uBack', 'uFront', 'uC0', 'uC1', 'uC2', 'uC3', 'uC4', 'uC5'],
      palettes: [
        { name: '夜航', accent: '#7c8cff', colors: ['#050817', '#0e1740', '#4f6bff', '#2f46c8', '#7a5cff', '#18a6c9', '#e070f0', '#f59e0b', '#f472b6'] },
        { name: '极光', accent: '#4fe0c0', colors: ['#030a12', '#0a2230', '#4fe0c0', '#1fb58a', '#2f8fd0', '#6a5fe0', '#d85fa8', '#e0b84a', '#35c8c0'] },
        { name: '落日', accent: '#ff8a5c', colors: ['#0b0612', '#2a1228', '#ff8a5c', '#ff7a4a', '#e0457a', '#a85ce0', '#4f6fe0', '#ffc85a', '#ff5a6a'] },
        { name: '苔原', accent: '#6fe0a8', colors: ['#04100c', '#0c2a1e', '#7fe0a0', '#3fb87a', '#8fd45a', '#2f8f8a', '#e0b84a', '#5a9fe0', '#d86a5a'] },
        { name: '蓝晒', accent: '#7fb8ff', colors: ['#030918', '#0a1a3a', '#8fc4ff', '#3a6fe0', '#5fa0ff', '#2f8fd8', '#8f7aff', '#4fd0e0', '#c8dcff'] }
      ],
      fragment: LATENT_FRAG,
      step: function (e) {
        const t = e.time;
        e.set('uTime', t * 0.16);
        e.set('uMeshTime', t * 0.4);
        e.set('uMeshZoom', 1.03);
        e.set('uDistortion', 0.95);
        e.set('uSwirl', 0.2);
        e.set('uSat', 1.1);
        e.set('uBri', 1.0);
        e.set('uPx', 2.4);
        e.set('uSmooth', 0);
        e.set('uScale', e.ratio);
        e.set('uGrainZoom', 1.02);
        e.set('uOpacity', 0.62);
        e.set('uOver', 0.35);
      }
    },
    {
      id: 'latentsoft',
      name: '隐现·柔光',
      en: 'LATENT SOFT',
      desc: '同一张六色网格换上柔光，噪点退场，只剩呼吸般的明暗起伏。',
      tags: ['柔光', '渐变', '网格'],
      colors: ['uBg', 'uBack', 'uFront', 'uC0', 'uC1', 'uC2', 'uC3', 'uC4', 'uC5'],
      palettes: [
        { name: '柔粉', accent: '#c49bff', colors: ['#0a0618', '#1a1038', '#ff7ac8', '#6d5dfc', '#b06bff', '#ff5c8a', '#f59e0b', '#22c8c8', '#3b6bff'] },
        { name: '晨光', accent: '#ffc9a0', colors: ['#0a0c18', '#1a2040', '#ffd9c0', '#ff9e8a', '#ffc46b', '#ffe6a8', '#9fd8e8', '#c8a8f0', '#ff8fb8'] },
        { name: '青柠', accent: '#7fe6d0', colors: ['#04120f', '#0c2a2c', '#9fffe0', '#3fd8b0', '#5fc8ff', '#a8f08a', '#ffe08a', '#3f8fe0', '#ff9f7a'] },
        { name: '珊瑚', accent: '#ff9a8a', colors: ['#10070c', '#2a1220', '#ffb0a0', '#ff6f6a', '#ffa24a', '#ffd08a', '#e05a9a', '#8a6fe0', '#4fb8d8'] }
      ],
      fragment: LATENT_FRAG,
      step: function (e) {
        const t = e.time;
        e.set('uTime', t * 0.14);
        e.set('uMeshTime', t * 0.34);
        e.set('uMeshZoom', 1.035);
        e.set('uDistortion', 0.9);
        e.set('uSwirl', 0.15);
        e.set('uSat', 1.12);
        e.set('uBri', 1.0);
        e.set('uPx', 2.4);
        e.set('uSmooth', 1);
        e.set('uScale', e.ratio);
        e.set('uGrainZoom', 1.03);
        e.set('uOpacity', 0.72);
        e.set('uOver', 0.28);
      }
    },
    {
      id: 'papercut',
      name: '樱',
      en: 'SAKURA',
      desc: '暖色落日衬着三层纸雕山峦，粉色樱瓣各自乘风、不紧不慢地斜斜飘落。',
      tags: ['纸雕', '樱花', '落日'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '晚霞', accent: '#ffb27a', colors: ['#1d0f2e', '#2e1236', '#ffd9a0', '#ff8a5c'] },
        { name: '晨曦', accent: '#ffab9a', colors: ['#14224a', '#2a3a68', '#ffe3c8', '#ff8f7e'] },
        { name: '青岚', accent: '#6fe0c4', colors: ['#071a1c', '#123c3a', '#dcfff3', '#5fd6b4'] },
        { name: '紫夜', accent: '#d09aff', colors: ['#0f0a24', '#2a1b52', '#ffe6f0', '#c98bff'] }
      ],
      fragment: PAPER_CUT_FRAG
    },
    {
      id: 'contour',
      name: '等高线',
      en: 'CONTOUR',
      desc: '一整幅缓缓流动的地形图，细灰线密密铺开；鼠标停在哪里，那里便隆起成最高峰。',
      tags: ['等高线', '地形图', '极简'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '白纸', accent: '#5f8fa8', light: true, colors: ['#f7f6f3', '#141619', '#8f959b', '#ecebe6'] },
        { name: '墨黑', accent: '#d8dde3', light: false, colors: ['#07090b', '#f4f3ef', '#484d54', '#111417'] },
        { name: '米黄', accent: '#b08a52', light: true, colors: ['#f2e9d8', '#2a2018', '#a3947c', '#e6d9bf'] },
        { name: '蓝图', accent: '#6fb0e8', light: false, colors: ['#0d2742', '#dbeaff', '#5f8fc4', '#123a5c'] }
      ],
      fragment: CONTOUR_FRAG
    },
    {
      id: 'opart',
      name: '欧普',
      en: 'OP ART',
      desc: '黑白条纹忽粗忽细、游走扭曲，时而竖直、时而横流，像一幅会呼吸的视错觉。',
      tags: ['视错觉', '条纹', '黑白'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '黑白', accent: '#f2efe6', light: true, colors: ['#f2f1ec', '#111214', '#c9c8c2', '#e6e4dd'] },
        { name: '朱砂', accent: '#e0785a', light: true, colors: ['#f5e8d7', '#2a0f0c', '#d9a08c', '#efe0cc'] },
        { name: '靛蓝', accent: '#6f9fe0', light: true, colors: ['#e9f0f7', '#0c1a33', '#9fb7d6', '#dbe6f2'] },
        { name: '苔绿', accent: '#8fbf6a', light: true, colors: ['#eef2e2', '#14200f', '#a9bf8f', '#dfe8cf'] }
      ],
      fragment: OPART_FRAG
    },
    {
      id: 'field',
      name: '磁场',
      en: 'FIELD',
      desc: '一枚炽亮的磁极居中，磁感线成圆族向外铺开；指针是另一枚更小、更弱的磁极，两团磁力线自然融成一体。',
      tags: ['磁场', '磁力线', '脉冲'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '冷青', accent: '#62d8ff', colors: ['#05060e', '#4fd2ff', '#eaffff', '#ff8a5c'] },
        { name: '紫电', accent: '#b18cff', colors: ['#0a0616', '#b18cff', '#f3eaff', '#ff5fa2'] },
        { name: '熔金', accent: '#ffb85c', colors: ['#0e0703', '#ffb347', '#fff3d6', '#ff5a3c'] },
        { name: '翡翠', accent: '#4fe0b0', colors: ['#03110d', '#3fe0a8', '#eafff6', '#ffd166'] }
      ],
      fragment: FIELD_FRAG
    },
    {
      id: 'halftone',
      name: '半调',
      en: 'HALFTONE',
      desc: '橙红与墨黑两层网点错位套印，密度随波场起伏；指针停在哪里，那里的波点就轻轻让开。',
      tags: ['网点', '印刷', '双色'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '橙红', accent: '#ef6a45', light: true, colors: ['#f1ebdc', '#15161a', '#ef6a45', '#fff7e8'] },
        { name: '蓝晒', accent: '#4f8fff', light: true, colors: ['#e9eff5', '#0f1a2a', '#2f6fed', '#f5faff'] },
        { name: '波普', accent: '#f05a96', light: true, colors: ['#f4e9e9', '#1c1016', '#e23d7a', '#fff3f6'] },
        { name: '苔绿', accent: '#7fbf4e', light: true, colors: ['#eef0e2', '#141a10', '#5f8f3e', '#f8fbe9'] }
      ],
      fragment: HALFTONE_FRAG
    },
    {
      id: 'plexus',
      name: '脉络',
      en: 'PLEXUS',
      desc: '发光节点像神经元般漂移，邻近便以细丝相连，信号沿纤维缓缓传导；指针掠过，又散开一批微光。',
      tags: ['神经', '脉冲', '节点'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '神经蓝', accent: '#6fc8ff', colors: ['#060a18', '#46c8ff', '#e8f6ff', '#7a6bff'] },
        { name: '洋红', accent: '#ff6fb0', colors: ['#100514', '#ff5fa2', '#ffe6f2', '#8a5cff'] },
        { name: '翡翠', accent: '#45e6aa', colors: ['#03120e', '#35e0a1', '#e9fff4', '#ffd166'] },
        { name: '琥珀', accent: '#ffb35c', colors: ['#120a04', '#ffab4a', '#fff1dc', '#ff5f6d'] }
      ],
      fragment: PLEXUS_FRAG
    },
    {
      id: 'blackhole',
      name: '黑洞',
      en: 'BLACK HOLE',
      desc: '漆黑的事件视界外，橙金吸积盘被引力折成上下两道弧光；指针上下改俯仰，左右调远近。',
      tags: ['引力透镜', '吸积盘', '光线步进'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '金橙', accent: '#ffb066', colors: ['#03040b', '#ff9a3c', '#fff1d6', '#6f8cff'] },
        { name: '冰蓝', accent: '#6fc0ff', colors: ['#020610', '#57b8ff', '#f2fbff', '#a66bff'] },
        { name: '紫焰', accent: '#ff6fb8', colors: ['#07030f', '#ff5fa8', '#ffe6f2', '#5fd8ff'] },
        { name: '翠焰', accent: '#4fe6a8', colors: ['#020c0a', '#39e0a0', '#f0fff8', '#ffd166'] }
      ],
      fragment: BLACKHOLE_FRAG
    },
    {
      id: 'giants',
      name: '巨行星',
      en: 'GIANTS',
      desc: '真实影像里的土星与木星从画面上下缘探出弧面，永远看不完整；指针上下改占比，左右让它们错身而过。',
      tags: ['土星', '木星', '深空'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '经典', accent: '#e6cf9e', colors: ['#05060e', '#e6cf9e', '#d48752', '#fff4dd'] },
        { name: '冰蓝', accent: '#a8d0f0', colors: ['#030712', '#b8d8ee', '#6f9fd0', '#f2fbff'] },
        { name: '紫霞', accent: '#d8a8ee', colors: ['#0a0514', '#e3c2ee', '#b06ad6', '#ffeef8'] },
        { name: '翡翠', accent: '#a8e6c0', colors: ['#04100d', '#bfe3c2', '#4fa37c', '#f0fff2'] }
      ],
      fragment: GIANTS_FRAG,
      textures: { uSaturnTex: window.SATURN_TEXTURE_SRC || '', uJupiterTex: window.JUPITER_TEXTURE_SRC || '' }
    },
    {
      id: 'lunar',
      name: '月相',
      en: 'LUNAR PHASE',
      desc: '一轮放大的巨月沉在画面下缘，只露出大半个弧面；左右拨动鼠标，月相便由满而亏，静静流转。',
      tags: ['月相', '满月', '深空'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '银月', accent: '#a9c2e8', colors: ['#04060f', '#dfe6f3', '#ffffff', '#7c9be0'] },
        { name: '暖金', accent: '#f0d0a0', colors: ['#08060c', '#f0dcb6', '#fff8ea', '#c98a52'] },
        { name: '青瓷', accent: '#a8d8d8', colors: ['#03090d', '#cfe2df', '#f4ffff', '#5fb0b8'] },
        { name: '暮红', accent: '#f0a888', colors: ['#0b0508', '#f0d2c2', '#fff0e6', '#e0724e'] }
      ],
      fragment: LUNAR_FRAG,
      textureUniform: 'uMoonTex',
      textureSrc: window.MOON_TEXTURE_SRC || ''
    },
    {
      id: 'bluemarble',
      name: '蓝星',
      en: 'BLUE PLANET',
      desc: '真实地球从画面下缘探出弧面；指针上下缩放星球，左右拨动自转，居中时几乎静止，云层与城市灯火随之流转。',
      tags: ['地球', '云层', '夜灯'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '蔚蓝', accent: '#68b8ff', colors: ['#030712', '#7cc2ff', '#2f6fd8', '#e8f6ff'] },
        { name: '极夜', accent: '#9aa8ff', colors: ['#02040e', '#a8b6ff', '#4d5bc8', '#edf0ff'] },
        { name: '暮金', accent: '#ffb370', colors: ['#0a060c', '#ffc088', '#d2784c', '#fff0dc'] },
        { name: '青碧', accent: '#62e0d4', colors: ['#030c10', '#7ce8dc', '#3a9c9c', '#e6fffb'] }
      ],
      fragment: BLUE_MARBLE_FRAG,
      textures: {
        uEarthDayTex: window.EARTH_DAY_TEX_SRC || '',
        uEarthNightTex: window.EARTH_NIGHT_TEX_SRC || '',
        uEarthCloudsTex: window.EARTH_CLOUDS_TEX_SRC || ''
      },
      repeatTextures: ['uEarthDayTex', 'uEarthNightTex', 'uEarthCloudsTex'],
      step: function (e) {
        var st = e.state;
        if (st.spin === undefined) st.spin = 0;
        /* 水平位置 -> 自转角速度：中间近乎停滞，越靠两侧越快（1.7 次幂让中心更"粘"） */
        var s = (e.mouseX - 0.5) * 2;
        var spd = (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), 1.7) * 0.26;
        /* 积分而非直接乘 uTime：变速时经度连续，不会跳帧 */
        st.spin = (st.spin + spd * e.dt) % 6.2831853;
        e.set('uSpin', st.spin);
      }
    },
    {
      id: 'glitch',
      name: '故障',
      en: 'GLITCH',
      desc: '铬色流体画面被磁带式故障反复撕开：错位色块、红蓝通道分离与滚动的雪花条；指针压在哪一行，哪一行就扭曲得更厉害。',
      tags: ['故障艺术', '色散', '扫描线'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '信号错乱', accent: '#ff4f8a', colors: ['#050510', '#ff2a6d', '#05d9e8', '#f9f871'] },
        { name: '磁带暖调', accent: '#ff8a4a', colors: ['#120a06', '#ff7a3a', '#3ad0c0', '#ffe8a0'] },
        { name: '蓝屏', accent: '#5fa8ff', colors: ['#020a1a', '#2f8fff', '#8f5cff', '#eaffff'] },
        { name: '黑白噪点', accent: '#d0d0d0', colors: ['#080808', '#e8e8e8', '#888888', '#ffffff'] }
      ],
      fragment: GLITCH_FRAG
    },
    {
      id: 'ledmatrix',
      name: '点阵',
      en: 'LED MATRIX',
      desc: '一整面发光二极管屏上，波纹从中心一圈圈推向外沿，色彩由低处的蓝紫渐变到高处的暖白；指针是一枚磁石，所到之处灯珠被唤醒成环。',
      tags: ['点阵屏', '灯珠', '波纹'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '琥珀点阵', accent: '#ffb04a', colors: ['#0a0602', '#ff9a2a', '#7a3a10', '#fff0c0'] },
        { name: '冰蓝', accent: '#5fc8ff', colors: ['#020814', '#3fb8ff', '#123a7a', '#f0fbff'] },
        { name: '玫红', accent: '#ff5fa0', colors: ['#10040c', '#ff3f8a', '#6a1a4a', '#ffe0ec'] },
        { name: '荧光绿', accent: '#6fff9f', colors: ['#020c04', '#4fff8a', '#145a2a', '#f0fff4'] }
      ],
      fragment: MATRIX_FRAG
    },
    {
      id: 'soapfilm',
      name: '浮膜',
      en: 'SOAP FILM',
      desc: '一层被撑开的皂膜缓缓流动，厚度起伏让光在薄膜上下表面干涉出虹彩流纹，薄处破成深色空洞；指尖按上去会荡开一圈厚度涟漪。',
      tags: ['薄膜干涉', '虹彩', '流体'],
      colors: ['uDeep', 'uA', 'uB', 'uC'],
      palettes: [
        { name: '经典虹彩', accent: '#ff7ac0', colors: ['#05060c', '#ff5fa8', '#4fc8ff', '#fff4d0'] },
        { name: '油膜金', accent: '#e0b04a', colors: ['#0a0904', '#d8a23a', '#3f9ac0', '#fff0d8'] },
        { name: '极地', accent: '#6fe0ff', colors: ['#03101a', '#4fe0ff', '#8a7cff', '#eaffff'] },
        { name: '薄荷', accent: '#4fe8c0', colors: ['#02120f', '#3fffc0', '#5f9fff', '#f0fff8'] }
      ],
      fragment: SOAP_FILM_FRAG
    },
  ];

  window.SCENES = SCENES;
})();
