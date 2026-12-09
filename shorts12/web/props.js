// Предметы: телефон, холодильник, кран, стол, диван, лампа, роутер, фонарик, свеча, кастрюля, плита,
// радио, банкомат, терминал, лифт, вышка, батарейный шкаф, светофор, щит, табличка-иконка
import { T, mesh, box, sph, cyl, cap, group, M, canvasTex } from './lib.js';

export function screenTex(draw, w = 256, h = 512) { return canvasTex(w, h, draw); }

export function phone(parent, pos, { scale = 1 } = {}) {
  const g = group(parent, pos); g.scale.setScalar(scale);
  box(0.09, 0.18, 0.012, '#1d1f26', { parent: g, outline: 0.06 });
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const scr = new T.Mesh(new T.PlaneGeometry(0.08, 0.165), new T.MeshBasicMaterial({ map: tex })); scr.position.z = 0.0065; g.add(scr);
  g.userData.draw = (fn) => { const x = c.getContext('2d'); fn(x, 128, 256); tex.needsUpdate = true; };
  g.userData.battery = (pct, extra = '') => g.userData.draw((x, w, h) => {
    x.fillStyle = pct > 0 ? '#20283a' : '#000'; x.fillRect(0, 0, w, h); if (pct <= 0) return;
    x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(34, 90, 52, 90); x.fillStyle = '#fff'; x.fillRect(50, 80, 20, 10);
    const lvl = Math.max(0.04, pct / 100); x.fillStyle = pct <= 10 ? '#ff3b3b' : '#4cd964'; x.fillRect(38, 176 - 82 * lvl, 44, 82 * lvl);
    x.fillStyle = '#fff'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText(Math.round(pct) + '%', 64, 222);
    if (extra) { x.font = 'bold 18px Arial'; x.fillStyle = '#ffb0b0'; x.fillText(extra, 64, 50); }
  });
  g.userData.battery(80);
  return g;
}

export function fridge(parent, pos, ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  box(0.75, 1.9, 0.7, '#f2f2f0', { parent: g, pos: [0, 0.95, 0], outline: 0.02 });
  box(0.74, 0.02, 0.02, '#bbb', { parent: g, pos: [0, 1.3, 0.36], outline: 0 });
  const door = group(g, [0.37, 0.95, 0.36]); // петля справа
  box(0.75, 1.88, 0.06, '#f7f7f5', { parent: door, pos: [-0.375, 0, 0.03], outline: 0.02 });
  cyl(0.02, 0.02, 0.5, '#999', { parent: door, pos: [-0.68, 0.1, 0.09], outline: 0 });
  const inner = new T.PointLight('#e8f4ff', 0, 2); inner.position.set(0, 1.2, 0.1); g.add(inner);
  // полки и еда
  for (let i = 0; i < 3; i++) box(0.65, 0.02, 0.6, '#dde6ea', { parent: g, pos: [0, 0.5 + i * 0.4, 0.02], outline: 0, shadow: false });
  g.userData = { door, light: inner };
  return g;
}

export function sink(parent, pos) {
  const g = group(parent, pos);
  box(1.2, 0.9, 0.6, '#8a6a4a', { parent: g, pos: [0, 0.45, 0], outline: 0.02 });
  box(1.24, 0.05, 0.64, '#d8d8d4', { parent: g, pos: [0, 0.92, 0], outline: 0.02 });
  box(0.5, 0.06, 0.38, '#9aa4ad', { parent: g, pos: [0, 0.93, 0.02], outline: 0, shadow: false });
  const tap = group(g, [0, 0.95, -0.22]);
  cyl(0.03, 0.03, 0.3, '#c8ccd0', { parent: tap, pos: [0, 0.15, 0], outline: 0.08 });
  cyl(0.025, 0.025, 0.22, '#c8ccd0', { parent: tap, pos: [0, 0.3, 0.1], rot: [Math.PI / 2, 0, 0], outline: 0.08 });
  const stream = cyl(0.018, 0.018, 0.3, null, { parent: tap, pos: [0, 0.15, 0.2], outline: 0, mat: new T.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.8 }) });
  g.userData = { stream };
  return g;
}

