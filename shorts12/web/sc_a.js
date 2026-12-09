// Сцены глав 0–2: город, комната Гоши, диспетчерская/энергосистема, карта, лифт, метро, перекрёсток, лестница
import { T, mesh, box, sph, cyl, cap, group, M, rng, canvasTex, clamp, lerp, smooth } from './lib.js';
import { makeSky, makeCity, makePanelBuilding, FLOOR_H, tree, pine, streetLamp, car, bench, makeRoom } from './world.js';
import * as P from './props.js';
import { lights, hero, CAST } from './common.js';
import { makeChar, makeCat } from './chars.js';

// ---------- ночной город вокруг 17-этажки ----------
export function city() {
  const scene = new T.Scene();
  const sky = makeSky(scene, { top: '#16234a', bottom: '#d9845e', stars: 0 });
  scene.fog = new T.Fog('#3a3550', 60, 260);
  const L = lights(scene, { hemi: ['#9fb4ff', '#3a3040', 0.9], sun: ['#ffc89a', 1.1, [-40, 30, 50]], shadowSize: 40 });
  const cityObj = makeCity(scene, { seed: 5, free: 34, maxH: 55, corridor: (x, z) => z > 0 && Math.abs(x) < 55 });
  const home = makePanelBuilding(scene, { floors: 17, sections: 3 });
  // двор
  const yard = group(scene);
  box(60, 0.05, 30, '#5d6b52', { parent: yard, pos: [0, 0.03, 20], outline: 0, shadow: false });
  box(40, 0.06, 4, '#8f8a80', { parent: yard, pos: [0, 0.04, 8], outline: 0, shadow: false });
  const lamps = [];
  for (let i = 0; i < 6; i++) lamps.push(streetLamp(yard, [-20 + i * 8, 0, 10.5]));
  const r = rng(9);
  for (let i = 0; i < 14; i++) tree(yard, [-28 + r() * 56, 0, 14 + r() * 14], 0.9 + r() * 0.5, i);
  // парк перед домом (коридор обзора): деревья, дорожки, низкие дома
  box(110, 0.04, 110, '#56704a', { parent: yard, pos: [0, 0.02, 90], outline: 0, shadow: false });
  for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 100, z = 32 + r() * 100; if (Math.abs(x) < 4) continue; (i % 4 ? tree : pine)(yard, [x, 0, z], 1.1 + r() * 0.8, 50 + i); }
  box(5, 0.05, 110, '#a89f90', { parent: yard, pos: [0, 0.05, 90], outline: 0, shadow: false });
  for (let i = 0; i < 10; i++) lamps.push(streetLamp(yard, [3.5, 0, 34 + i * 10]));
  const cars = []; const cc = ['#d9534f', '#4a7fc1', '#f0ad4e', '#e8e8e8', '#5cb85c', '#333'];
  for (let i = 0; i < 8; i++) cars.push(car(yard, [-21 + i * 5.5, 0, 13], cc[i % 6], Math.PI / 2 * (i % 2 ? 1 : -1)));
  bench(yard, [-6, 0, 10.5]); bench(yard, [6, 0, 10.5]);
  // волна отключения: power(t) задаёт шот, origin — точка
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.5, 900), sky, cityObj, home, lamps, cars, bloom: 0.9, exposure: 1.0 };
  st.setPower = (front, origin = [120, -120], width = 25) => {
    // front: радиус фронта гашения (м). Всё ближе к origin, чем front, — погасло
    const dist = (x, z) => Math.hypot(x - origin[0], z - origin[1]);
    cityObj.setLights(b => b.mesh.position && clamp((dist(b.x, b.z) - front) / width + 1 + (b.phase - 0.5) * 0.4));
    const kh = clamp((dist(0, 0) - front) / width + 1);
    home.setLights(w => clamp(kh + (w.phase - 0.5) * 0.6));
    lamps.forEach(l => l.userData.set(kh));
  };
  st.setPower(-1e9);
  return st;
}

