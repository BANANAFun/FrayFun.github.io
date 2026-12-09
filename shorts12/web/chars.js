// 3D-человечки в стиле роликов «розетка/чайник»: большая белая голова с обводкой,
// круглые глаза, тонкие чёрные руки-ноги, цветная одежда. Риг на группах, позы — углы суставов.
import { T, mesh, sph, cap, cyl, box, group, M, BLACK, lerp, clamp, canvasTex } from './lib.js';

const LIMB = '#1c1c22', SKIN = '#e2e0da';
const UP = new T.Vector3(0, 1, 0);

function limb(parent, len, r = 0.042) { // капсула, висящая вниз от начала группы
  const m = cap(r, len, LIMB, { parent, outline: 0 });
  m.position.y = -len / 2; return m;
}

export function makeChar(spec) {
  const s = Object.assign({ shirt: '#7b5cc9', pants: '#34405e', shoes: '#26262e', hair: '#25201d', style: 'spiky', scale: 1 }, spec);
  const root = group(null); root.scale.setScalar(s.scale);
  const hips = group(root, [0, 0.95, 0]);
  const J = { root, hips };
  // ноги
  for (const side of [-1, 1]) {
    const k = side < 0 ? 'L' : 'R';
    const thigh = group(hips, [0.11 * side, 0, 0]); limb(thigh, 0.44);
    const knee = group(thigh, [0, -0.44, 0]); limb(knee, 0.42);
    const foot = group(knee, [0, -0.44, 0]);
    const shoe = sph(0.1, s.shoes, { parent: foot, pos: [0, -0.02, 0.06], scale: [1, 0.62, 1.65], outline: 0.06 });
    J['thigh' + k] = thigh; J['knee' + k] = knee; J['foot' + k] = foot;
  }
  // штаны (таз)
  mesh(new T.CapsuleGeometry(0.2, 0.1, 6, 16), s.pants, { parent: hips, pos: [0, 0.04, 0], scale: [1.18, 1, 0.82], outline: 0.035 });
  // корпус
  const torso = group(hips, [0, 0.1, 0]); J.torso = torso;
  const shirtMat = s.plaid ? new T.MeshToonMaterial({ color: '#ffffff', gradientMap: M('#fff').gradientMap, map: plaidTex(s.shirt) }) : M(s.shirt);
  const body = mesh(new T.CapsuleGeometry(0.22, 0.36, 6, 18), null, { parent: torso, pos: [0, 0.3, 0], scale: [1.17, 1, 0.82], outline: 0.035, mat: shirtMat });
  J.body = body;
  if (s.hood) { const h = mesh(new T.TorusGeometry(0.16, 0.06, 10, 20), s.shirt, { parent: torso, pos: [0, 0.6, -0.1], rot: [1.2, 0, 0], outline: 0.06 }); }
  if (s.badge) box(0.1, 0.13, 0.02, '#ffffff', { parent: torso, pos: [0.12, 0.42, 0.185], outline: 0.08 });
  // шея и голова
  const neck = group(torso, [0, 0.62, 0]); cap(0.04, 0.12, LIMB, { parent: neck, pos: [0, 0.06, 0], outline: 0 });
  const head = group(neck, [0, 0.42, 0]); J.neck = neck; J.head = head;
  const skull = sph(0.37, SKIN, { parent: head, seg: 40, outline: 0.028 });
  // глаза
  const eyes = [];
  for (const side of [-1, 1]) {
    const eg = group(head, [0.125 * side, 0.05, 0.325]);
    eg.rotation.y = 0.32 * side; eg.rotation.x = -0.08;
    const white = sph(0.085, null, { parent: eg, outline: 0.2, seg: 20, mat: new T.MeshToonMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.12, gradientMap: M('#fff').gradientMap }) });
    white.scale.set(1, 1.08, 0.7);
    { const rr = new T.Mesh(new T.TorusGeometry(0.086, 0.008, 6, 28), BLACK); rr.position.z = 0.012; white.add(rr); }
    const pupil = new T.Mesh(new T.SphereGeometry(0.042, 16, 12), BLACK); pupil.position.z = 0.055; pupil.scale.z = 0.5; eg.add(pupil);
    const lid = sph(0.09, SKIN, { parent: eg, outline: 0, seg: 16 }); lid.scale.set(1.05, 0.01, 0.62); lid.position.y = 0.09; // веко (блинк)
    const brow = cap(0.014, 0.08, LIMB, { parent: eg, pos: [0, 0.13, 0.02], rot: [0, 0, Math.PI / 2], outline: 0 });
    eyes.push({ eg, white, pupil, lid, brow, side });
    if (s.glasses) { const ring = new T.Mesh(new T.TorusGeometry(0.105, 0.013, 8, 28), BLACK); ring.position.z = 0.06; eg.add(ring); }
  }
  if (s.glasses) { const br = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 0.05, 6), BLACK); br.rotation.z = Math.PI / 2; br.position.set(0, 0.07, 0.36); head.add(br); }
  J.eyes = eyes;
  // рот: улыбка-дуга + открытый овал
  const mouthG = group(head, [0, -0.13, 0.335]); mouthG.rotation.x = 0.35;
  const smile = new T.Mesh(new T.TorusGeometry(0.06, 0.013, 8, 20, Math.PI), BLACK); smile.rotation.z = Math.PI; mouthG.add(smile);
  const open = new T.Mesh(new T.SphereGeometry(0.06, 20, 14), new T.MeshBasicMaterial({ color: '#3a1418' })); open.scale.set(1, 0.1, 0.35); mouthG.add(open);
  const tongue = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), new T.MeshBasicMaterial({ color: '#d4505a' })); tongue.position.set(0, -0.025, 0.01); tongue.scale.set(1, 0.5, 0.3); open.add(tongue);
  J.smile = smile; J.mouthOpen = open;
  // волосы
  hair(head, s);
  // руки
  for (const side of [-1, 1]) {
    const k = side < 0 ? 'L' : 'R';
    const sh = group(torso, [0.27 * side, 0.55, 0]);
    mesh(new T.SphereGeometry(0.075, 14, 10), s.shirt, { parent: sh, outline: 0.06, mat: shirtMat }); // плечо-рукав
    limb(sh, 0.32, 0.038);
    const el = group(sh, [0, -0.32, 0]); limb(el, 0.3, 0.036);
    const hand = group(el, [0, -0.33, 0]);
    sph(0.062, SKIN, { parent: hand, outline: 0.1, seg: 14 });
    J['sh' + k] = sh; J['el' + k] = el; J['hand' + k] = hand;
  }
  root.userData.J = J; root.userData.spec = s;
  setPose(root, {});
  return root;
}

