// Общие помощники: toon-материалы, обводка, примитивы, easing, детерминированный рандом
import * as T from 'three';
export { T };

const g = new Uint8Array([70, 150, 210, 255]);
export const GRAD = new T.DataTexture(g, 4, 1, T.RedFormat);
GRAD.minFilter = GRAD.magFilter = T.NearestFilter; GRAD.needsUpdate = true;

const matCache = new Map();
export function M(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && matCache.has(key)) return matCache.get(key);
  const m = new T.MeshToonMaterial({ color, gradientMap: GRAD, ...opts.mat });
  if (opts.emissive) { m.emissive = new T.Color(opts.emissive); m.emissiveIntensity = opts.ei ?? 1; }
  if (!opts.unique) matCache.set(key, m);
  return m;
}
export const OUTLINE = new T.MeshBasicMaterial({ color: '#17171d', side: T.BackSide });
export const BLACK = new T.MeshBasicMaterial({ color: '#141419' });

// mesh с обводкой (inverted hull)
export function mesh(geo, color, { pos, rot, scale, outline = 0.04, parent, shadow = true, mat } = {}) {
  const m = new T.Mesh(geo, mat || (typeof color === 'string' ? M(color) : color));
  m.castShadow = shadow; m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) (typeof scale === 'number') ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (outline) {
    const o = new T.Mesh(geo, OUTLINE);
    o.scale.setScalar(1 + outline); o.castShadow = false; o.userData.isOutline = true;
    m.add(o);
  }
  if (parent) parent.add(m);
  return m;
}
export const box = (w, h, d, c, o = {}) => mesh(new T.BoxGeometry(w, h, d), c, o);
export const sph = (r, c, o = {}) => mesh(new T.SphereGeometry(r, o.seg || 28, o.seg ? o.seg * 0.7 : 20), c, o);
export const cyl = (rt, rb, h, c, o = {}) => mesh(new T.CylinderGeometry(rt, rb, h, o.seg || 20), c, o);
export const cap = (r, l, c, o = {}) => mesh(new T.CapsuleGeometry(r, l, 4, 12), c, o);
export function group(parent, pos, rot) { const g = new T.Group(); if (pos) g.position.set(...pos); if (rot) g.rotation.set(...rot); if (parent) parent.add(g); return g; }

// easing / утилиты
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const easeOutBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const range = (t, a, b) => clamp((t - a) / (b - a));
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// canvas-текстура (вывески, клетка рубашки, экраны)
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// ключевые кадры: [[t, value], ...] с easing
export function keys(list, t, ease = easeInOut) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 0; i < list.length - 1; i++) {
    const [t0, v0] = list[i], [t1, v1] = list[i + 1];
    if (t <= t1) { const k = ease((t - t0) / (t1 - t0)); return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], k)) : lerp(v0, v1, k); }
  }
  return list[list.length - 1][1];
}
