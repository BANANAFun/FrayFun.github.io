// Сцены ролика «Как DeepSeek копирует ChatGPT»: школа, дата-центр, площадь с телефоном, биржа,
// доска улик, океан текстов, Капитолий, глобус-лаборатория, суд
import { T, mesh, box, sph, cyl, cap, group, M, rng, canvasTex, clamp, lerp, smooth } from './lib.js';
import { makeSky, makeCity, tree, pine, streetLamp, bench } from './world.js';
import * as P from './props.js';
import { lights, hero, CAST } from './common.js';
import { makeChar } from './chars.js';

const SHIRTS = ['#e05a5a', '#5a8ee0', '#f2c14e', '#5ab87a', '#b36ad6', '#ef8a3c', '#3fb8b0', '#e86fa6', '#8a9bb0', '#c9d64a'];
const HAIRS = ['#25201d', '#5a2e1e', '#c99a4a', '#3a2a20', '#7a4a2a'];
const STYLES = ['spiky', 'bob', 'beanie'];
export function crowd(parent, n, area, { seed = 1, scale = 0.45, face = null, ring = false } = {}) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) {
    const c = makeChar({ shirt: SHIRTS[(i * 7 + seed) % SHIRTS.length], pants: ['#34405e', '#3b3f4a', '#5a4a3a'][i % 3], style: STYLES[(i + seed) % 3], hair: HAIRS[i % 5], hatColor: SHIRTS[(i * 3 + 1) % SHIRTS.length], glasses: r() < 0.2, scale: scale * (0.9 + r() * 0.2) });
    let x, z;
    if (ring) { const a = (i / n) * Math.PI * 2 + r() * 0.2, rad = area[0] + r() * (area[1] - area[0]); x = Math.cos(a) * rad; z = Math.sin(a) * rad; }
    else { x = area[0] + r() * (area[1] - area[0]); z = area[2] + r() * (area[3] - area[2]); }
    c.position.set(x, 0, z);
    c.rotation.y = face ? Math.atan2(face[0] - x, face[1] - z) : r() * 6.28;
    c.userData.seed = i + seed; parent.add(c); out.push(c);
  }
  return out;
}
// табличка-экран, который можно перерисовывать
export function screen(parent, w, h, pos, px = 512, { rot, emissive = true } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), emissive ? new T.MeshBasicMaterial({ map: tex }) : new T.MeshToonMaterial({ map: tex, gradientMap: M('#fff').gradientMap }));
  m.position.set(...pos); if (rot) m.rotation.set(...rot); parent.add(m);
  let last = null;
  m.userData.draw = (fn, key) => { if (key !== undefined && key === last) return; last = key; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); fn(x, c.width, c.height); tex.needsUpdate = true; };
  return m;
}
function grass(parent, area, n, seed = 3, cols = ['#5d8f45', '#6fa04f', '#4f7d3c']) {
  const r = rng(seed); const geo = new T.ConeGeometry(0.05, 0.35, 4); geo.translate(0, 0.17, 0);
  const im = new T.InstancedMesh(geo, M(cols[0]), n); const o = new T.Object3D(); const col = new T.Color();
  for (let i = 0; i < n; i++) { o.position.set(area[0] + r() * (area[1] - area[0]), 0, area[2] + r() * (area[3] - area[2])); o.rotation.set((r() - .5) * .4, r() * 6, (r() - .5) * .4); o.scale.setScalar(0.6 + r() * 0.9); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(cols[i % cols.length])); }
  im.receiveShadow = true; parent.add(im); return im;
}
function flowers(parent, area, n, seed = 5) {
  const r = rng(seed); const im = new T.InstancedMesh(new T.SphereGeometry(0.06, 8, 6), M('#ffffff'), n); const o = new T.Object3D(); const col = new T.Color();
  const fc = ['#ffd84a', '#ff7a9a', '#ffffff', '#b38cff', '#ff9d3c'];
  for (let i = 0; i < n; i++) { o.position.set(area[0] + r() * (area[1] - area[0]), 0.3 + r() * 0.1, area[2] + r() * (area[3] - area[2])); o.scale.setScalar(0.7 + r() * 0.6); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(fc[i % 5])); }
  parent.add(im); return im;
}
function books(parent, pos, n, seed = 1, { w = 0.5, spread = 0.06 } = {}) {
  const g = group(parent, pos); const r = rng(seed); let y = 0;
  for (let i = 0; i < n; i++) { const h = 0.08 + r() * 0.06; const b = box(w * (0.8 + r() * 0.4), h, w * 0.7 * (0.8 + r() * 0.3), SHIRTS[(i * 3 + seed) % SHIRTS.length], { parent: g, pos: [(r() - .5) * spread, y + h / 2, (r() - .5) * spread], rot: [0, (r() - .5) * 0.5, 0], outline: 0.03 }); y += h; }
  g.userData.h = y; return g;
}
function schoolDesk(parent, pos, ry = 0) {
  const g = group(parent, pos, [0, ry, 0]);
  box(1.2, 0.06, 0.6, '#d9a066', { parent: g, pos: [0, 0.74, 0], outline: 0.03 });
  for (const x of [-0.55, 0.55]) for (const z of [-0.25, 0.25]) cyl(0.025, 0.025, 0.72, '#555c66', { parent: g, pos: [x, 0.36, z], outline: 0 });
  const ch = group(g, [0, 0, 0.6]);
  box(0.45, 0.05, 0.42, '#6a8fc9', { parent: ch, pos: [0, 0.45, 0], outline: 0.04 }); box(0.45, 0.4, 0.05, '#6a8fc9', { parent: ch, pos: [0, 0.68, 0.2], outline: 0.04 });
  for (const x of [-0.19, 0.19]) for (const z of [-0.17, 0.17]) cyl(0.02, 0.02, 0.45, '#555c66', { parent: ch, pos: [x, 0.22, z], outline: 0 });
  return g;
}
function paperSheets(parent, n, seed = 2, color = '#ffffff') {
  const geo = new T.PlaneGeometry(0.21, 0.28);
  const tex = canvasTex(64, 84, (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h); x.fillStyle = '#9aa4b5'; for (let i = 0; i < 7; i++) x.fillRect(8, 12 + i * 9, w - 16 - (i % 3) * 8, 3); });
  const im = new T.InstancedMesh(geo, new T.MeshToonMaterial({ map: tex, side: T.DoubleSide, gradientMap: M('#fff').gradientMap }), n);
  im.userData.r = rng(seed); im.castShadow = true; parent.add(im); return im;
}