// ---------- комната Гоши (14 этаж), за окном — настоящий город ----------
export function room() {
  const scene = new T.Scene();
  const sky = makeSky(scene, { top: '#16234a', bottom: '#c97a5a', stars: 0 });
  const y0 = 13 * FLOOR_H;
  const L = lights(scene, { hemi: ['#b9c4ff', '#40303a', 0.55], sun: ['#ffd1a0', 0.0, [-5, 8, 6]], shadowSize: 6 });
  const cityObj = makeCity(scene, { seed: 12, free: 14, R: 160 });
  cityObj.group.position.set(0, 0, -30);
  const rg = group(scene, [0, y0, 0]);
  makeRoom(rg, { w: 8, d: 6, h: 3, wall: '#8fb8c9', wall2: '#e3b68f', floor: '#b97f50', windowAt: [-0.6, 1.6, 2.6, 1.8] });
  // мебель
  const dsk = P.desk(rg, [-2.6, 0, -2.2]);
  const rtr = P.router(rg, [-2.0, 0.79, -2.35]);
  const sf = P.sofa(rg, [1.9, 0, -2.2], '#5a6fb5');
  const lamp = P.floorLamp(rg, [3.4, 0, -2.4]);
  const fr = P.fridge(rg, [-3.5, 0, 0.6], Math.PI / 2);
  const sk = P.sink(rg, [-3.55, 0, 2.0]); sk.rotation.y = Math.PI / 2;
  // ковёр, полка, растение, постер
  cyl(1.6, 1.6, 0.02, '#e0c27a', { parent: rg, pos: [0.5, 0.01, 0.2], outline: 0, seg: 40 });
  box(1.4, 0.06, 0.3, '#8b5a3c', { parent: rg, pos: [2.0, 2.1, -2.85], outline: 0.03 });
  ['#e05a5a', '#5a8ee0', '#f2c14e', '#5ab87a', '#b36ad6'].forEach((c, i) => box(0.14, 0.38, 0.24, c, { parent: rg, pos: [1.5 + i * 0.2, 2.32, -2.85], outline: 0.05 }));
  const poster = canvasTex(256, 320, (x, w, h) => { x.fillStyle = '#1e2a44'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(w / 2, 130, 70, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 40px Montserrat'; x.textAlign = 'center'; x.fillText('GAME', w / 2, 270); });
  const pm = new T.Mesh(new T.PlaneGeometry(0.8, 1.0), new T.MeshToonMaterial({ map: poster, gradientMap: M('#fff').gradientMap })); pm.position.set(-3.88, 1.8, -1.2); pm.rotation.y = Math.PI / 2; rg.add(pm);
  const plant = group(rg, [3.4, 0, 1.6]); cyl(0.25, 0.2, 0.45, '#e07a3f', { parent: plant, pos: [0, 0.22, 0], outline: 0.05 });
  for (let i = 0; i < 7; i++) { const l = sph(0.2, '#4f9d4a', { parent: plant, pos: [Math.cos(i) * 0.2, 0.7 + i * 0.07, Math.sin(i) * 0.2], outline: 0.06, seg: 12 }); l.scale.set(0.5, 1.4, 0.5); l.rotation.z = Math.cos(i * 2) * 0.5; }
  // потолочная лампа (свет комнаты)
  const ceil = new T.PointLight('#ffe2b0', 0, 12, 1.2); ceil.position.set(0, 2.7, 0); ceil.castShadow = true; ceil.shadow.mapSize.set(1024, 1024); ceil.shadow.bias = -0.002; rg.add(ceil);
  const shadeM = new T.MeshBasicMaterial({ color: '#fff3d0' }); const shade = new T.Mesh(new T.SphereGeometry(0.22, 20, 12, 0, 7, 0, 1.6), shadeM); shade.position.set(0, 2.85, 0); shade.rotation.x = Math.PI; rg.add(shade);
  // герои
  const g = makeChar(CAST.gosha); g.userData.who = 'gosha'; rg.add(g); g.position.set(0.3, 0, 0.6);
  const ph = P.phone(null, [0, 0, 0], { scale: 1.6 }); g.userData.J.handR.add(ph); ph.position.set(0, -0.06, 0.08); ph.rotation.set(-1.2, 0, 0);
  const cat = makeCat('#e8a24a'); rg.add(cat); cat.position.set(1.4, 0.77, -2.0); cat.scale.setScalar(0.9);
  // фонарь телефона
  const torch = new T.SpotLight('#f4f8ff', 0, 10, 0.5, 0.6, 1.3); torch.position.set(0, 0, 0.02); ph.add(torch); const tt = new T.Object3D(); tt.position.set(0, 0, 3); ph.add(tt); torch.target = tt;
  const st = { scene, camera: new T.PerspectiveCamera(38, 16 / 9, 0.05, 900), y0, rg, g, ph, cat, dsk, rtr, lamp, fr, sk, ceil, shadeM, torch, cityObj, sky, bloom: 0.75, exposure: 1.05 };
  st.setPower = (k, cityK = k) => {
    ceil.intensity = 14 * k; shadeM.color.set('#3a3a40').lerp(new T.Color('#fff3d0'), k);
    lamp.userData.set(k); rtr.userData.set(k); dsk.userData.scrMat.color.set('#0a0c12').lerp(new T.Color('#4a8fe0'), k);
    L.hemi.intensity = 0.25 + 0.6 * k;
    cityObj.setLights(b => clamp(cityK * 1.3 - b.phase * 0.3));
  };
  st.setPower(1);
  return st;
}

// ---------- диспетчерская Марины ----------
export function dispatch() {
  const scene = new T.Scene(); scene.background = new T.Color('#0f1626');
  lights(scene, { hemi: ['#a8c4ff', '#1a2030', 0.8], sun: ['#cfe0ff', 1.0, [3, 8, 6]], shadowSize: 8 });
  box(20, 0.2, 14, '#2a3346', { pos: [0, -0.1, 0], outline: 0, parent: scene });
  box(20, 7, 0.2, '#1e2638', { pos: [0, 3.5, -4.5], outline: 0, parent: scene });
  // видеостена со схемой сети
  const c = document.createElement('canvas'); c.width = 2048; c.height = 768; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const wall = new T.Mesh(new T.PlaneGeometry(12, 4.5), new T.MeshBasicMaterial({ map: tex })); wall.position.set(0, 3.2, -4.3); scene.add(wall);
  box(12.3, 4.8, 0.1, '#0a0d14', { pos: [0, 3.2, -4.42], outline: 0.01, parent: scene });
  const r = rng(4); const nodes = []; for (let i = 0; i < 26; i++) nodes.push([120 + r() * 1800, 90 + r() * 600, r()]);
  const edges = []; nodes.forEach((a, i) => { const d = nodes.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).sort((x, y) => x[0] - y[0]); edges.push([i, d[1][1]], [i, d[2][1]]); });
  const drawWall = (fail, hz = 50) => { const x = c.getContext('2d'); x.fillStyle = '#081020'; x.fillRect(0, 0, 2048, 768);
    x.strokeStyle = 'rgba(80,140,255,0.15)'; x.lineWidth = 1; for (let i = 0; i < 2048; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 768); x.stroke(); } for (let j = 0; j < 768; j += 64) { x.beginPath(); x.moveTo(0, j); x.lineTo(2048, j); x.stroke(); }
    const dead = i => nodes[i][0] / 2048 < fail;
    edges.forEach(([a, b]) => { x.strokeStyle = dead(a) || dead(b) ? '#5a1a22' : '#36d07a'; x.lineWidth = 6; x.beginPath(); x.moveTo(nodes[a][0], nodes[a][1]); x.lineTo(nodes[b][0], nodes[b][1]); x.stroke(); });
    nodes.forEach((n, i) => { x.fillStyle = dead(i) ? '#ff3b3b' : '#9cffc4'; x.beginPath(); x.arc(n[0], n[1], 16, 0, 7); x.fill(); });
    x.fillStyle = hz < 49.5 ? '#ff4b4b' : '#ffd84a'; x.font = '900 90px Montserrat'; x.textAlign = 'right'; x.fillText(hz.toFixed(2) + ' Гц', 2000, 110);
    tex.needsUpdate = true; };
  drawWall(0);
  // пульты
  for (let i = -1; i <= 1; i++) { const d = group(scene, [i * 3.2, 0, -1.6]); box(2.6, 0.9, 0.9, '#3a4560', { parent: d, pos: [0, 0.45, 0], outline: 0.02 });
    for (let k = 0; k < 3; k++) { box(0.7, 0.45, 0.04, '#111', { parent: d, pos: [-0.8 + k * 0.8, 1.2, -0.2], rot: [-0.15, 0, 0], outline: 0.04 }); const sm = new T.Mesh(new T.PlaneGeometry(0.64, 0.38), new T.MeshBasicMaterial({ color: ['#2b7cff', '#36d07a', '#ffb02e'][k] })); sm.position.set(-0.8 + k * 0.8, 1.2, -0.175); sm.rotation.x = -0.15; d.add(sm); } }
  const m = hero(scene, 'marina', [0.6, 0, 0.6], -0.2);
  const st = { scene, camera: new T.PerspectiveCamera(36, 16 / 9, 0.1, 200), m, drawWall, bloom: 0.8, exposure: 1.05 };
  return st;
}

// ---------- энергосистема: весы, 50 Гц, домино подстанций ----------
export function grid() {
  const scene = new T.Scene();
  const sky = makeSky(scene, { top: '#5d8fd8', bottom: '#f3d7b0', stars: 0 });
  scene.fog = new T.Fog('#e8d8c0', 40, 160);
  lights(scene, { hemi: ['#fff4e0', '#6a7a60', 0.9], sun: ['#ffe6c0', 2.0, [-10, 18, 12]], shadowSize: 22 });
  box(300, 0.2, 300, '#7fa05a', { pos: [0, -0.1, 0], outline: 0, parent: scene });
  const r = rng(21);
  for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 140, z = -20 - r() * 80; (i % 3 ? tree : pine)(scene, [x, 0, z], 1 + r() * 0.8, i); }
  // весы
  const scales = group(scene, [0, 0, 0]);
  cyl(0.25, 0.6, 3.2, '#8a8f99', { parent: scales, pos: [0, 1.6, 0], outline: 0.03 });
  const beam = group(scales, [0, 3.3, 0]); box(7, 0.18, 0.3, '#c9ced6', { parent: beam, outline: 0.03 });
  sph(0.3, '#ffd84a', { parent: scales, pos: [0, 3.3, 0.2], outline: 0.05 });
  const pans = [];
  for (const s of [-1, 1]) { const hang = group(beam, [3.3 * s, 0, 0]); for (const a of [0, 2.1, 4.2]) cyl(0.015, 0.015, 1.4, '#555', { parent: hang, pos: [Math.cos(a) * 0.5, -0.7, Math.sin(a) * 0.5], rot: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], outline: 0 });
    const pan = group(hang, [0, -1.4, 0]); cyl(1.1, 0.8, 0.2, '#aab0ba', { parent: pan, outline: 0.03, seg: 32 }); pans.push({ hang, pan }); }
  // на левой чаше — электростанция (труба + корпус), на правой — мини-город
  const plant = group(pans[0].pan, [0, 0.1, 0]); box(1.0, 0.6, 0.7, '#d0d4da', { parent: plant, pos: [0, 0.3, 0], outline: 0.04 }); cyl(0.12, 0.18, 1.2, '#e8e8e8', { parent: plant, pos: [0.3, 0.6, 0], outline: 0.06 }); box(0.6, 0.12, 0.6, '#c0392b', { parent: plant, pos: [0.3, 1.15, 0], outline: 0 });
  const mini = group(pans[1].pan, [0, 0.1, 0]); for (let i = 0; i < 7; i++) { const h = 0.3 + r() * 0.9; box(0.25, h, 0.25, ['#e6dccb', '#c9b8a0', '#b8c4c9'][i % 3], { parent: mini, pos: [-0.5 + (i % 4) * 0.33, h / 2, -0.2 + ((i / 4) | 0) * 0.4], outline: 0.06 }); }
  // гейдж 50 Гц
  const gauge = group(scene, [6, 0, 2.2]); gauge.rotation.y = -0.3;
  cyl(0.08, 0.1, 2.2, '#555', { parent: gauge, pos: [0, 1.1, 0], outline: 0.05 });
  const face = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#fbf6ea'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill(); x.lineWidth = 16; x.strokeStyle = '#141419'; x.stroke();
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.8 + i * 0.14); x.lineWidth = i === 5 ? 10 : 6; x.strokeStyle = i < 3 ? '#e04040' : '#141419'; x.beginPath(); x.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); x.lineTo(256 + Math.cos(a) * 235, 256 + Math.sin(a) * 235); x.stroke(); }
    x.fillStyle = '#141419'; x.font = '900 84px Montserrat'; x.textAlign = 'center'; x.fillText('50', 256, 330); x.font = '900 46px Montserrat'; x.fillText('Гц', 256, 390); });
  const gf = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ map: face })); gf.position.set(0, 3.1, 0.06); gauge.add(gf);
  cyl(1.05, 1.05, 0.1, '#333', { parent: gauge, pos: [0, 3.1, 0], rot: [Math.PI / 2, 0, 0], outline: 0.03, seg: 40 });
  const needle = group(gauge, [0, 3.1, 0.12]); box(0.06, 0.85, 0.02, '#e04040', { parent: needle, pos: [0, 0.4, 0], outline: 0 });
  // ряд подстанций-домино + ЛЭП
  const subs = [];
  for (let i = 0; i < 9; i++) {
    const s = group(scene, [-14 + i * 3.5, 0, -13 - Math.sin(i * 0.8) * 1.5]);
    const body = group(s); box(1.6, 2.4, 0.9, '#cfd5dd', { parent: body, pos: [0, 1.2, 0], outline: 0.03 });
    for (let k = 0; k < 3; k++) cyl(0.08, 0.08, 0.6, '#8a6a4a', { parent: body, pos: [-0.5 + k * 0.5, 2.7, 0], outline: 0.08 });
    const lm = new T.MeshBasicMaterial({ color: '#44ff88' }); const lamp = new T.Mesh(new T.SphereGeometry(0.16, 12, 8), lm); lamp.position.set(0, 1.9, 0.48); body.add(lamp);
    const zap = new T.Mesh(new T.IcosahedronGeometry(0.4, 0), new T.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0 })); zap.position.set(0, 2.9, 0); body.add(zap);
    subs.push({ s, body, lm, zap });
  }
  const st = { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 600), beam, pans, needle, subs, bloom: 0.35, exposure: 0.9 };
  st.setTilt = a => { beam.rotation.z = a; pans.forEach(p => p.hang.rotation.z = -a); };
  st.setHz = hz => { needle.rotation.z = -(hz - 50) * 0.5; };
  st.setFall = (k) => { // k: сколько подстанций упало (дробное)
    subs.forEach((o, i) => { const u = clamp(k - i); o.body.rotation.x = -smooth(u) * 1.45; o.body.position.z = smooth(u) * 0.2; o.lm.color.set(u > 0.05 ? '#ff3030' : '#44ff88'); o.zap.material.opacity = u > 0 && u < 0.6 ? (1 - u / 0.6) : 0; o.zap.scale.setScalar(1 + u * 2); });
  };
  st.setTilt(0); st.setFall(0); st.setHz(50);
  return st;
}