function hair(head, s) {
  const c = s.hair;
  if (s.style === 'spiky') {
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.2;
      const h = mesh(new T.ConeGeometry(0.075, 0.24, 8), c, { parent: head, outline: 0.06 });
      h.position.set(Math.sin(a) * 0.3, 0.3 + Math.cos(a) * 0.04, 0.02 - Math.abs(i - 4) * 0.01);
      h.rotation.set(-0.35, 0, -a * 1.4);
    }
    const capm = mesh(new T.SphereGeometry(0.375, 30, 16, 0, Math.PI * 2, 0, 1.0), c, { parent: head, outline: 0.02 }); capm.rotation.x = -0.45;
  } else if (s.style === 'bob') {
    const capm = mesh(new T.SphereGeometry(0.4, 32, 20, 0, Math.PI * 2, 0, 1.45), c, { parent: head, outline: 0.025 }); capm.rotation.x = -0.55; capm.position.set(0, 0.02, -0.03);
    for (const side of [-1, 1]) { const p = mesh(new T.CapsuleGeometry(0.1, 0.32, 6, 12), c, { parent: head, pos: [0.3 * side, -0.08, -0.04], rot: [0.1, 0, 0.12 * side], outline: 0.05 }); p.scale.z = 0.8; }
    const fr = mesh(new T.CapsuleGeometry(0.07, 0.4, 6, 12), c, { parent: head, pos: [0, 0.28, 0.2], rot: [0.9, 0, Math.PI / 2], outline: 0.05 });
  } else if (s.style === 'beanie') {
    const capm = mesh(new T.SphereGeometry(0.39, 30, 16, 0, Math.PI * 2, 0, 1.15), s.hatColor || '#2e6f8e', { parent: head, outline: 0.025 }); capm.rotation.x = -0.25; capm.position.y = 0.03;
    const rim = mesh(new T.TorusGeometry(0.335, 0.05, 10, 32), s.hatColor || '#2e6f8e', { parent: head, pos: [0, 0.18, -0.05], rot: [Math.PI / 2 + 0.25, 0, 0], outline: 0.04 });
    sph(0.07, '#f0e6d0', { parent: head, pos: [0, 0.43, -0.1], outline: 0.08 });
  }
  if (s.beard) {
    const b = mesh(new T.SphereGeometry(0.36, 30, 16, 0, Math.PI * 2, 1.85, 1.3), s.beardColor || c, { parent: head, outline: 0.02 }); b.rotation.x = 0.2; b.position.z = 0.02; b.scale.set(1.02, 1.05, 1.05);
  }
}