// ================= ШКОЛА (класс) =================
export function school() {
  const scene = new T.Scene();
  const sky = makeSky(scene, { top: '#6fb6ff', bottom: '#d8efff' });
  const L = lights(scene, { hemi: ['#fff4e0', '#8a7a68', 1.25], sun: ['#ffe2b0', 2.6, [-14, 12, 6]], shadowSize: 12 });
  const W = 14, D = 10, Hh = 4;
  const rg = group(scene);
  box(W, 0.2, D, '#c9905e', { parent: rg, pos: [0, -0.1, 0], outline: 0 });
  for (let i = -W / 2 + 0.4; i < W / 2; i += 0.4) box(0.015, 0.004, D, '#a8703f', { parent: rg, pos: [i, 0.003, 0], outline: 0, shadow: false });
  box(W, Hh, 0.2, '#f0d9a8', { parent: rg, pos: [0, Hh / 2, -D / 2], outline: 0 });
  box(W, 1.0, 0.22, '#7aa8a0', { parent: rg, pos: [0, 0.5, -D / 2 + 0.02], outline: 0 });
  box(0.2, Hh, D, '#f0d9a8', { parent: rg, pos: [W / 2, Hh / 2, 0], outline: 0 });
  // левая стена с окнами
  for (let i = 0; i < 4; i++) { const z = -D / 2 + 1.25 + i * 2.5; box(0.2, Hh, 0.9, '#f0d9a8', { parent: rg, pos: [-W / 2, Hh / 2, z - 1.25 + 0.45], outline: 0 }); }
  box(0.2, 1.1, D, '#f0d9a8', { parent: rg, pos: [-W / 2, 0.55, 0], outline: 0 }); box(0.2, 0.7, D, '#f0d9a8', { parent: rg, pos: [-W / 2, Hh - 0.35, 0], outline: 0 });
  for (let i = 0; i < 4; i++) { const z = -D / 2 + 1.7 + i * 2.5; box(0.1, 2.2, 0.06, '#ffffff', { parent: rg, pos: [-W / 2 + 0.05, 2.2, z], outline: 0.02 }); }
  // за окнами: двор, деревья, трава
  const out = group(scene, [-W / 2 - 14, 0, 0]);
  box(26, 0.1, 40, '#6fa04f', { parent: out, pos: [0, -0.05, 0], outline: 0, shadow: false });
  grass(out, [-12, 12, -18, 18], 1500, 4); flowers(out, [-12, 12, -18, 18], 300, 6);
  const r = rng(4); for (let i = 0; i < 26; i++) (i % 3 ? tree : pine)(out, [-12 + r() * 20, 0, -18 + r() * 36], 1.6 + r() * 1.2, i);
  box(2, 0.06, 40, '#d8c9a8', { parent: out, pos: [9, 0.01, 0], outline: 0, shadow: false });
  // доска
  const board = screen(rg, 5.2, 2.0, [0, 2.35, -D / 2 + 0.13], 1024, { emissive: false });
  box(5.5, 2.3, 0.08, '#8b5a3c', { parent: rg, pos: [0, 2.35, -D / 2 + 0.07], outline: 0.01 });
  box(5.2, 0.06, 0.18, '#8b5a3c', { parent: rg, pos: [0, 1.32, -D / 2 + 0.17], outline: 0.02 });
  const drawBoard = (title, sub = '', key) => board.userData.draw((x, w, h) => {
    x.fillStyle = '#2f5a45'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 40; i++) x.fillRect((i * 97) % w, (i * 53) % h, 60, 4);
    x.fillStyle = '#f4f4ea'; x.textAlign = 'center'; let fs = 120; x.font = `900 ${fs}px Montserrat`; while (x.measureText(title).width > w * 0.9 && fs > 40) { fs -= 6; x.font = `900 ${fs}px Montserrat`; } x.fillText(title, w / 2, h * 0.48);
    if (sub) { let f2 = 64; x.font = `900 ${f2}px Montserrat`; while (x.measureText(sub).width > w * 0.92 && f2 > 24) { f2 -= 4; x.font = `900 ${f2}px Montserrat`; } x.fillStyle = '#ffd84a'; x.fillText(sub, w / 2, h * 0.78); }
  }, key ?? title + sub);
  drawBoard('ЭКЗАМЕН', 'ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ');
  // плакаты, часы, шкаф, глобус, цветок
  const clock = group(rg, [4.2, 3.3, -D / 2 + 0.12]); cyl(0.32, 0.32, 0.06, '#ffffff', { parent: clock, rot: [Math.PI / 2, 0, 0], outline: 0.06 });
  const hand = box(0.03, 0.22, 0.02, '#141419', { parent: clock, pos: [0, 0.08, 0.05], outline: 0 });
  ['#e05a5a', '#5a8ee0', '#f2c14e'].forEach((c, i) => { const p = screen(rg, 0.9, 1.2, [-4.6 + i * 1.1, 2.6, -D / 2 + 0.12], 128, { emissive: false }); p.userData.draw((x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h * 0.4, 30, 0, 7); x.fill(); x.fillRect(20, h * 0.7, w - 40, 10); x.fillRect(30, h * 0.8, w - 60, 8); }); });
  const shelf = group(rg, [W / 2 - 0.45, 0, -2]); box(0.6, 2.4, 2.4, '#a8703f', { parent: shelf, pos: [0, 1.2, 0], outline: 0.02 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) box(0.4, 0.4, 0.14, SHIRTS[(i + j * 3) % 10], { parent: shelf, pos: [-0.12, 0.3 + j * 0.55, -1 + i * 0.24], outline: 0.04 });
  const gl = group(rg, [W / 2 - 0.5, 2.4, 1]); sph(0.3, '#4a90d9', { parent: gl, outline: 0.04 }); cyl(0.03, 0.12, 0.3, '#8b5a3c', { parent: gl, pos: [0, -0.4, 0], outline: 0.05 });
  const desks = []; for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) { if (row > 0 && col < 3) continue; desks.push(schoolDesk(rg, [-4.2 + col * 2.6, 0, -1.2 + row * 2.2])); }
  // парты у окна, по краю класса (не мешают героям)
  for (let row = 0; row < 2; row++) desks.push(schoolDesk(rg, [-5.6, 0, 0.6 + row * 2.4], Math.PI / 2));
  // учительский стол
  box(2.2, 0.08, 0.9, '#8b5a3c', { parent: rg, pos: [3.6, 0.8, -3.4], outline: 0.03 }); box(2.1, 0.75, 0.8, '#7a4a2c', { parent: rg, pos: [3.6, 0.38, -3.4], outline: 0.02 });
  books(rg, [3.0, 0.84, -3.4], 4, 2); const plant = group(rg, [4.4, 0.84, -3.4]); cyl(0.12, 0.1, 0.2, '#e07a3f', { parent: plant, pos: [0, 0.1, 0], outline: 0.05 }); for (let i = 0; i < 5; i++) { const l = sph(0.1, '#4f9d4a', { parent: plant, pos: [Math.cos(i * 1.3) * 0.08, 0.3 + i * 0.04, Math.sin(i * 1.3) * 0.08], outline: 0.06, seg: 10 }); l.scale.set(0.5, 1.3, 0.5); }
  // дверь
  box(0.1, 2.4, 1.2, '#8b5a3c', { parent: rg, pos: [W / 2 - 0.08, 1.2, 3.2], outline: 0.02 });
  // герои
  const gpt = hero(rg, 'gpt', [-1.8, 0, 1.6], 0.2), ds = hero(rg, 'ds', [5.2, 0, 3.2], -1.57);
  // башня учебников за ДЖИПИ + репетиторы
  const tower = group(rg, [-3.2, 0, 2.6]); for (let k = 0; k < 3; k++) books(tower, [k * 0.55 - 0.55, 0, 0], 22 + k * 4, 10 + k, { w: 0.45 });
  const tutors = []; { const r = rng(3); for (let i = 0; i < 12; i++) { const c = crowd(rg, 1, [0, 0, 0, 0], { seed: 3 + i * 7, scale: 0.42 })[0]; c.position.set(-4.4 + (i % 4) * 0.55 + (Math.floor(i / 4) % 2) * 0.25, 0, 3.6 + Math.floor(i / 4) * 0.55); c.rotation.y = Math.atan2(-1.8 - c.position.x, 1.6 - c.position.z); tutors.push(c); } }
  tutors.forEach(t => { t.userData.spec; });
  const backpack = group(null); box(0.3, 0.38, 0.14, '#ef8a3c', { parent: backpack, outline: 0.05 }); ds.userData.J.torso.add(backpack); backpack.position.set(0, 0.35, -0.24);
  // летящие листочки (вопросы/ответы) — для дистилляции
  const sheets = paperSheets(rg, 60, 5);
  sheets.visible = false;
  const qcloud = []; for (let i = 0; i < 14; i++) { const q = P.label(rg, i % 2 ? '?' : '?', [0, -10, 0], { bg: '#ffffff', size: 0.35 }); qcloud.push(q); }
  const answerBox = group(rg, [1.6, 0, 1.4]); box(0.8, 0.5, 0.6, '#c99a5a', { parent: answerBox, pos: [0, 0.25, 0], outline: 0.04 }); answerBox.visible = false;
  // маленький ученик-робот для дистилляции
  const mini = makeChar({ shirt: '#3fb8b0', style: 'spiky', hair: '#9aa4b5', scale: 0.55 }); mini.userData.who = 'mini'; rg.add(mini); mini.position.set(3.2, 0, 1.0); mini.visible = false;
  const rules = P.label(rg, 'ПРАВИЛА OpenAI: НЕЛЬЗЯ ДЕЛАТЬ КОНКУРЕНТА', [0, 3.55, -D / 2 + 0.25], { bg: '#ff5a4a', fg: '#fff', size: 0.42 }); rules.visible = false;
  const g5 = P.label(rg, '5', [-1.8, 3.0, 1.6], { bg: '#4cd964', size: 0.6 }), d5 = P.label(rg, '5', [1.8, 3.0, 1.6], { bg: '#4cd964', size: 0.6 }); g5.visible = d5.visible = false;
  const ceilL = new T.PointLight('#ffe2b0', 0, 14, 1.2); ceilL.position.set(0, 3.7, 0.5); rg.add(ceilL);
  box(W, 0.2, D, '#f4efe6', { parent: rg, pos: [0, Hh + 0.1, 0], outline: 0 });
  for (let i = 0; i < 3; i++) box(2.4, 0.08, 0.3, '#ffffff', { parent: rg, pos: [-3 + i * 3, Hh - 0.04, 0.5], outline: 0, mat: new T.MeshBasicMaterial({ color: '#fffbe8' }) });
  const st = { scene, camera: new T.PerspectiveCamera(36, 16 / 9, 0.05, 900), sky, L, rg, gpt, ds, tutors, tower, board, drawBoard, clock, hand, sheets, qcloud, answerBox, mini, rules, g5, d5, ceilL, desks, bloom: 0.5, exposure: 1.0 };
  st.setDay = (k) => { // 0 день → 1 вечер
    sky.set(k < 0.5 ? '#6fb6ff' : '#2a2f6a', k < 0.5 ? '#d8efff' : '#ff9a6a', 0);
    L.sun.color.set(k < 0.5 ? '#ffe2b0' : '#ff9a5a'); L.sun.intensity = lerp(2.6, 1.2, k); L.hemi.intensity = lerp(1.25, 0.6, k); ceilL.intensity = k * 5;
  };
  return st;
}