// ---------- карта: Москва 2005 / Пиренеи 2025 ----------
export function mapScene() {
  const scene = new T.Scene(); scene.background = new T.Color('#0d1424');
  lights(scene, { hemi: ['#c8d8ff', '#202838', 1.1], sun: ['#ffffff', 1.4, [4, 10, 8]], shadowSize: 10 });
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1280; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const table = new T.Mesh(new T.BoxGeometry(16, 0.3, 10), [M('#3a2a20'), M('#3a2a20'), new T.MeshToonMaterial({ map: tex, gradientMap: M('#fff').gradientMap }), M('#3a2a20'), M('#3a2a20'), M('#3a2a20')]);
  table.receiveShadow = true; scene.add(table);
  const r = rng(77); const dots = []; for (let i = 0; i < 1400; i++) dots.push([r(), r(), r()]);
  // контуры (условные): Подмосковье+соседи и Пиренейский п-ов
  const regions = {
    moscow: [{ n: 'МОСКВА', c: [0.5, 0.45], rx: 0.06, ry: 0.08 }, { n: 'ПОДМОСКОВЬЕ', c: [0.5, 0.45], rx: 0.2, ry: 0.24 }, { n: 'ТУЛЬСКАЯ', c: [0.47, 0.82], rx: 0.1, ry: 0.11 }, { n: 'КАЛУЖСКАЯ', c: [0.28, 0.72], rx: 0.1, ry: 0.11 }, { n: 'РЯЗАНСКАЯ', c: [0.75, 0.7], rx: 0.11, ry: 0.12 }],
  };
  const iberia = [[0.18, 0.2], [0.33, 0.16], [0.52, 0.17], [0.66, 0.22], [0.8, 0.2], [0.86, 0.3], [0.78, 0.42], [0.74, 0.56], [0.66, 0.72], [0.52, 0.84], [0.38, 0.86], [0.26, 0.8], [0.2, 0.68], [0.17, 0.5], [0.14, 0.34]];
  const portugal = [[0.18, 0.2], [0.26, 0.21], [0.27, 0.42], [0.24, 0.6], [0.26, 0.8], [0.2, 0.68], [0.17, 0.5], [0.14, 0.34]];
  const draw = (mode, dark) => { const x = c.getContext('2d'); const W = 2048, H = 1280;
    x.fillStyle = '#1b3a5c'; x.fillRect(0, 0, W, H);
    if (mode === 'moscow') {
      x.fillStyle = '#c9d8b0'; x.fillRect(0, 0, W, H);
      for (const g of regions.moscow.slice().reverse()) { x.beginPath(); x.ellipse(g.c[0] * W, g.c[1] * H, g.rx * W, g.ry * H, 0, 0, 7);
        x.fillStyle = g.n === 'МОСКВА' ? '#e8c890' : '#b8cc98'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#5a6a48'; x.stroke(); }
      for (const d of dots) { const px = d[0] * W, py = d[1] * H; const inside = regions.moscow.some(g => ((d[0] - g.c[0]) / g.rx) ** 2 + ((d[1] - g.c[1]) / g.ry) ** 2 < 1);
        if (!inside) continue; const off = d[2] < dark; x.fillStyle = off ? '#2a2a33' : '#ffcf5a'; x.beginPath(); x.arc(px, py, off ? 5 : 7, 0, 7); x.fill(); }
      x.font = '900 46px Montserrat'; x.textAlign = 'center'; x.fillStyle = '#141419';
      for (const g of regions.moscow) x.fillText(g.n, g.c[0] * W, (g.c[1] + (g.n === 'ПОДМОСКОВЬЕ' ? -0.17 : g.n === 'МОСКВА' ? 0.015 : 0)) * H);
    } else {
      const poly = (pts, fill) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] * W, p[1] * H) : x.moveTo(p[0] * W, p[1] * H)); x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = 8; x.strokeStyle = '#3a4a30'; x.stroke(); };
      x.fillStyle = '#c9d8b0'; x.beginPath(); x.moveTo(0.8 * W, 0.2 * H); x.lineTo(W, 0.05 * H); x.lineTo(W, 0); x.lineTo(0.55 * W, 0); x.lineTo(0.52 * W, 0.17 * H); x.closePath(); x.fill(); // Франция
      x.beginPath(); x.moveTo(0.3 * W, H); x.lineTo(0.42 * W, 0.92 * H); x.lineTo(0.7 * W, 0.95 * H); x.lineTo(0.75 * W, H); x.fill(); // Африка
      poly(iberia, '#e8d8a8'); poly(portugal, '#d8c898');
      const inPoly = (p, pts) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
      for (const d of dots) { if (!inPoly(d, iberia)) continue; const off = d[2] < dark; x.fillStyle = off ? '#2a2a33' : '#ffcf5a'; x.beginPath(); x.arc(d[0] * W, d[1] * H, off ? 5 : 7, 0, 7); x.fill(); }
      x.font = '900 64px Montserrat'; x.textAlign = 'center'; x.fillStyle = '#141419'; x.fillText('ИСПАНИЯ', 0.52 * W, 0.52 * H); x.font = '900 40px Montserrat'; x.fillText('ПОРТУГАЛИЯ', 0.215 * W, 0.47 * H);
      x.fillStyle = '#ffffff'; x.font = '900 44px Montserrat'; x.fillText('ФРАНЦИЯ', 0.82 * W, 0.09 * H); x.fillText('МАРОККО', 0.56 * W, 0.97 * H);
    }
    tex.needsUpdate = true; };
  draw('moscow', 0);
  // маленькие человечки по краям стола (смешные зрители)
  const crowd = []; for (let i = 0; i < 10; i++) { const cc = makeChar({ shirt: ['#e05a5a', '#5a8ee0', '#5ab87a', '#f2c14e', '#b36ad6'][i % 5], style: i % 2 ? 'spiky' : 'bob', hair: '#2a2320', scale: 0.35 }); cc.position.set(-7.5 + i * 1.65, 0.15, 5.4); cc.rotation.y = Math.PI; scene.add(cc); crowd.push(cc); }
  return { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 200), draw, crowd, bloom: 0.5 };
}