export function desk(parent, pos, ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  box(1.6, 0.06, 0.75, '#b07a4c', { parent: g, pos: [0, 0.76, 0], outline: 0.025 });
  for (const [x, z] of [[-0.72, -0.3], [0.72, -0.3], [-0.72, 0.3], [0.72, 0.3]]) box(0.05, 0.76, 0.05, '#6b4a33', { parent: g, pos: [x, 0.38, z], outline: 0.05 });
  // монитор
  box(0.7, 0.42, 0.04, '#1d1f26', { parent: g, pos: [0, 1.1, -0.2], outline: 0.03 });
  const scrMat = new T.MeshBasicMaterial({ color: '#4a8fe0' });
  const scr = new T.Mesh(new T.PlaneGeometry(0.64, 0.36), scrMat); scr.position.set(0, 1.1, -0.178); g.add(scr);
  box(0.06, 0.2, 0.06, '#333', { parent: g, pos: [0, 0.88, -0.2], outline: 0.05 });
  g.userData = { scrMat };
  return g;
}

export function sofa(parent, pos, color = '#d65f4a', ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  box(2.4, 0.45, 0.95, color, { parent: g, pos: [0, 0.32, 0], outline: 0.02 });
  box(2.4, 0.75, 0.28, color, { parent: g, pos: [0, 0.8, -0.36], outline: 0.02 });
  box(0.28, 0.65, 0.95, color, { parent: g, pos: [-1.2, 0.45, 0], outline: 0.02 });
  box(0.28, 0.65, 0.95, color, { parent: g, pos: [1.2, 0.45, 0], outline: 0.02 });
  box(0.55, 0.42, 0.18, '#f2c14e', { parent: g, pos: [-0.65, 0.75, -0.15], rot: [0.2, 0, 0.1], outline: 0.03 });
  return g;
}

export function floorLamp(parent, pos) {
  const g = group(parent, pos);
  cyl(0.18, 0.2, 0.04, '#333', { parent: g, pos: [0, 0.02, 0], outline: 0.04 });
  cyl(0.025, 0.025, 1.6, '#333', { parent: g, pos: [0, 0.8, 0], outline: 0.06 });
  const shadeMat = new T.MeshToonMaterial({ color: '#fff0c0', emissive: '#ffcf70', emissiveIntensity: 0.8, side: T.DoubleSide });
  const shade = new T.Mesh(new T.CylinderGeometry(0.2, 0.32, 0.36, 20, 1, true), shadeMat); shade.position.y = 1.7; g.add(shade);
  const light = new T.PointLight('#ffc773', 3, 6, 1.5); light.position.y = 1.6; g.add(light);
  g.userData.set = k => { shadeMat.emissiveIntensity = 0.8 * k; light.intensity = 3 * k; };
  return g;
}

export function router(parent, pos) {
  const g = group(parent, pos);
  box(0.3, 0.06, 0.2, '#f0f0f0', { parent: g, pos: [0, 0.03, 0], outline: 0.05 });
  for (const x of [-0.11, 0.11]) cyl(0.01, 0.01, 0.2, '#f0f0f0', { parent: g, pos: [x, 0.15, -0.08], outline: 0.1 });
  const leds = [];
  for (let i = 0; i < 4; i++) { const m = new T.MeshBasicMaterial({ color: '#40ff70' }); const l = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), m); l.position.set(-0.06 + i * 0.04, 0.04, 0.101); g.add(l); leds.push(m); }
  g.userData.set = k => leds.forEach(m => m.color.set(k > 0.5 ? '#40ff70' : '#202020'));
  return g;
}

