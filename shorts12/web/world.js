// Окружение: небо, город, панельная 17-этажка, деревья, фонари, машины, комната
import { T, mesh, box, sph, cyl, cap, group, M, rng, canvasTex, clamp, smooth } from './lib.js';

// ---------- небо ----------
export function makeSky(scene, { top = '#1b2a4a', bottom = '#e8946a', stars = 0 } = {}) {
  const geo = new T.SphereGeometry(400, 32, 16);
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(top) }, bottom: { value: new T.Color(bottom) } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vp; void main(){ float h = clamp(vp.y*1.6+0.12,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.0); }'
  });
  const sky = new T.Mesh(geo, mat); sky.renderOrder = -10; scene.add(sky);
  // звёзды
  const N = 1800, pos = new Float32Array(N * 3), r = rng(7);
  for (let i = 0; i < N; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(r() * 0.95);
    pos.set([Math.sin(ph) * Math.cos(th) * 380, Math.cos(ph) * 380, Math.sin(ph) * Math.sin(th) * 380], i * 3);
  }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const sm = new T.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: stars, fog: false, depthWrite: false });
  const st = new T.Points(sg, sm); scene.add(st);
  return {
    sky, stars: st,
    set(topC, bottomC, starsA) { mat.uniforms.top.value.set(topC); mat.uniforms.bottom.value.set(bottomC); sm.opacity = starsA; st.visible = starsA > 0.01; }
  };
}

// ---------- текстуры окон ----------
const winTexCache = {};
function windowTextures(variant = 0) {
  if (winTexCache[variant]) return winTexCache[variant];
  const r = rng(100 + variant);
  const cols = 8, rows = 8, cw = 32, chh = 32;
  const wallCols = ['#d9cdb8', '#c9b8a0', '#b8c4c9', '#d6c0b0'];
  const base = canvasTex(cols * cw, rows * chh, (x, w, h) => {
    x.fillStyle = wallCols[variant % 4]; x.fillRect(0, 0, w, h);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      x.fillStyle = '#3a4656'; x.fillRect(i * cw + 7, j * chh + 6, cw - 14, chh - 12);
      x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(i * cw, j * chh + chh - 3, cw, 3);
    }
  });
  const emis = canvasTex(cols * cw, rows * chh, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      if (r() < 0.55) { const warm = r(); x.fillStyle = warm < 0.7 ? '#ffc773' : warm < 0.9 ? '#fff0c8' : '#9fd0ff'; x.fillRect(i * cw + 7, j * chh + 6, cw - 14, chh - 12); }
    }
  });
  for (const t of [base, emis]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; }
  return (winTexCache[variant] = { base, emis });
}
function scaleUV(geo, sx, sy, sz) { // BoxGeometry: грани ±x,±y,±z по 4 вершины
  const uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) {
    const [u, v] = f < 2 ? [sz, sy] : f < 4 ? [sx, sz] : [sx, sy];
    for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); }
  }
  uv.needsUpdate = true;
}