// ================= ДАТА-ЦЕНТР =================
export function datacenter() {
  const scene = new T.Scene(); scene.background = new T.Color('#10141f'); scene.fog = new T.Fog('#10141f', 18, 70);
  const L = lights(scene, { hemi: ['#a8c4ff', '#303048', 1.5], sun: ['#cfe0ff', 1.6, [6, 14, 10]], shadowSize: 18 });
  box(60, 0.2, 80, '#2a2f3c', { pos: [0, -0.1, -20], outline: 0, parent: scene });
  for (let i = -30; i <= 30; i += 1.2) box(0.03, 0.005, 80, '#3a4252', { parent: scene, pos: [i, 0.002, -20], outline: 0, shadow: false });
  // ряды стоек: инстансы + светодиоды
  const rackGeo = new T.BoxGeometry(1.0, 2.6, 1.2); const rows = [], N = 2 * 6 * 22;
  const racks = new T.InstancedMesh(rackGeo, M('#1d2230'), N); const o = new T.Object3D(); let n = 0;
  const ledGeo = new T.BoxGeometry(0.06, 0.04, 0.02); const LEDN = N * 8; const leds = new T.InstancedMesh(ledGeo, new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), LEDN); let ln = 0;
  const ledCol = new T.Color(); const r = rng(8); const ledInfo = [];
  for (const side of [-1, 1]) for (let row = 0; row < 6; row++) for (let i = 0; i < 22; i++) {
    const x = side * (2.2 + row * 3.2), z = 4 - i * 1.25;
    o.position.set(x, 1.3, z); o.rotation.set(0, 0, 0); o.updateMatrix(); racks.setMatrixAt(n++, o.matrix);
    for (let k = 0; k < 8; k++) { o.position.set(x - side * 0.51, 0.4 + k * 0.28, z - 0.3 + (k % 3) * 0.25); o.rotation.set(0, Math.PI / 2, 0); o.updateMatrix(); leds.setMatrixAt(ln, o.matrix); ledInfo.push({ ph: r() * 6.28, sp: 2 + r() * 6, c: r() < 0.7 ? '#4cff8a' : r() < 0.5 ? '#4ab0ff' : '#ffb04a' }); leds.setColorAt(ln, ledCol.set(ledInfo[ln].c)); ln++; }
  }
  racks.castShadow = racks.receiveShadow = true; scene.add(racks); scene.add(leds);
  // кабельные лотки, лампы
  for (const side of [-1, 1]) box(0.5, 0.1, 64, '#4a5266', { parent: scene, pos: [side * 2.2, 3.2, -28], outline: 0.02 });
  for (let i = 0; i < 12; i++) box(1.6, 0.06, 0.3, '#ffffff', { parent: scene, pos: [0, 4.4, 2 - i * 6], outline: 0, mat: new T.MeshBasicMaterial({ color: '#dfe8ff', toneMapped: false }) });
  // гора книг и ДЖИПИ на ней
  const pile = group(scene, [0, 0, 6]);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; books(pile, [Math.cos(a) * 1.1, 0, Math.sin(a) * 0.8], 6 + (i % 3) * 2, 20 + i, { w: 0.5, spread: 0.2 }); }
  books(pile, [0, 0, 0], 14, 40, { w: 0.6, spread: 0.1 });
  const gpt = hero(scene, 'gpt', [0, 1.55, 6], 0);
  // человечки-техники с огнетушителями, тележки
  const techs = crowd(scene, 10, [-1.4, 1.4, -14, 3], { seed: 7, scale: 0.4 });
  techs.forEach((t, i) => { if (i % 3 === 0) { const e = cyl(0.06, 0.06, 0.3, '#e03a2a', { outline: 0.06 }); t.userData.J.handR.add(e); e.position.set(0, -0.12, 0.05); } });
  // счётчик денег
  const counter = screen(scene, 5, 1.1, [0, 5.4, -2], 1024);
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 300), gpt, pile, techs, counter, leds, ledInfo, ledCol, bloom: 0.6, exposure: 1.05 };
  st.blink = (t) => { for (let i = 0; i < ledInfo.length; i += 1) { const li = ledInfo[i]; const on = Math.sin(t * li.sp + li.ph) > -0.2 ? 1 : 0.15; leds.setColorAt(i, ledCol.set(li.c).multiplyScalar(on * 2.2)); } leds.instanceColor.needsUpdate = true; };
  st.money = (v) => counter.userData.draw((x, w, h) => { x.fillStyle = '#0d1a10'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4cff8a'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#4cff8a'; x.font = '900 130px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$ ' + Math.round(v).toLocaleString('ru-RU'), w / 2, h / 2 + 6); }, Math.round(v / 100000));
  st.money(0);
  return st;
}