export function flashlight(parent, pos, { on = true } = {}) {
  const g = group(parent, pos);
  cyl(0.03, 0.025, 0.2, '#333a44', { parent: g, rot: [Math.PI / 2, 0, 0], outline: 0.08 });
  cyl(0.045, 0.03, 0.06, '#333a44', { parent: g, pos: [0, 0, 0.12], rot: [Math.PI / 2, 0, 0], outline: 0.08 });
  const lens = new T.Mesh(new T.CircleGeometry(0.04, 16), new T.MeshBasicMaterial({ color: '#fffbe0' })); lens.position.z = 0.152; g.add(lens);
  const spot = new T.SpotLight('#fff6dc', on ? 25 : 0, 14, 0.4, 0.5, 1.2); spot.position.z = 0.15; spot.castShadow = false;
  const tgt = new T.Object3D(); tgt.position.z = 3; g.add(tgt); spot.target = tgt; g.add(spot);
  // видимый конус луча
  const coneMat = new T.MeshBasicMaterial({ color: '#fff3c8', transparent: true, opacity: on ? 0.09 : 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  const cone = new T.Mesh(new T.ConeGeometry(0.9, 4, 24, 1, true), coneMat); cone.rotation.x = -Math.PI / 2; cone.position.z = 2.15; g.add(cone);
  g.userData.set = k => { spot.intensity = 25 * k; coneMat.opacity = 0.09 * k; lens.material.color.set(k > 0.1 ? '#fffbe0' : '#555'); };
  return g;
}

export function candle(parent, pos) {
  const g = group(parent, pos);
  cyl(0.09, 0.09, 0.14, '#cfe6f0', { parent: g, pos: [0, 0.07, 0], outline: 0.05, mat: new T.MeshToonMaterial({ color: '#cfe6f0', transparent: true, opacity: 0.6 }) });
  cyl(0.035, 0.035, 0.12, '#fff6e8', { parent: g, pos: [0, 0.07, 0], outline: 0.08 });
  const flame = sph(0.022, null, { parent: g, pos: [0, 0.16, 0], outline: 0, mat: new T.MeshBasicMaterial({ color: '#ffcf50' }) }); flame.scale.set(1, 1.8, 1);
  const l = new T.PointLight('#ffb050', 2.2, 4, 1.6); l.position.y = 0.2; g.add(l);
  g.userData.anim = t => { const f = 1 + Math.sin(t * 23) * 0.08 + Math.sin(t * 37) * 0.05; flame.scale.set(1, 1.8 * f, 1); l.intensity = 2.2 * f; };
  return g;
}

export function pot(parent, pos, color = '#c0392b') {
  const g = group(parent, pos);
  cyl(0.2, 0.18, 0.22, color, { parent: g, pos: [0, 0.11, 0], outline: 0.05 });
  for (const s of [-1, 1]) box(0.08, 0.03, 0.04, '#222', { parent: g, pos: [0.24 * s, 0.18, 0], outline: 0.08 });
  cyl(0.21, 0.21, 0.02, '#9aa', { parent: g, pos: [0, 0.23, 0], outline: 0.06 });
  return g;
}

export function stove(parent, pos) {
  const g = group(parent, pos);
  box(0.65, 0.9, 0.6, '#f2f2f0', { parent: g, pos: [0, 0.45, 0], outline: 0.02 });
  box(0.66, 0.03, 0.61, '#333', { parent: g, pos: [0, 0.91, 0], outline: 0 });
  const flames = [];
  for (const [x, z] of [[-0.15, -0.13], [0.15, -0.13], [-0.15, 0.13], [0.15, 0.13]]) {
    cyl(0.07, 0.07, 0.02, '#555', { parent: g, pos: [x, 0.93, z], outline: 0 });
    const fm = new T.MeshBasicMaterial({ color: '#4aa0ff', transparent: true, opacity: 0.9 });
    const f = new T.Mesh(new T.TorusGeometry(0.06, 0.015, 6, 16), fm); f.rotation.x = Math.PI / 2; f.position.set(x, 0.95, z); f.visible = false; g.add(f); flames.push(f);
  }
  box(0.5, 0.35, 0.02, '#222', { parent: g, pos: [0, 0.45, 0.301], outline: 0 });
  g.userData = { flames };
  return g;
}

export function radio(parent, pos) {
  const g = group(parent, pos);
  box(0.36, 0.22, 0.12, '#b5452e', { parent: g, pos: [0, 0.11, 0], outline: 0.04 });
  const gr = canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#ddd'; x.fillRect(0, 0, w, h); x.fillStyle = '#555'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(4 + i * 8, 4 + j * 8, 2.4, 0, 7); x.fill(); } });
  const sp = new T.Mesh(new T.CircleGeometry(0.07, 20), new T.MeshBasicMaterial({ map: gr })); sp.position.set(-0.08, 0.11, 0.061); g.add(sp);
  cyl(0.025, 0.025, 0.03, '#eee', { parent: g, pos: [0.1, 0.13, 0.07], rot: [Math.PI / 2, 0, 0], outline: 0.1 });
  cyl(0.006, 0.006, 0.4, '#aaa', { parent: g, pos: [0.14, 0.4, -0.03], rot: [0, 0, -0.3], outline: 0 });
  box(0.24, 0.02, 0.1, '#5a3a2a', { parent: g, pos: [0, 0.23, 0], outline: 0.05 });
  return g;
}

export function atm(parent, pos, ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  box(0.9, 1.7, 0.7, '#3b7dc4', { parent: g, pos: [0, 0.85, 0], outline: 0.02 });
  box(0.92, 0.35, 0.72, '#2a5f99', { parent: g, pos: [0, 1.8, 0], outline: 0.02 });
  const scrMat = new T.MeshBasicMaterial({ color: '#7fe0ff' });
  const scr = new T.Mesh(new T.PlaneGeometry(0.5, 0.36), scrMat); scr.position.set(0, 1.3, 0.352); g.add(scr);
  box(0.6, 0.04, 0.2, '#ccc', { parent: g, pos: [0, 1.0, 0.4], outline: 0.04 });
  const sign = canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#2a5f99'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.fillText('БАНКОМАТ', w / 2, 46); });
  const s = new T.Mesh(new T.PlaneGeometry(0.85, 0.22), new T.MeshBasicMaterial({ map: sign })); s.position.set(0, 1.8, 0.362); g.add(s);
  g.userData.set = k => scrMat.color.set('#0b0d12').lerp(new T.Color('#7fe0ff'), k);
  return g;
}

export function terminal(parent, pos) {
  const g = group(parent, pos);
  box(0.1, 0.18, 0.05, '#2a2c33', { parent: g, pos: [0, 0.09, 0], rot: [-0.4, 0, 0], outline: 0.06 });
  const m = new T.MeshBasicMaterial({ color: '#7fe0ff' });
  const s = new T.Mesh(new T.PlaneGeometry(0.08, 0.06), m); s.position.set(0, 0.14, 0.04); s.rotation.x = -0.4; g.add(s);
  g.userData.set = k => m.color.set('#0b0d12').lerp(new T.Color('#7fe0ff'), k);
  return g;
}

export function trafficLight(parent, pos, ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  cyl(0.07, 0.07, 3, '#3a3f48', { parent: g, pos: [0, 1.5, 0], outline: 0.06 });
  box(0.36, 1.0, 0.3, '#2a2d33', { parent: g, pos: [0, 3.3, 0], outline: 0.04 });
  const cols = ['#ff3b30', '#ffcc00', '#34c759'], mats = [];
  cols.forEach((c, i) => { const m = new T.MeshBasicMaterial({ color: c }); const l = new T.Mesh(new T.CircleGeometry(0.11, 16), m); l.position.set(0, 3.62 - i * 0.32, 0.152); g.add(l); mats.push(m); });
  g.userData.set = (k, which = 0) => mats.forEach((m, i) => m.color.set(cols[i]).multiplyScalar(i === which ? 0.15 + 0.85 * k : 0.12));
  return g;
}

export function cellTower(parent, pos) {
  const g = group(parent, pos);
  cyl(0.15, 0.3, 9, '#c9ccd2', { parent: g, pos: [0, 4.5, 0], outline: 0.03 });
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; box(0.35, 1.4, 0.15, '#f2f2f2', { parent: g, pos: [Math.sin(a) * 0.45, 8.4, Math.cos(a) * 0.45], rot: [0, a, 0], outline: 0.04 }); }
  const blink = sph(0.1, null, { parent: g, pos: [0, 9.2, 0], outline: 0, mat: new T.MeshBasicMaterial({ color: '#ff3030' }) });
  g.userData.blink = blink;
  return g;
}

export function batteryCabinet(parent, pos) {
  const g = group(parent, pos);
  box(1.2, 1.8, 0.8, '#a9b1ba', { parent: g, pos: [0, 0.9, 0], outline: 0.02 });
  const c = document.createElement('canvas'); c.width = 64; c.height = 160; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const bar = new T.Mesh(new T.PlaneGeometry(0.3, 0.75), new T.MeshBasicMaterial({ map: tex })); bar.position.set(0, 1.0, 0.41); g.add(bar);
  g.userData.level = (k) => { const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 64, 160); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(8, 12, 48, 140);
    x.fillStyle = k > 0.5 ? '#4cd964' : k > 0.2 ? '#ffcc00' : '#ff3b30'; x.fillRect(12, 148 - 132 * k, 40, 132 * k); tex.needsUpdate = true; };
  g.userData.level(1);
  return g;
}