// ---------- застрявший лифт (разрез шахты) ----------
export function elevator() {
  const scene = new T.Scene(); scene.background = new T.Color('#141822');
  lights(scene, { hemi: ['#8090b0', '#101018', 0.7], sun: null });
  // шахта
  box(3.2, 20, 0.2, '#3a3f4a', { pos: [0, 5, -1.1], outline: 0, parent: scene });
  for (let f = -2; f < 5; f++) { box(3.2, 0.3, 2.4, '#4a505c', { pos: [0, f * 3, -2.2], outline: 0, parent: scene }); }
  for (const x of [-0.5, 0.5]) cyl(0.02, 0.02, 20, '#8a8f99', { pos: [x, 10, -0.2], outline: 0, parent: scene });
  const cab = P.elevatorCab(scene, [0, 1.6, 0]);
  const ppl = []; const cols = ['#5a8ee0', '#e05a5a', '#5ab87a'];
  for (let i = 0; i < 3; i++) { const c = makeChar({ shirt: cols[i], style: i === 1 ? 'bob' : 'spiky', hair: ['#2a2320', '#7a3b22', '#1a1a1a'][i], scale: 0.62 }); c.position.set(-0.45 + i * 0.45, 1.66, -0.2 + (i % 2) * 0.3); scene.add(c); ppl.push(c); }
  return { scene, camera: new T.PerspectiveCamera(38, 16 / 9, 0.1, 100), cab, ppl, bloom: 0.6 };
}