// ================= ПЛОЩАДЬ С ГИГАНТСКИМ ТЕЛЕФОНОМ =================
function phoneRank(x, w, h, k) { // k: 0 → ChatGPT первый, 1 → DeepSeek первый
  x.fillStyle = '#f4f5f8'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#141419'; x.font = '900 64px Montserrat'; x.textAlign = 'left'; x.fillText('ТОП БЕСПЛАТНЫХ', 50, 120);
  x.font = '700 34px Arial'; x.fillStyle = '#7a7f8a'; x.fillText('App Store · США', 52, 170);
  const apps = [['ChatGPT', '#1a1a1a', '#ffffff'], ['DeepSeek', '#2f6fe0', '#ffffff'], ['Threads', '#141419', '#fff'], ['Google', '#ffffff', '#4285f4'], ['TikTok', '#111', '#ff2a6a']];
  const y0 = 230, dy = 170;
  apps.forEach((a, i) => {
    let pos = i; if (i === 0) pos = lerp(0, 1, smooth(k)); if (i === 1) pos = lerp(1, 0, smooth(k));
    const y = y0 + pos * dy;
    x.fillStyle = i === 1 && k > 0.5 ? '#fff3c4' : '#ffffff'; x.beginPath(); x.roundRect(30, y, w - 60, dy - 20, 24); x.fill();
    x.fillStyle = '#141419'; x.font = '900 56px Montserrat'; x.fillText(String(Math.round(pos) + 1), 60, y + 95);
    x.fillStyle = a[1]; x.beginPath(); x.roundRect(130, y + 20, 110, 110, 26); x.fill();
    if (i === 1) { // кит
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(185, y + 82, 36, 22, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(215, y + 75); x.lineTo(235, y + 55); x.lineTo(232, y + 90); x.fill();
    } else if (i === 0) { x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.arc(185, y + 75, 30, 0, 7); x.stroke(); }
    else { x.fillStyle = a[2]; x.font = '900 60px Montserrat'; x.textAlign = 'center'; x.fillText(a[0][0], 185, y + 97); x.textAlign = 'left'; }
    x.fillStyle = '#141419'; x.font = '800 48px Arial'; x.fillText(a[0], 270, y + 90);
    x.fillStyle = '#2f6fe0'; x.beginPath(); x.roundRect(w - 230, y + 50, 160, 56, 28); x.fill(); x.fillStyle = '#fff'; x.font = '800 30px Arial'; x.textAlign = 'center'; x.fillText('ЗАГРУЗИТЬ', w - 150, y + 89); x.textAlign = 'left';
  });
}
export function plaza() {
  const scene = new T.Scene();
  const sky = makeSky(scene, { top: '#3a7bd5', bottom: '#ffd9a8' });
  scene.fog = new T.Fog('#ffd9b8', 40, 160);
  const L = lights(scene, { hemi: ['#fff4e0', '#7a6a60', 1.2], sun: ['#ffd8a0', 2.4, [-12, 16, 14]], shadowSize: 18 });
  box(200, 0.1, 200, '#6fa04f', { parent: scene, pos: [0, -0.05, 0], outline: 0, shadow: false });
  cyl(14, 14, 0.06, '#d8cbb4', { parent: scene, pos: [0, 0.02, 0], outline: 0, seg: 64 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; box(1.2, 0.04, 40, '#d8cbb4', { parent: scene, pos: [Math.sin(a) * 30, 0.02, Math.cos(a) * 30], rot: [0, a, 0], outline: 0, shadow: false }); }
  grass(scene, [-40, 40, -40, 40], 2500, 9); flowers(scene, [-40, 40, -40, 40], 500, 3);
  const r = rng(11); for (let i = 0; i < 50; i++) { const a = r() * 6.28, d = 17 + r() * 30; (i % 3 ? tree : pine)(scene, [Math.cos(a) * d, 0, Math.sin(a) * d], 1.6 + r(), i); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; streetLamp(scene, [Math.cos(a) * 13.5, 0, Math.sin(a) * 13.5]); }
  const city = makeCity(scene, { seed: 3, R: 150, free: 60, maxH: 50, density: 0.5 });
  // гигантский телефон
  const ph = group(scene, [0, 0, -3]);
  box(4.6, 9.4, 0.5, '#1d1f26', { parent: ph, pos: [0, 5.0, 0], outline: 0.01 });
  const scr = screen(ph, 4.2, 8.9, [0, 5.0, 0.26], 720);
  box(5.4, 0.4, 1.6, '#8a8f99', { parent: ph, pos: [0, 0.2, 0.2], outline: 0.02 });
  const fans = crowd(scene, 26, [-9, 9, 2, 10], { seed: 13, scale: 0.5, face: [0, -3] });
  const ds = hero(scene, 'ds', [3.4, 0, 0.5], -0.4); const gpt = hero(scene, 'gpt', [-3.4, 0, 0.5], 0.4);
  const r1 = P.label(scene, 'R1 — БЕСПЛАТНО', [3.4, 3.0, 0.5], { bg: '#4ab0ff', fg: '#fff', size: 0.5 }); r1.visible = false;
  scr.material.color.set('#e0e0e0');
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 900), ph, scr, fans, ds, gpt, r1, sky, bloom: 0.2, exposure: 0.95 };
  st.rank = (k) => scr.userData.draw((x, w, h) => phoneRank(x, w, h, k), Math.round(k * 60));
  st.rank(0);
  return st;
}