function plaidTex(base) {
  return canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.28)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 10, 0, 10, h); x.fillRect(0, i * 32 + 10, w, 10); }
    x.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 26, 0, 3, h); x.fillRect(0, i * 32 + 26, w, 3); }
  });
}

// ---------- позы ----------
// p: { lean, twist, headX, headY, headZ, armL:[x,z,elbow], armR:[...], legL:[thigh,knee], legR, hipY, look:[x,y], emo, talk(0..1), blink(0..1), ry }
export const EMO = {
  neutral: { brow: 0, browY: 0, eye: 1, smile: 0.6 },
  happy: { brow: -0.15, browY: 0.01, eye: 1, smile: 1.0 },
  panic: { brow: 0.5, browY: 0.03, eye: 1.25, smile: -1 },
  shock: { brow: 0.1, browY: 0.04, eye: 1.3, smile: -0.4 },
  sad: { brow: 0.45, browY: -0.005, eye: 0.95, smile: -0.8 },
  angry: { brow: -0.5, browY: -0.02, eye: 0.9, smile: -0.6 },
  smug: { brow: -0.2, browY: 0, eye: 0.85, smile: 0.9 },
  think: { brow: 0.2, browY: 0.02, eye: 1, smile: 0.1 },
};
export function setPose(ch, p) {
  const J = ch.userData.J;
  const aL = p.armL || [0.05, 0.12, 0.15], aR = p.armR || [0.05, 0.12, 0.15];
  const lL = p.legL || [0, 0], lR = p.legR || [0, 0];
  J.hips.position.y = 0.95 + (p.hipY || 0);
  J.hips.rotation.set(0, p.hipTwist || 0, p.hipRoll || 0);
  J.torso.rotation.set(p.lean || 0, p.twist || 0, p.side || 0);
  J.neck.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0);
  J.shL.rotation.set(-aL[0], 0, -aL[1]); J.elL.rotation.set(-(aL[2] || 0), 0, 0);
  J.shR.rotation.set(-aR[0], 0, aR[1]); J.elR.rotation.set(-(aR[2] || 0), 0, 0);
  J.thighL.rotation.set(-lL[0], 0, 0); J.kneeL.rotation.set(lL[1], 0, 0); J.footL.rotation.set(-(lL[0] - lL[1]) * 0.6, 0, 0);
  J.thighR.rotation.set(-lR[0], 0, 0); J.kneeR.rotation.set(lR[1], 0, 0); J.footR.rotation.set(-(lR[0] - lR[1]) * 0.6, 0, 0);
  // лицо
  const e = EMO[p.emo || 'neutral'] || EMO.neutral;
  const look = p.look || [0, 0];
  const blink = clamp(p.blink || 0);
  for (const E of J.eyes) {
    E.white.scale.set(e.eye, e.eye * 1.08, 0.7);
    E.pupil.position.set(look[0] * 0.03, look[1] * 0.03, 0.055);
    E.pupil.scale.set(e.eye > 1.2 ? 0.75 : 1, e.eye > 1.2 ? 0.75 : 1, 0.5);
    E.lid.scale.y = 0.01 + blink * 1.15; E.lid.position.y = 0.09 - blink * 0.045;
    E.brow.position.y = 0.13 + e.browY + (e.eye - 1) * 0.08;
    E.brow.rotation.z = Math.PI / 2 + e.brow * E.side * -1;
  }
  const talk = clamp(p.talk || 0);
  const sm = e.smile;
  J.smile.visible = talk < 0.15;
  J.smile.rotation.z = sm >= 0 ? Math.PI : 0;
  J.smile.position.y = sm >= 0 ? 0 : -0.04;
  J.smile.scale.set(1, Math.max(0.25, Math.abs(sm)), 1);
  J.mouthOpen.visible = talk >= 0.15 || e === EMO.shock || e === EMO.panic;
  const op = Math.max(talk, e === EMO.shock ? 0.6 : e === EMO.panic ? 0.45 : 0);
  J.mouthOpen.scale.set(0.8 + op * 0.3, 0.12 + op * 0.9, 0.35);
}