// ---------- город ----------
// зона [-R..R], центр свободен (radius free) для героя-дома
export function makeCity(parent, { seed = 3, R = 140, free = 22, density = 0.75, maxH = 70, corridor = null } = {}) {
  const g = group(parent); const r = rng(seed);
  const buildings = [];
  const block = 18;
  for (let x = -R; x <= R; x += block) for (let z = -R; z <= R; z += block) {
    const d = Math.hypot(x, z);
    if (d < free || r() > density) continue;
    if (corridor && corridor(x, z)) continue;
    const w = 7 + r() * 7, dd = 7 + r() * 7;
    const h = (8 + r() * (maxH - 8) * (1 - d / R * 0.6)) * (r() < 0.15 ? 1.6 : 1);
    const variant = (r() * 4) | 0; const tex = windowTextures(variant);
    const geo = new T.BoxGeometry(w, h, dd); scaleUV(geo, w / 25, h / 22, dd / 25);
    const mat = new T.MeshToonMaterial({ color: '#ffffff', map: tex.base, emissive: '#ffffff', emissiveMap: tex.emis, emissiveIntensity: 1, gradientMap: M('#fff').gradientMap });
    const b = new T.Mesh(geo, mat); b.position.set(x + (r() - 0.5) * 4, h / 2, z + (r() - 0.5) * 4); b.castShadow = true; b.receiveShadow = true;
    g.add(b);
    // крыша
    const roof = box(w * 0.4, 1.2, dd * 0.3, '#7b7f86', { parent: b, pos: [0, h / 2 + 0.6, 0], outline: 0, shadow: false });
    buildings.push({ mesh: b, mat, d, x: b.position.x, z: b.position.z, phase: r() });
  }
  // земля, дороги
  const ground = box(R * 2 + 60, 0.2, R * 2 + 60, '#4b5446', { parent: g, pos: [0, -0.1, 0], outline: 0 });
  for (let x = -R; x <= R; x += block) {
    box(4, 0.02, R * 2 + 40, '#3a3d44', { parent: g, pos: [x - block / 2, 0.01, 0], outline: 0, shadow: false });
    box(R * 2 + 40, 0.02, 4, '#3a3d44', { parent: g, pos: [0, 0.012, x - block / 2], outline: 0, shadow: false });
  }
  return {
    group: g, buildings,
    // power: 0..1 общий уровень; wave: {ox,oz,t,speed} волна отключения/включения
    setLights(fn) { for (const b of buildings) b.mat.emissiveIntensity = fn(b); },
  };
}

// ---------- панельная 17-этажка ----------
export const FLOOR_H = 2.8;
export function makePanelBuilding(parent, { floors = 17, sections = 3, secW = 12, depth = 12, color = '#e6dccb', seed = 11 } = {}) {
  const g = group(parent); const W = sections * secW, H = floors * FLOOR_H;
  const r = rng(seed);
  const wall = box(W, H, depth, color, { parent: g, pos: [0, H / 2, 0], outline: 0.004 });
  // полосы-перекрытия
  for (let f = 1; f < floors; f++) box(W + 0.12, 0.12, depth + 0.12, '#cfc3ae', { parent: g, pos: [0, f * FLOOR_H, 0], outline: 0, shadow: false });
  box(W + 0.6, 0.5, depth + 0.6, '#a9a090', { parent: g, pos: [0, H + 0.25, 0], outline: 0.01 });
  // окна (фасад +z): отдельные меши для управления светом
  const winGeo = new T.PlaneGeometry(1.5, 1.5);
  const windows = []; const perSec = 4;
  const frameMat = M('#f4f1ea');
  for (let f = 0; f < floors; f++) for (let s = 0; s < sections; s++) for (let k = 0; k < perSec; k++) {
    const x = -W / 2 + s * secW + (k + 0.5) * secW / perSec;
    const y = f * FLOOR_H + 1.5;
    const mat = new T.MeshBasicMaterial({ color: '#2f3a4c' });
    const w = new T.Mesh(winGeo, mat); w.position.set(x, y, depth / 2 + 0.02); g.add(w);
    const fr = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), frameMat); fr.position.set(x, y, depth / 2 + 0.01); g.add(fr);
    const lit = r() < 0.6; const warm = r();
    windows.push({ mesh: w, mat, floor: f, sec: s, k, x, y, lit, color: new T.Color(warm < 0.75 ? '#ffcf7a' : warm < 0.92 ? '#fff1cf' : '#a8d4ff'), phase: r() });
    // балконы на части окон
    if (k % 2 === 1 && f > 0) {
      box(1.9, 0.12, 1.0, '#d8cfbf', { parent: g, pos: [x, f * FLOOR_H + 0.4, depth / 2 + 0.5], outline: 0.02 });
      box(1.9, 0.9, 0.06, '#c9bda8', { parent: g, pos: [x, f * FLOOR_H + 0.9, depth / 2 + 0.98], outline: 0.02 });
    }
  }
  // подъезды
  for (let s = 0; s < sections; s++) {
    const x = -W / 2 + (s + 0.5) * secW;
    box(2, 2.3, 0.2, '#6a4a32', { parent: g, pos: [x, 1.15, depth / 2 + 0.05], outline: 0.03 });
    box(3, 0.15, 1.6, '#b8b0a0', { parent: g, pos: [x, 2.7, depth / 2 + 0.8], outline: 0.03 });
    const lamp = sph(0.12, '#fff2c0', { parent: g, pos: [x, 2.5, depth / 2 + 0.3], outline: 0, mat: new T.MeshBasicMaterial({ color: '#fff2c0' }) });
    windows.push({ mesh: lamp, mat: lamp.material, isLamp: true, lit: true, color: new T.Color('#fff2c0'), floor: 0, phase: 0 });
  }
  return {
    group: g, W, H, depth, windows,
    setLights(fn) { for (const w of windows) { const k = fn(w); if (w.isLamp) { w.mat.color.copy(w.color).multiplyScalar(0.25 + k * 0.75); continue; }
      if (!w.lit) { w.mat.color.set('#2f3a4c'); continue; } w.mat.color.set('#2f3a4c').lerp(w.color, k); } },
    windowWorld(floor, sec, k) { const x = -W / 2 + sec * secW + (k + 0.5) * secW / 4; return new T.Vector3(x, floor * FLOOR_H + 1.5, depth / 2).applyMatrix4(g.matrixWorld); },
  };
}