// ================= БИРЖА =================
export function stock() {
  const scene = new T.Scene(); scene.background = new T.Color('#141a2a'); scene.fog = new T.Fog('#141a2a', 20, 60);
  const L = lights(scene, { hemi: ['#c8d8ff', '#2a2030', 0.9], sun: ['#ffffff', 1.4, [4, 12, 10]], shadowSize: 14 });
  box(40, 0.2, 40, '#3a3340', { parent: scene, pos: [0, -0.1, 0], outline: 0 });
  cyl(9, 9, 0.02, '#5a2e3a', { parent: scene, pos: [0, 0.01, 2], outline: 0, seg: 48 });
  // большой экран
  const big = screen(scene, 12, 5.4, [0, 4.2, -6], 1280);
  box(12.4, 5.8, 0.3, '#0b0d14', { parent: scene, pos: [0, 4.2, -6.2], outline: 0.01 });
  // бегущая строка
  const tick = screen(scene, 12.4, 0.5, [0, 1.15, -5.9], 2048);
  // столы трейдеров с мониторами
  const mons = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const x = -6 + i * 3, z = -2 + row * 2.6; box(2.4, 0.08, 0.9, '#5a4a3c', { parent: scene, pos: [x, 0.78, z], outline: 0.03 }); box(2.3, 0.7, 0.8, '#4a3a2e', { parent: scene, pos: [x, 0.37, z], outline: 0.02 });
    for (const dx of [-0.55, 0.55]) { const m = screen(scene, 0.9, 0.55, [x + dx, 1.25, z - 0.2], 128); box(0.95, 0.6, 0.04, '#141419', { parent: scene, pos: [x + dx, 1.25, z - 0.23], outline: 0.03 }); mons.push(m); }
  }
  const brokers = crowd(scene, 16, [-7, 7, -1.2, 6.5], { seed: 21, scale: 0.55, face: [0, -6] });
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 200), big, tick, mons, brokers, bloom: 0.35, exposure: 1.0 };
  st.chart = (k, crash) => big.userData.draw((x, w, h) => {
    x.fillStyle = '#0d1220'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 2; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * h / 6); x.lineTo(w, i * h / 6); x.stroke(); }
    x.fillStyle = '#fff'; x.font = '900 64px Montserrat'; x.textAlign = 'left'; x.fillText('NVIDIA', 40, 90);
    const pts = []; const rr = rng(4); let v = 0.35;
    for (let i = 0; i <= 100; i++) { v += (rr() - 0.45) * 0.02; let y = v; if (i > 70) y = v + (i - 70) / 30 * 0.45 * crash; pts.push([60 + i / 100 * (w - 120), h * (0.25 + y)]); }
    const m = Math.floor(clamp(k) * 100);
    x.strokeStyle = crash > 0.2 ? '#ff4a4a' : '#4cff8a'; x.lineWidth = 10; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= m; i++) i ? x.lineTo(...pts[i]) : x.moveTo(...pts[i]); x.stroke();
    if (crash > 0.5) { x.fillStyle = '#ff4a4a'; x.font = '900 110px Montserrat'; x.textAlign = 'right'; x.fillText('−589 МЛРД $', w - 50, 120); }
  }, Math.round(k * 50) + '_' + Math.round(crash * 10));
  st.ticker = (t) => tick.userData.draw((x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.font = '900 60px Montserrat'; x.textBaseline = 'middle'; const s = 'NVDA ▼ 17%   ·   ASML ▼ 7%   ·   NASDAQ ▼ 3%   ·   DEEPSEEK R1   ·   '; const tw = x.measureText(s).width; const off = -(t * 300) % tw; for (let k = -1; k < 4; k++) { x.fillStyle = '#ff5a5a'; x.fillText(s, off + k * tw, h / 2); } }, Math.round(t * 15));
  st.monitors = (red) => mons.forEach((m, i) => m.userData.draw((x, w, h) => { x.fillStyle = '#0d1220'; x.fillRect(0, 0, w, h); x.strokeStyle = red ? '#ff4a4a' : '#4cff8a'; x.lineWidth = 6; x.beginPath(); for (let j = 0; j < 10; j++) { const y = red ? 20 + j * 8 + (j * 37 % 11) : 90 - j * 6 + (j * 37 % 11); j ? x.lineTo(j * 14, y) : x.moveTo(0, y); } x.stroke(); }, red));
  st.chart(0, 0); st.monitors(false);
  return st;
}