// цикл ходьбы: phase в циклах, amp 0..1
export function walkPose(phase, amp = 1, base = {}) {
  const a = phase * Math.PI * 2;
  const sw = Math.sin(a) * 0.55 * amp;
  const kneeL = Math.max(0, Math.sin(a + Math.PI * 0.5)) * 0.9 * amp + 0.05;
  const kneeR = Math.max(0, Math.sin(a + Math.PI * 1.5)) * 0.9 * amp + 0.05;
  return Object.assign({
    legL: [sw, kneeL], legR: [-sw, kneeR],
    armL: [-sw * 0.9, 0.12, 0.25 + Math.max(0, -sw) * 0.4], armR: [sw * 0.9, 0.12, 0.25 + Math.max(0, sw) * 0.4],
    hipY: -Math.abs(Math.cos(a)) * 0.04 * amp, lean: 0.06 * amp, hipTwist: Math.sin(a) * 0.12 * amp, twist: -Math.sin(a) * 0.18 * amp,
  }, base);
}
export function idlePose(t, seed = 0, base = {}) {
  const b = Math.sin(t * 1.6 + seed) * 0.5 + 0.5;
  return Object.assign({ hipY: -b * 0.01, lean: 0.02 + b * 0.015, headX: Math.sin(t * 0.7 + seed) * 0.04, headZ: Math.sin(t * 0.5 + seed * 2) * 0.03,
    armL: [0.04, 0.12 + b * 0.02, 0.15], armR: [0.04, 0.12 + b * 0.02, 0.15] }, base);
}
// моргание по времени (детерминированно)
export function blinkAt(t, seed = 0) {
  const period = 3.1 + (seed % 3) * 0.7; const ph = (t + seed * 1.37) % period;
  return ph < 0.14 ? Math.sin(ph / 0.14 * Math.PI) : 0;
}
// смешивание поз
export function mixPose(a, b, k) {
  const out = {}; const keysAll = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keysAll) {
    const va = a[key], vb = b[key];
    if (typeof va === 'string' || typeof vb === 'string') { out[key] = k < 0.5 ? (va ?? vb) : (vb ?? va); continue; }
    if (Array.isArray(va) || Array.isArray(vb)) { const A = va || vb.map(() => 0), B = vb || va.map(() => 0); out[key] = A.map((v, i) => lerp(v, B[i] ?? 0, k)); continue; }
    out[key] = lerp(va || 0, vb || 0, k);
  }
  return out;
}

// ---------- кот ----------
export function makeCat(color = '#e8a24a') {
  const root = group(null);
  const body = mesh(new T.CapsuleGeometry(0.14, 0.3, 6, 14), color, { parent: root, pos: [0, 0.22, 0], rot: [Math.PI / 2, 0, 0], outline: 0.05 });
  const head = group(root, [0, 0.38, 0.24]);
  sph(0.15, color, { parent: head, outline: 0.05 });
  for (const sd of [-1, 1]) {
    const ear = mesh(new T.ConeGeometry(0.06, 0.12, 4), color, { parent: head, pos: [0.08 * sd, 0.14, 0], rot: [0, 0, -0.3 * sd], outline: 0.08 });
    const e = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), BLACK); e.position.set(0.055 * sd, 0.02, 0.135); head.add(e);
  }
  const nose = new T.Mesh(new T.SphereGeometry(0.018, 8, 6), new T.MeshBasicMaterial({ color: '#d46a7a' })); nose.position.set(0, -0.03, 0.15); head.add(nose);
  for (const [x, z] of [[-0.08, 0.15], [0.08, 0.15], [-0.08, -0.15], [0.08, -0.15]]) cap(0.035, 0.12, color, { parent: root, pos: [x, 0.08, z], outline: 0.08 });
  const tail = group(root, [0, 0.28, -0.25]);
  const tm = cap(0.03, 0.32, color, { parent: tail, pos: [0, 0.16, 0], outline: 0.08 });
  root.userData = { head, tail };
  return root;
}
export function animCat(cat, t) {
  cat.userData.tail.rotation.set(-0.6 + Math.sin(t * 2.2) * 0.25, 0, Math.sin(t * 1.3) * 0.5);
  cat.userData.head.rotation.y = Math.sin(t * 0.6) * 0.3;
}