// ---------- метро: эскалатор и поезд в тоннеле ----------
export function metro() {
  const scene = new T.Scene(); scene.background = new T.Color('#0e0f14'); scene.fog = new T.Fog('#0e0f14', 12, 45);
  lights(scene, { hemi: ['#a0a8c0', '#202028', 0.6], sun: null });
  // эскалатор: наклонная лента с ступенями
  const esc = group(scene, [0, 0, 0]); esc.rotation.x = -0.52;
  box(2.2, 0.3, 30, '#3a3a42', { parent: esc, pos: [0, 0, -15], outline: 0 });
  for (let i = 0; i < 60; i++) box(1.4, 0.08, 0.45, '#6a6d75', { parent: esc, pos: [0, 0.2, -i * 0.5], outline: 0.02, shadow: false });
  for (const s of [-1, 1]) { box(0.2, 1.0, 30, '#c9a24a', { parent: esc, pos: [0.9 * s, 0.6, -15], outline: 0.01 }); box(0.12, 0.06, 30, '#222', { parent: esc, pos: [0.9 * s, 1.12, -15], outline: 0 }); }
  // лампы-фонари на балюстраде (гаснут)
  const lampMats = []; for (let i = 0; i < 12; i++) { const m = new T.MeshBasicMaterial({ color: '#fff0c0' }); const l = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.5, 10), m); l.position.set(0, 1.5, -2 - i * 2.4); esc.add(l); lampMats.push(m); }
  const emerg = []; for (let i = 0; i < 6; i++) { const pl = new T.PointLight('#ffb070', 0, 9); pl.position.set(0, 2, -2 - i * 5); esc.add(pl); emerg.push(pl); }
  const main = []; for (let i = 0; i < 5; i++) { const pl = new T.PointLight('#fff0d0', 6, 10); pl.position.set(0, 2.5, -2 - i * 6); esc.add(pl); main.push(pl); }
  // люди идут вверх пешком
  const ppl = []; const r = rng(31);
  for (let i = 0; i < 16; i++) { const c = makeChar({ shirt: ['#e05a5a', '#5a8ee0', '#5ab87a', '#f2c14e', '#b36ad6', '#ff8a3c'][i % 6], style: ['spiky', 'bob', 'beanie'][i % 3], hair: ['#2a2320', '#7a3b22', '#d8b060'][i % 3], scale: 0.55 }); c.userData.base = -1 - i * 1.6; c.userData.x = (r() - 0.5) * 0.7; esc.add(c); ppl.push(c); }
  return { scene, camera: new T.PerspectiveCamera(42, 16 / 9, 0.1, 100), esc, ppl, lampMats, emerg, main, bloom: 0.8 };
}