// ================= ДОСКА УЛИК =================
export function evidence() {
  const scene = new T.Scene(); scene.background = new T.Color('#2a2230');
  const L = lights(scene, { hemi: ['#ffe6c8', '#3a2a30', 0.7], sun: null });
  const lamp = new T.SpotLight('#ffd9a0', 22, 20, 0.7, 0.5, 1.2); lamp.position.set(0, 6, 4); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); scene.add(lamp); scene.add(lamp.target); lamp.target.position.set(0, 2, -2);
  box(20, 0.2, 14, '#5a4636', { parent: scene, pos: [0, -0.1, 0], outline: 0 });
  box(20, 7, 0.2, '#3d3446', { parent: scene, pos: [0, 3.5, -3], outline: 0 });
  // пробковая доска
  const cork = screen(scene, 6.4, 3.6, [0, 2.6, -2.85], 1024, { emissive: false });
  box(6.7, 3.9, 0.1, '#7a4a2c', { parent: scene, pos: [0, 2.6, -2.92], outline: 0.01 });
  cork.userData.draw((x, w, h) => {
    x.fillStyle = '#c49a6a'; x.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(90,60,30,${r() * 0.25})`; x.fillRect(r() * w, r() * h, 3, 3); }
    const card = (cx, cy, t1, t2, c) => { x.save(); x.translate(cx, cy); x.rotate((r() - .5) * 0.12); x.fillStyle = '#fff'; x.fillRect(-150, -100, 300, 200); x.fillStyle = c; x.fillRect(-135, -85, 270, 110); x.fillStyle = '#141419'; x.font = '900 34px Montserrat'; x.textAlign = 'center'; x.fillText(t1, 0, 70); x.fillStyle = '#fff'; x.font = '900 40px Montserrat'; x.fillText(t2, 0, -20); x.restore(); x.fillStyle = '#e03a2a'; x.beginPath(); x.arc(cx, cy - 95, 10, 0, 7); x.fill(); };
    card(200, 170, 'ДЕК 2024', '«Я ChatGPT»', '#2f6fe0'); card(820, 160, 'ФЕВ 2026', 'ПИСЬМО', '#e05a5a'); card(510, 420, 'ЯНВ 2025', 'ДИСТИЛЛЯЦИЯ?', '#7a5ad6');
    x.strokeStyle = '#d42a2a'; x.lineWidth = 5; x.beginPath(); x.moveTo(200, 75); x.lineTo(510, 325); x.lineTo(820, 65); x.stroke();
  });
  // стол + ДИПСИК с табличкой
  box(3, 0.1, 1.2, '#8b5a3c', { parent: scene, pos: [0, 0.8, 0.6], outline: 0.03 }); box(2.9, 0.75, 1.1, '#6a3e26', { parent: scene, pos: [0, 0.38, 0.6], outline: 0.02 });
  const ds = hero(scene, 'ds', [0, 0, 1.6], Math.PI);
  const sign = P.label(scene, '«Я ChatGPT»', [0, 2.6, 1.0], { bg: '#ffffff', size: 0.55 }); sign.visible = false;
  const q = P.label(scene, 'КТО ТЫ?', [-1.8, 2.3, 1.2], { bg: '#ffd84a', size: 0.45 }); q.visible = false;
  // смеющиеся одноклассники
  const kids = crowd(scene, 10, [-5, 5, 2.4, 5], { seed: 33, scale: 0.55, face: [0, 1.2] });
  const st = { scene, camera: new T.PerspectiveCamera(38, 16 / 9, 0.1, 200), ds, sign, q, kids, lamp, bloom: 0.4, exposure: 1.1 };
  return st;
}

// ================= ОКЕАН ТЕКСТОВ ИИ =================
export function ocean() {
  const scene = new T.Scene(); const sky = makeSky(scene, { top: '#2a5aa8', bottom: '#ffd0a0' }); scene.fog = new T.Fog('#ffd8b8', 30, 160);
  const L = lights(scene, { hemi: ['#fff4e0', '#3a5a7a', 1.1], sun: ['#ffd8a0', 2.2, [-20, 18, -10]], shadowSize: 20 });
  const water = new T.Mesh(new T.PlaneGeometry(400, 400, 80, 80), new T.MeshToonMaterial({ color: '#2f86c9', gradientMap: M('#fff').gradientMap })); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const sheets = paperSheets(scene, 700, 12, '#fffdf2'); const r = rng(5); const info = [];
  for (let i = 0; i < 700; i++) info.push({ x: (r() - .5) * 70, z: -r() * 70 + 8, ph: r() * 6.28, ry: r() * 6.28, s: 2 + r() * 2.5 });
  // логотип-облачко «ИИ» на листках: метки
  const tags = []; for (let i = 0; i < 8; i++) { const tg = P.label(scene, 'текст от ИИ', [(-3.5 + i) * 3.2, 2.2, -4 - (i % 3) * 5], { bg: '#ffffff', size: 0.5 }); tags.push(tg); }
  // остров с ДИПСИКОМ-сетью, который черпает воду сачком
  const isl = group(scene, [0, 0, 2]); cyl(3, 3.6, 1, '#e8d39a', { parent: isl, pos: [0, 0.2, 0], outline: 0.02, seg: 32 }); tree(isl, [-1.6, 0.7, -0.8], 1.4, 3);
  const ds = hero(isl, 'ds', [0.6, 0.7, 0.4], 0.3); const net = group(null); cyl(0.015, 0.015, 1.6, '#8b5a3c', { parent: net, pos: [0, -0.8, 0], outline: 0 }); const ring = new T.Mesh(new T.TorusGeometry(0.25, 0.02, 6, 20), M('#555')); ring.position.y = -1.65; net.add(ring); ds.userData.J.handR.add(net);
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 900), sheets, info, water, tags, ds, net, bloom: 0.45, exposure: 1.0 };
  const o = new T.Object3D();
  st.anim = (t) => { info.forEach((p, i) => { o.position.set(p.x, 0.08 + Math.sin(t * 1.3 + p.ph) * 0.06, p.z); o.rotation.set(-Math.PI / 2 + Math.sin(t + p.ph) * 0.1, 0, p.ry + t * 0.05); o.scale.setScalar(p.s); o.updateMatrix(); sheets.setMatrixAt(i, o.matrix); }); sheets.instanceMatrix.needsUpdate = true; };
  st.anim(0);
  return st;
}

// ================= КАПИТОЛИЙ (письмо Конгрессу) =================
export function capitol() {
  const scene = new T.Scene(); const sky = makeSky(scene, { top: '#5a9ae8', bottom: '#ffe6c8' }); scene.fog = new T.Fog('#ffe6d0', 40, 200);
  const L = lights(scene, { hemi: ['#fff4e0', '#5a6a50', 0.9], sun: ['#ffe6c0', 2.2, [-20, 25, 20]], shadowSize: 30 });
  box(300, 0.1, 300, '#6fa04f', { parent: scene, pos: [0, -0.05, 0], outline: 0, shadow: false });
  grass(scene, [-40, 40, -10, 40], 2500, 17); flowers(scene, [-40, 40, -10, 40], 400, 9);
  box(4, 0.05, 60, '#e8e0d0', { parent: scene, pos: [0, 0.02, 20], outline: 0, shadow: false });
  const b = group(scene, [0, 0, -16]);
  box(40, 1.2, 12, '#f4f1ea', { parent: b, pos: [0, 0.6, 0], outline: 0.01 });
  box(36, 8, 10, '#f4f1ea', { parent: b, pos: [0, 5.2, -0.5], outline: 0.01 });
  for (let i = 0; i < 12; i++) cyl(0.4, 0.45, 7, '#ffffff', { parent: b, pos: [-11 + i * 2, 4.7, 5], outline: 0.03 });
  const tri = new T.Mesh(new T.CylinderGeometry(0.01, 13, 3, 3), M('#f4f1ea')); tri.rotation.set(Math.PI / 2, 0, 0); tri.scale.set(1, 0.5, 1); tri.position.set(0, 9.7, 5.2); b.add(tri);
  cyl(6, 6.5, 4, '#f4f1ea', { parent: b, pos: [0, 11, -1], outline: 0.02, seg: 32 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; cyl(0.2, 0.2, 3.6, '#ffffff', { parent: b, pos: [Math.cos(a) * 6.3, 11, -1 + Math.sin(a) * 6.3], outline: 0.05, seg: 8 }); }
  mesh(new T.SphereGeometry(6, 32, 16, 0, 6.29, 0, 1.57), '#f8f6f0', { parent: b, pos: [0, 13, -1], outline: 0.015 });
  cyl(0.8, 1, 2.5, '#f4f1ea', { parent: b, pos: [0, 19.8, -1], outline: 0.04 });
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) tree(scene, [sx * (6 + i * 4), 0, 4 + (i % 2) * 6], 2 + (i % 3) * 0.4, i + 30);
  const sign = P.label(scene, 'КОНГРЕСС США', [0, 11.2, -9], { bg: '#ffd84a', size: 1.4 });
  // конверт
  const env = group(scene, [0, 3, 14]); box(1.6, 1.0, 0.06, '#fff8e6', { parent: env, outline: 0.04 }); const flap = new T.Mesh(new T.CylinderGeometry(0.01, 0.92, 0.5, 3), M('#f0e4c8')); flap.rotation.set(Math.PI / 2, 0, Math.PI); flap.scale.set(1, 1, 1); flap.position.set(0, 0.25, 0.04); env.add(flap); sph(0.1, '#c0392b', { parent: env, pos: [0, 0.05, 0.06], outline: 0.08 });
  const memo = P.label(scene, 'OpenAI → Конгресс: «нас списывали»', [0, 4.6, 14], { bg: '#ffd84a', size: 0.5 }); memo.visible = false;
  // двери-посредники и фигурки в капюшонах
  const doors = []; for (let i = 0; i < 3; i++) { const d = group(scene, [-6 + i * 6, 0, 22]); box(1.6, 2.6, 0.2, ['#7a5ad6', '#e05a5a', '#3fb8b0'][i], { parent: d, pos: [0, 1.3, 0], outline: 0.02 }); box(1.1, 2.1, 0.22, '#141419', { parent: d, pos: [0, 1.1, 0], outline: 0 }); P.label(d, 'ПОСРЕДНИК', [0, 3.0, 0], { bg: '#ffd84a', size: 0.35 }); doors.push(d); }
  const hoods = []; for (let i = 0; i < 9; i++) { const c = makeChar({ shirt: '#3b3f4a', hood: true, style: 'beanie', hatColor: '#2a2d36', pants: '#22252c', glasses: true, scale: 0.5 }); scene.add(c); hoods.push(c); }
  const notProven = P.label(scene, 'НЕ ДОКАЗАНО', [0, 4, 18], { bg: '#ff5a4a', fg: '#fff', size: 1.1 }); notProven.visible = false;
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 900), env, flap, memo, doors, hoods, notProven, bloom: 0.25, exposure: 0.82 };
  return st;
}

// ================= ЛАБОРАТОРИЯ: глобус, Nature, тренировка, ценники =================
export function lab() {
  const scene = new T.Scene(); scene.background = new T.Color('#1b2340'); scene.fog = new T.Fog('#1b2340', 30, 90);
  const L = lights(scene, { hemi: ['#d8e4ff', '#3a3050', 1.0], sun: ['#fff0d8', 1.8, [-10, 16, 10]], shadowSize: 22 });
  box(80, 0.2, 80, '#3a4466', { parent: scene, pos: [0, -0.1, 0], outline: 0 });
  for (let i = -40; i <= 40; i += 2) { box(0.04, 0.004, 80, '#4a5680', { parent: scene, pos: [i, 0.003, 0], outline: 0, shadow: false }); box(80, 0.004, 0.04, '#4a5680', { parent: scene, pos: [0, 0.003, i], outline: 0, shadow: false }); }
  // станция 1: глобус (x=0,z=0)
  const globeTex = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#2f86c9'; x.fillRect(0, 0, w, h); x.fillStyle = '#6fbf5a'; const r = rng(2); for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(r() * w, 30 + r() * (h - 60), 20 + r() * 50, 10 + r() * 30, r() * 3, 0, 7); x.fill(); } });
  const globe = new T.Mesh(new T.SphereGeometry(2.2, 48, 32), new T.MeshToonMaterial({ map: globeTex, gradientMap: M('#fff').gradientMap })); globe.position.set(0, 3.2, 0); globe.castShadow = true; scene.add(globe);
  cyl(1.2, 1.6, 0.4, '#8a8f99', { parent: scene, pos: [0, 0.2, 0], outline: 0.03 });
  const cubeM = new T.MeshStandardMaterial({ color: '#4ab0ff', emissive: '#2a80ff', emissiveIntensity: 1.6 });
  const cube = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 0.6), cubeM); scene.add(cube);
  const copies = []; for (let i = 0; i < 18; i++) { const c = new T.Mesh(new T.BoxGeometry(0.25, 0.25, 0.25), cubeM); scene.add(c); copies.push(c); }
  const world = crowd(scene, 18, [5, 7], { seed: 41, scale: 0.5, face: [0, 0], ring: true });
  const ds = hero(scene, 'ds', [0, 0, 3.2], 0);
  const free = P.label(scene, 'ОТКРЫТАЯ МОДЕЛЬ · СКАЧАЙ СЕБЕ', [0, 6.2, 0], { bg: '#4ab0ff', fg: '#fff', size: 0.6 });
  // станция 2: журнал Nature (x=16)
  const s2 = group(scene, [16, 0, 0]);
  const book = group(s2, [0, 0, 0]); box(4, 5.2, 0.6, '#c0392b', { parent: book, pos: [0, 2.8, 0], outline: 0.02 });
  const cover = screen(book, 3.6, 4.8, [0, 2.8, 0.31], 512, { emissive: false });
  cover.userData.draw((x, w, h) => { x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0392b'; x.fillRect(0, 0, w, 150); x.fillStyle = '#fff'; x.font = '900 110px Georgia'; x.textAlign = 'center'; x.fillText('nature', w / 2, 112); x.fillStyle = '#141419'; x.font = '900 46px Montserrat'; x.fillText('DeepSeek-R1', w / 2, 260); x.font = '700 30px Arial'; x.fillText('сентябрь 2025', w / 2, 310); for (let i = 0; i < 9; i++) { x.fillStyle = '#9aa4b5'; x.fillRect(60, 380 + i * 28, w - 120 - (i % 3) * 40, 10); } });
  const sci = crowd(s2, 8, [3, 4.5], { seed: 51, scale: 0.5, face: [0, 0], ring: true });
  sci.forEach(c => { const lp = group(null); cyl(0.01, 0.01, 0.15, '#333', { parent: lp, pos: [0, -0.08, 0], outline: 0 }); const ring = new T.Mesh(new T.TorusGeometry(0.06, 0.012, 6, 16), M('#333')); lp.add(ring); c.userData.J.handR.add(lp); lp.position.set(0, -0.08, 0.06); });
  const stamp = P.label(s2, 'ПРОВЕРЕНО УЧЁНЫМИ', [0, 3.0, 0.8], { bg: '#4cd964', size: 0.7 }); stamp.visible = false;
  // станция 3: тренировка (x=32)
  const s3 = group(scene, [32, 0, 0]);
  box(2.4, 0.08, 1.0, '#d9a066', { parent: s3, pos: [0, 0.78, 0], outline: 0.03 }); box(2.3, 0.75, 0.9, '#a8703f', { parent: s3, pos: [0, 0.38, 0], outline: 0.02 });
  const ds3 = hero(s3, 'ds', [0, 0, 0.9], Math.PI);
  const task = screen(s3, 4.4, 2.2, [0, 3.0, -1.4], 1024);
  const stars = []; for (let i = 0; i < 16; i++) { const s = P.label(s3, i % 4 === 1 ? '✗' : '★', [-3.5 + (i % 8) * 1.0, 4.8 + Math.floor(i / 8) * 0.9, -1.2], { bg: i % 4 === 1 ? '#ff5a4a' : '#4cd964', fg: '#fff', size: 0.6 }); s.visible = false; stars.push(s); }
  // станция 4: ценники (x=48)
  const s4 = group(scene, [48, 0, 0]);
  const tagSmall = group(s4, [-2.5, 0, 0]); box(1.4, 0.9, 0.1, '#4cd964', { parent: tagSmall, pos: [0, 1.2, 0], outline: 0.04 }); P.label(tagSmall, '294 тыс. $', [0, 1.2, 0.08], { bg: '#4cd964', size: 0.4 }); P.label(tagSmall, 'R1', [0, 0.4, 0.2], { bg: '#ffffff', size: 0.35 });
  const tagMid = group(s4, [-0.2, 0, 0]); box(1.8, 1.3, 0.1, '#ffd84a', { parent: tagMid, pos: [0, 1.4, 0], outline: 0.04 }); P.label(tagMid, '+ ~6 млн $', [0, 1.4, 0.08], { bg: '#ffd84a', size: 0.42 }); P.label(tagMid, 'база', [0, 0.4, 0.2], { bg: '#ffffff', size: 0.35 });
  const tagBig = group(s4, [3.4, 0, -1.5]); box(4.2, 3.6, 0.2, '#ff7a5a', { parent: tagBig, pos: [0, 2.6, 0], outline: 0.02 }); P.label(tagBig, '> 100 млн $', [0, 2.6, 0.12], { bg: '#ff7a5a', fg: '#fff', size: 0.8 }); P.label(tagBig, 'GPT-4', [0, 0.4, 0.3], { bg: '#ffffff', size: 0.45 });
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 300), globe, cube, copies, world, ds, free, book, sci, stamp, ds3, task, stars, tagSmall, tagMid, tagBig, bloom: 0.8, exposure: 1.05 };
  st.drawTask = (n, ok) => task.userData.draw((x, w, h) => { x.fillStyle = '#10192e'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 110px Montserrat'; x.textAlign = 'center'; x.fillText(['17 × 3 = ?', '2x + 4 = 10', '√144 = ?', '9 · 9 = ?'][n % 4], w / 2, h * 0.45); x.fillStyle = ok ? '#4cd964' : '#ff5a4a'; x.font = '900 90px Montserrat'; x.fillText(ok === null ? '...' : ok ? 'ВЕРНО +1' : 'ОШИБКА', w / 2, h * 0.82); }, n + '_' + ok);
  st.drawTask(0, null);
  return st;
}

// ================= СУД (иск NYT) =================
export function court() {
  const scene = new T.Scene(); scene.background = new T.Color('#3a2a22');
  const L = lights(scene, { hemi: ['#ffe8c8', '#4a3020', 0.9], sun: ['#ffe0b0', 2.0, [-6, 10, 8]], shadowSize: 10 });
  box(16, 0.2, 12, '#8a5a3a', { parent: scene, pos: [0, -0.1, 0], outline: 0 });
  box(16, 6, 0.2, '#6a4430', { parent: scene, pos: [0, 3, -4], outline: 0 });
  for (let i = 0; i < 6; i++) box(0.3, 6, 0.3, '#5a3826', { parent: scene, pos: [-7 + i * 2.8, 3, -3.85], outline: 0.02 });
  box(4.4, 1.5, 1.2, '#5a3826', { parent: scene, pos: [0, 0.75, -2.6], outline: 0.02 }); box(4.6, 0.12, 1.4, '#7a4a2c', { parent: scene, pos: [0, 1.56, -2.6], outline: 0.02 });
  const judge = makeChar({ shirt: '#141419', pants: '#141419', style: 'bob', hair: '#e8e8e8', glasses: true }); judge.position.set(0, 0.6, -3.3); scene.add(judge);
  const gavel = group(null); cyl(0.07, 0.07, 0.22, '#8b5a3c', { parent: gavel, rot: [0, 0, Math.PI / 2], outline: 0.05 }); cyl(0.015, 0.015, 0.3, '#8b5a3c', { parent: gavel, pos: [0, -0.15, 0], outline: 0 }); judge.userData.J.handR.add(gavel); gavel.position.set(0, -0.1, 0.05);
  const gpt = hero(scene, 'gpt', [-1.6, 0, 0.8], 0.4);
  const rep = makeChar({ shirt: '#e8e2d4', pants: '#4a4a52', style: 'spiky', hair: '#5a2e1e', scale: 1 }); rep.position.set(1.8, 0, 0.8); rep.rotation.y = -0.5; scene.add(rep);
  const paper = screen(scene, 0.9, 1.15, [0, 0, 0], 256, { emissive: false }); rep.userData.J.handR.add(paper); paper.position.set(-0.1, -0.15, 0.2); paper.rotation.set(-0.3, -0.4, 0);
  paper.userData.draw((x, w, h) => { x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, w, h); x.fillStyle = '#141419'; x.font = '900 25px Georgia'; x.textAlign = 'center'; x.fillText('The New York Times', w / 2, 40); x.fillRect(16, 52, w - 32, 3); x.font = '900 34px Montserrat'; x.fillText('ИСК', w / 2, 110); for (let i = 0; i < 10; i++) { x.fillStyle = '#9aa4b5'; x.fillRect(20, 140 + i * 15, w - 40 - (i % 3) * 30, 6); } });
  const lbl = P.label(scene, 'ИСК: «УЧИЛИСЬ НА НАШИХ ТЕКСТАХ»', [0, 3.6, -1.5], { bg: '#ffd84a', size: 0.5 }); lbl.visible = false;
  const audience = crowd(scene, 12, [-6, 6, 3, 5.5], { seed: 61, scale: 0.6, face: [0, -2] });
  const st = { scene, camera: new T.PerspectiveCamera(38, 16 / 9, 0.1, 200), judge, gpt, rep, lbl, audience, bloom: 0.4, exposure: 1.05 };
  return st;
}