// ---------- мелочи двора ----------
export function tree(parent, pos, s = 1, seed = 1) {
  const g = group(parent, pos); g.scale.setScalar(s); const r = rng(seed);
  cyl(0.18, 0.25, 2.2, '#6b4a33', { parent: g, pos: [0, 1.1, 0], outline: 0.06 });
  const greens = ['#4f9a4a', '#5aa857', '#3f8a45'];
  for (let i = 0; i < 4; i++) sph(1.0 + r() * 0.4, greens[i % 3], { parent: g, pos: [(r() - 0.5) * 1.2, 2.8 + r() * 1.2, (r() - 0.5) * 1.2], outline: 0.03, seg: 16 });
  return g;
}
export function pine(parent, pos, s = 1) {
  const g = group(parent, pos); g.scale.setScalar(s);
  cyl(0.12, 0.18, 1, '#5a3d2a', { parent: g, pos: [0, 0.5, 0], outline: 0.06 });
  for (let i = 0; i < 3; i++) mesh(new T.ConeGeometry(1.3 - i * 0.3, 1.6, 10), '#2f6b45', { parent: g, pos: [0, 1.4 + i * 0.9, 0], outline: 0.03 });
  return g;
}
export function streetLamp(parent, pos) {
  const g = group(parent, pos);
  cyl(0.06, 0.08, 5, '#3a3f48', { parent: g, pos: [0, 2.5, 0], outline: 0.06 });
  box(0.8, 0.08, 0.08, '#3a3f48', { parent: g, pos: [0.35, 4.95, 0], outline: 0.06 });
  const bulbMat = new T.MeshBasicMaterial({ color: '#ffd98a' });
  const bulb = sph(0.18, null, { parent: g, pos: [0.7, 4.8, 0], outline: 0, mat: bulbMat });
  g.userData.set = k => bulbMat.color.set('#3a3a40').lerp(new T.Color('#ffd98a'), k);
  return g;
}
export function car(parent, pos, color = '#d9534f', ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  box(1.8, 0.6, 4, color, { parent: g, pos: [0, 0.55, 0], outline: 0.025 });
  box(1.6, 0.55, 2.1, color, { parent: g, pos: [0, 1.1, -0.2], outline: 0.025 });
  box(1.62, 0.4, 1.9, '#a8d0e6', { parent: g, pos: [0, 1.12, -0.2], outline: 0, shadow: false });
  for (const [x, z] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) cyl(0.36, 0.36, 0.3, '#222', { parent: g, pos: [x, 0.36, z], rot: [0, 0, Math.PI / 2], outline: 0.05 });
  const hl = new T.MeshBasicMaterial({ color: '#fff6d0' }), tl = new T.MeshBasicMaterial({ color: '#ff3030' });
  for (const x of [-0.6, 0.6]) { const a = new T.Mesh(new T.CircleGeometry(0.15, 12), hl); a.position.set(x, 0.62, 2.01); g.add(a); const b = new T.Mesh(new T.CircleGeometry(0.13, 12), tl); b.position.set(x, 0.62, -2.01); b.rotation.y = Math.PI; g.add(b); }
  return g;
}
export function bench(parent, pos, ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  box(1.8, 0.08, 0.5, '#9a6a3c', { parent: g, pos: [0, 0.5, 0], outline: 0.04 });
  box(1.8, 0.4, 0.06, '#9a6a3c', { parent: g, pos: [0, 0.8, -0.24], outline: 0.04 });
  for (const x of [-0.75, 0.75]) box(0.08, 0.5, 0.45, '#333', { parent: g, pos: [x, 0.25, 0], outline: 0.05 });
  return g;
}