// ---------- перекрёсток без светофоров ----------
export function crossing() {
  const scene = new T.Scene();
  const sky = makeSky(scene, { top: '#5d8fd8', bottom: '#f6dcb4' });
  scene.fog = new T.Fog('#e6d6c0', 50, 200);
  lights(scene, { hemi: ['#fff4e0', '#6a6a70', 1.3], sun: ['#ffe6c0', 2.3, [-14, 22, 10]], shadowSize: 30 });
  box(200, 0.2, 200, '#8f8a80', { pos: [0, -0.1, 0], outline: 0, parent: scene });
  box(200, 0.02, 14, '#3a3d44', { pos: [0, 0.01, 0], outline: 0, parent: scene, shadow: false });
  box(14, 0.02, 200, '#3a3d44', { pos: [0, 0.012, 0], outline: 0, parent: scene, shadow: false });
  for (let i = -6; i <= 6; i++) { if (Math.abs(i) < 2) continue; box(2, 0.02, 0.3, '#f0f0f0', { pos: [i * 6, 0.02, 0], outline: 0, parent: scene, shadow: false }); box(0.3, 0.02, 2, '#f0f0f0', { pos: [0, 0.021, i * 6], outline: 0, parent: scene, shadow: false }); }
  for (let i = 0; i < 6; i++) { box(0.9, 0.02, 4, '#f0f0f0', { pos: [-4.5 + i * 1.8, 0.022, 9], outline: 0, parent: scene, shadow: false }); }
  const tls = [P.trafficLight(scene, [7.5, 0, 7.5], Math.PI), P.trafficLight(scene, [-7.5, 0, -7.5], 0), P.trafficLight(scene, [-7.5, 0, 7.5], -Math.PI / 2), P.trafficLight(scene, [7.5, 0, -7.5], Math.PI / 2)];
  const cityObj = makeCity(scene, { seed: 33, free: 46, R: 110, density: 0.9 });
  const cars = []; const cc = ['#d9534f', '#4a7fc1', '#f0ad4e', '#e8e8e8', '#5cb85c', '#333', '#8e44ad'];
  for (let i = 0; i < 9; i++) cars.push(car(scene, [-3, 0, 12 + i * 5.2], cc[i % 7], Math.PI));
  for (let i = 0; i < 9; i++) cars.push(car(scene, [3, 0, -12 - i * 5.2], cc[(i + 3) % 7], 0));
  for (let i = 0; i < 9; i++) cars.push(car(scene, [12 + i * 5.2, 0, 3], cc[(i + 1) % 7], -Math.PI / 2));
  for (let i = 0; i < 9; i++) cars.push(car(scene, [-12 - i * 5.2, 0, -3], cc[(i + 5) % 7], Math.PI / 2));
  // регулировщик-прохожий
  const cop = makeChar({ shirt: '#ff8a1c', style: 'spiky', hair: '#2a2320' }); cop.position.set(0, 0, 0); scene.add(cop);
  const vest = box(0.52, 0.06, 0.4, '#f6ff3a', { parent: cop.userData.J.torso, pos: [0, 0.45, 0], outline: 0.04 });
  return { scene, camera: new T.PerspectiveCamera(40, 16 / 9, 0.1, 600), tls, cars, cop, cityObj, bloom: 0.4 };
}