export function elevatorCab(parent, pos) {
  const g = group(parent, pos);
  const mat = new T.MeshToonMaterial({ color: '#b8bec6', side: T.DoubleSide, gradientMap: M('#fff').gradientMap });
  for (const [x, z, ry] of [[0, -0.8, 0], [-0.8, 0, Math.PI / 2], [0.8, 0, Math.PI / 2]]) { const p = new T.Mesh(new T.PlaneGeometry(1.6, 2.4), mat); p.position.set(x, 1.2, z); p.rotation.y = ry; p.receiveShadow = true; g.add(p); }
  box(1.6, 0.06, 1.6, '#6a6f78', { parent: g, pos: [0, 0, 0], outline: 0.02 });
  box(1.6, 0.06, 1.6, '#d8dce0', { parent: g, pos: [0, 2.4, 0], outline: 0.02 });
  const panel = box(0.2, 0.5, 0.04, '#888d95', { parent: g, pos: [0.65, 1.2, -0.78], outline: 0.05 });
  const btn = new T.MeshBasicMaterial({ color: '#ffcf40' }); const b = new T.Mesh(new T.CircleGeometry(0.03, 12), btn); b.position.set(0.65, 1.3, -0.755); g.add(b);
  const lamp = new T.PointLight('#eef6ff', 2, 4); lamp.position.set(0, 2.3, 0); g.add(lamp);
  g.userData = { btn, lamp };
  return g;
}

