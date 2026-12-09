// Общие помощники сцен: свет, герои, говорящий рот, камера
import { T, clamp, lerp, keys, easeInOut, smooth } from './lib.js';
import { makeChar, setPose, idlePose, walkPose, blinkAt, mixPose } from './chars.js';
import { LINES, WORDS0 } from './timeline.js';

export const CAST = {
  gpt: { shirt: '#2f3e66', pants: '#23293d', shoes: '#5a3a22', style: 'spiky', hair: '#3a2a1e', glasses: true, badge: true },
  ds: { shirt: '#2f7fd6', hood: true, pants: '#3b3f4a', shoes: '#f2f2f2', style: 'beanie', hatColor: '#1f5fae', hair: '#1e1a18' },
};
const WHO = { gpt: 'ДЖИПИ', ds: 'ДИПСИК' };

export function lights(scene, { hemi = ['#fff4e0', '#7a6a60', 1.3], sun = ['#ffe6c0', 2.2, [-6, 10, 7]], shadowSize = 10, fog = null } = {}) {
  const h = new T.HemisphereLight(...hemi); scene.add(h);
  let s = null;
  if (sun) {
    s = new T.DirectionalLight(sun[0], sun[1]); s.position.set(...sun[2]); s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = 0.03; s.shadow.bias = -0.0002; s.shadow.radius = 4;
    Object.assign(s.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 0.5, far: 80 });
    scene.add(s); scene.add(s.target);
  }
  if (fog) scene.fog = new T.Fog(...fog);
  return { hemi: h, sun: s };
}

export function hero(scene, who, pos = [0, 0, 0], ry = 0) {
  const c = makeChar(CAST[who]); c.position.set(...pos); c.rotation.y = ry; c.userData.who = who; scene.add(c); return c;
}
// уровень «говорения» 0..1 по таймингам слов героя (глобальное время t)
export function talkAt(who, t) {
  const name = WHO[who] || who;
  for (const w of WORDS0) {
    if (w.who !== name) continue;
    if (t >= w.s && t <= w.e) { const k = (t - w.s) / Math.max(0.06, w.e - w.s); return 0.35 + 0.65 * Math.abs(Math.sin(k * Math.PI * Math.max(1, w.w.length / 2.5))); }
    if (w.s > t) break;
  }
  return 0;
}
export function speaking(who, t) { const name = WHO[who]; return LINES.some(l => l.who === name && t >= l.s - 0.1 && t <= l.e + 0.1); }
// поза + автоговорение + моргание
export function act(ch, t, pose = {}, seed = 0) {
  const who = ch.userData.who;
  const p = Object.assign({}, pose);
  if (p.talk === undefined && who) p.talk = talkAt(who, t);
  if (p.blink === undefined) p.blink = blinkAt(t, seed + 1);
  // лёгкие жесты при речи
  if (who && p.talk > 0 && !pose.noGesture) { p.headX = (p.headX || 0) + Math.sin(t * 7.3) * 0.03; p.headZ = (p.headZ || 0) + Math.sin(t * 3.1) * 0.03; }
  setPose(ch, p);
}
export { idlePose, walkPose, mixPose, setPose, blinkAt };

// камера по ключам [[k, [x,y,z], [tx,ty,tz], fov?]]
export function camKeys(cam, list, k, ease = easeInOut) {
  const pos = keys(list.map(a => [a[0], a[1]]), k, ease), tgt = keys(list.map(a => [a[0], a[2]]), k, ease);
  cam.position.set(...pos); cam.lookAt(...tgt);
  if (list[0][3]) { cam.fov = keys(list.map(a => [a[0], a[3] || list[0][3]]), k, ease); }
}
// лёгкая «ручная» тряска
export function handheld(cam, t, amt = 0.01) { cam.rotation.z += Math.sin(t * 1.3) * amt * 0.5; cam.position.y += Math.sin(t * 0.9) * amt; cam.position.x += Math.sin(t * 0.7 + 1) * amt; }
// перемещение героя по пути: pts=[[x,z],...], k 0..1 — возвращает {x,z,ry}
export function along(pts, k) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(d); total += d; }
  let dist = clamp(k) * total;
  for (let i = 0; i < seg.length; i++) {
    if (dist <= seg[i] || i === seg.length - 1) { const u = seg[i] ? dist / seg[i] : 0; const a = pts[i], b = pts[i + 1];
      return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), ry: Math.atan2(b[0] - a[0], b[1] - a[1]), total }; }
    dist -= seg[i];
  }
}