// ---------- тёмная лестница ----------
export function stairs() {
  const scene = new T.Scene(); scene.background = new T.Color('#06070a'); scene.fog = new T.Fog('#06070a', 4, 18);
  lights(scene, { hemi: ['#6070a0', '#101018', 0.75], sun: null }); { const f = new T.PointLight('#8090c0', 3, 14); f.position.set(0, 6, 3); scene.add(f); }
  const stepsG = group(scene);
  for (let f = 0; f < 4; f++) { // марши зигзагом
    const y = f * 2.8; const dir = f % 2 ? -1 : 1;
    for (let i = 0; i < 10; i++) box(1.4, 0.16, 0.32, '#8f8a84', { parent: stepsG, pos: [dir * 0.8, y + i * 0.14, -1.5 * dir + i * 0.3 * dir], outline: 0.02 });
    box(3.2, 0.2, 1.6, '#8f8a84', { parent: stepsG, pos: [0, y + 1.4, 2.4 * (f % 2 ? -1 : 1)], outline: 0.02 });
    // перила
    const rail = cyl(0.03, 0.03, 3.4, '#5a3a2a', { parent: stepsG, pos: [0.05 * dir, y + 1.6, dir * 0], rot: [dir * 0.44 + Math.PI / 2, 0, 0], outline: 0.08 });
  }
  box(0.2, 14, 8, '#5d6a72', { parent: stepsG, pos: [-1.8, 6, 0], outline: 0 });
  const sign = P.label(scene, '14', [-1.68, 3.5, 1.5], { bg: '#e6e0d0', size: 0.5 }); sign.rotation.y = Math.PI / 2;
  const g = hero(scene, 'gosha', [0.8, 0, 0], 0);
  const a = hero(scene, 'artem', [-0.8, 1.4, 2.4], Math.PI);
  const ph = P.phone(null, [0, 0, 0], { scale: 1.6 }); g.userData.J.handR.add(ph); ph.position.set(0, -0.06, 0.08); ph.rotation.set(-0.2, 0, 0);
  const torch = new T.SpotLight('#f4f8ff', 8, 12, 0.55, 0.7, 1.4); ph.add(torch); const tt = new T.Object3D(); tt.position.set(0, -3, 3); ph.add(tt); torch.target = tt;
  // налобный фонарь Артёма
  const hl = group(a.userData.J.head, [0, 0.22, 0.3]); cyl(0.05, 0.05, 0.05, '#333', { parent: hl, rot: [Math.PI / 2, 0, 0], outline: 0.1 });
  const band = new T.Mesh(new T.TorusGeometry(0.38, 0.025, 6, 32), M('#c0392b')); band.rotation.x = Math.PI / 2 - 0.25; band.position.y = 0.2; a.userData.J.head.add(band);
  const hlLight = new T.SpotLight('#fff6dc', 6, 14, 0.45, 0.6, 1.3); hl.add(hlLight); const ht = new T.Object3D(); ht.position.set(0, -1, 4); hl.add(ht); hlLight.target = ht;
  const lens = new T.Mesh(new T.CircleGeometry(0.04, 12), new T.MeshBasicMaterial({ color: '#fffbe0' })); lens.position.z = 0.03; hl.add(lens);
  return { scene, camera: new T.PerspectiveCamera(42, 16 / 9, 0.05, 100), g, a, ph, bloom: 0.9, exposure: 1.1 };
}