// светящееся кольцо-указатель (стиль образца)
export function ring(parent, pos, color = '#ffd84a', r = 0.6) {
  const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending });
  const g = new T.Mesh(new T.TorusGeometry(r, r * 0.06, 8, 48), m); g.position.set(...pos); parent.add(g);
  g.userData.anim = (k) => { g.scale.setScalar(0.6 + k * 0.6); m.opacity = 0.9 * Math.sin(Math.min(1, k) * Math.PI); };
  return g;
}

// 3D-табличка с текстом (лицом к камере в сцене)
export function label(parent, text, pos, { bg = '#ffd84a', fg = '#1a1a1a', size = 0.5, font = 'Montserrat' } = {}) {
  const pad = 30, fs = 90;
  const c = document.createElement('canvas'); const x0 = c.getContext('2d'); x0.font = `900 ${fs}px ${font}`;
  const tw = Math.ceil(x0.measureText(text).width) + pad * 2; c.width = tw; c.height = fs + pad * 1.4;
  const x = c.getContext('2d'); x.fillStyle = bg; const rr = 26;
  x.beginPath(); x.roundRect(4, 4, c.width - 8, c.height - 8, rr); x.fill(); x.lineWidth = 8; x.strokeStyle = '#141419'; x.stroke();
  x.font = `900 ${fs}px ${font}`; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const h = size, w = size * c.width / c.height;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.position.set(...pos); m.renderOrder = 5; parent.add(m);
  return m;
}