// ---------- комната ----------
export function makeRoom(parent, { w = 7, d = 6, h = 3, wall = '#9fc7c3', wall2 = '#e7c39a', floor = '#c98d5a', windowAt = null } = {}) {
  const g = group(parent);
  box(w, 0.2, d, floor, { parent: g, pos: [0, -0.1, 0], outline: 0 });
  for (let i = -w / 2 + 0.5; i < w / 2; i += 0.5) box(0.02, 0.005, d, '#00000022' === '' ? '#000' : '#a8703f', { parent: g, pos: [i, 0.003, 0], outline: 0, shadow: false });
  // задняя стена с проёмом окна
  if (windowAt) {
    const [wx, wy, ww, wh] = windowAt;
    const left = wx - ww / 2 + w / 2, right = w / 2 - (wx + ww / 2);
    box(left, h, 0.2, wall, { parent: g, pos: [-w / 2 + left / 2, h / 2, -d / 2], outline: 0 });
    box(right, h, 0.2, wall, { parent: g, pos: [w / 2 - right / 2, h / 2, -d / 2], outline: 0 });
    box(ww, wy - wh / 2, 0.2, wall, { parent: g, pos: [wx, (wy - wh / 2) / 2, -d / 2], outline: 0 });
    box(ww, h - (wy + wh / 2), 0.2, wall, { parent: g, pos: [wx, (h + wy + wh / 2) / 2, -d / 2], outline: 0 });
    // рама
    box(ww + 0.16, 0.08, 0.3, '#ffffff', { parent: g, pos: [wx, wy - wh / 2, -d / 2 + 0.05], outline: 0.02 });
    box(ww + 0.16, 0.08, 0.26, '#ffffff', { parent: g, pos: [wx, wy + wh / 2, -d / 2], outline: 0.02 });
    box(0.08, wh, 0.26, '#ffffff', { parent: g, pos: [wx - ww / 2, wy, -d / 2], outline: 0.02 });
    box(0.08, wh, 0.26, '#ffffff', { parent: g, pos: [wx + ww / 2, wy, -d / 2], outline: 0.02 });
    box(0.06, wh, 0.2, '#ffffff', { parent: g, pos: [wx, wy, -d / 2], outline: 0.02 });
    box(ww + 0.4, 0.06, 0.4, '#f4f1ea', { parent: g, pos: [wx, wy - wh / 2 - 0.04, -d / 2 + 0.15], outline: 0.02 });
  } else box(w, h, 0.2, wall, { parent: g, pos: [0, h / 2, -d / 2], outline: 0 });
  box(0.2, h, d, wall2, { parent: g, pos: [-w / 2, h / 2, 0], outline: 0 });
  box(w, 0.12, 0.06, '#ffffff', { parent: g, pos: [0, 0.06, -d / 2 + 0.13], outline: 0, shadow: false });
  box(w, 0.2, d, '#f4efe6', { parent: g, pos: [0, h + 0.1, 0], outline: 0 }); // потолок
  return g;
}
