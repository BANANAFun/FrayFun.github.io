// Раскадровка «DeepSeek и ChatGPT». Шоты привязаны к репликам и словам — после новой озвучки всё сдвигается само.
import { T, clamp, lerp, smooth, easeInOut, easeOut, easeOutBack, keys, range, rng } from './lib.js';
import { LINES, WORDS0, CH0, END } from './timeline.js';
import { act, idlePose, walkPose, camKeys, handheld, along, talkAt, mixPose } from './common.js';
import { setPose, blinkAt } from './chars.js';

export const WORDS = WORDS0;
const line = i => LINES.find(l => l.i === i);
export const at = (i, off = 0) => (line(i) ? line(i).s : 0) + off;
export const atEnd = (i, off = 0) => (line(i) ? line(i).e : 0) + off;
// время слова в реплике i, содержащего подстроку str (n-е вхождение)
export const atW = (i, str, off = 0, n = 0) => { const ws = WORDS0.filter(w => w.line === i && w.w.toLowerCase().includes(str.toLowerCase())); return (ws[n] || ws[0] || { s: at(i) }).s + off; };

const CLOCKS = ['', '', 'ЯНВАРЬ 2025', 'ЯНВАРЬ 2025', 'ДЕК 2024 · ФЕВ 2026', 'СЕНТЯБРЬ 2025', '', ''];
const TITLES = [null, ['Как учится нейросеть', ''], ['Январь 2025', 'бум'], ['Дистилляция', 'что это такое'], ['Улики', 'что есть на самом деле'], ['Вторая сторона', 'что DeepSeek сделал сам'], ['Ирония', ''], ['Так списал или нет?', '']];
export const CHAPTERS = CH0.map((c, n) => ({ s: c.s, e: CH0[n + 1] ? CH0[n + 1].s : END, clock: CLOCKS[n], title: TITLES[n] && TITLES[n][0], sub: TITLES[n] && TITLES[n][1] }));

const pose = (t, seed, extra = {}) => idlePose(t, seed, extra);
const crowdIdle = (arr, t, extra = () => ({})) => arr.forEach((c, i) => setPose(c, Object.assign(idlePose(t, c.userData.seed || i), { blink: blinkAt(t, i) }, extra(i, c))));
const cheer = (t, i) => ({ armL: [2.6 + Math.sin(t * 8 + i) * 0.3, 0.5, 0.3], armR: [2.6 + Math.cos(t * 8 + i) * 0.3, 0.5, 0.3], emo: 'happy', hipY: Math.abs(Math.sin(t * 6 + i)) * 0.06 });
const panic = (t, i) => ({ armL: [2.3, 0.9, 1.9], armR: [2.3, 0.9, 1.9], emo: 'panic', headZ: Math.sin(t * 9 + i) * 0.15 });
const laugh = (t, i) => ({ emo: 'happy', lean: 0.15 + Math.abs(Math.sin(t * 9 + i)) * 0.15, armL: [0.9, 0.3, 1.6], armR: [0.9, 0.3, 1.6], talk: Math.abs(Math.sin(t * 12 + i)) });
const S = [];

// ===== 0. ХУК =====
// школа: ДЖИПИ с башней учебников и репетиторами
S.push({ s: 0, scene: 'school', fadeIn: 0.6, fn(st, lt, k, t) {
  st.setDay(0); st.drawBoard('ЭКЗАМЕН', 'ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ');
  act(st.gpt, t, pose(t, 1, { emo: 'smug', armL: [0.3, 0.3, 1.6], armR: [0.3, 0.3, 1.6], look: [0.3, 0] }), 1);
  st.gpt.position.set(-1.8, 0, 1.6); st.gpt.rotation.y = 0.3;
  crowdIdle(st.tutors, t, (i) => ({ talk: Math.abs(Math.sin(t * 7 + i)) * 0.8, armR: [1.2 + Math.sin(t * 3 + i) * 0.4, 0.3, 1.0] }));
  st.ds.visible = false;
  camKeys(st.camera, [[0, [3.5, 4.2, 9.5], [-2.6, 1.8, 2]], [1, [1.0, 2.2, 5.6], [-2.0, 1.6, 1.8]]], k);
} });
// дверь: входит новенький
S.push({ s: atW(1, 'новенький', -0.2), scene: 'school', fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true;
  const w = range(t, atW(1, 'новенький'), atW(1, 'экзамен') + 0.4); const p = along([[5.6, 3.2], [3.6, 2.6], [1.8, 1.6]], w);
  st.ds.position.set(p.x, 0, p.z); st.ds.rotation.y = w < 1 ? p.ry : 0.2;
  act(st.ds, t, w < 1 ? walkPose(t * 1.6, 1, { emo: 'neutral' }) : pose(t, 2, { emo: 'happy' }), 2);
  act(st.gpt, t, pose(t, 1, { emo: w > 0.5 ? 'shock' : 'smug', look: [0.8, 0] }), 1);
  st.gpt.rotation.y = 0.9;
  st.d5.visible = st.g5.visible = t > atW(1, 'так', 0.1);
  st.g5.scale.setScalar(easeOutBack(range(t, atW(1, 'так'), atW(1, 'так', 0.4)))); st.d5.scale.setScalar(easeOutBack(range(t, atW(1, 'так', 0.3), atW(1, 'так', 0.7))));
  st.d5.position.set(st.ds.position.x, 3.0, st.ds.position.z); st.g5.lookAt(st.camera.position); st.d5.lookAt(st.camera.position);
  crowdIdle(st.tutors, t, (i) => ({ emo: 'shock', look: [1, 0] }));
  camKeys(st.camera, [[0, [7.5, 2.0, 7.0], [4.5, 1.4, 2.5]], [1, [0.2, 2.4, 6.8], [0, 1.5, 1.6]]], k);
} });
// «Списал? Или просто умный?» — крупно оба
S.push({ s: atW(1, 'Списал', -0.15), scene: 'school', fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true; st.ds.position.set(1.8, 0, 1.6); st.ds.rotation.y = -0.6;
  st.g5.visible = st.d5.visible = false;
  act(st.ds, t, pose(t, 2, { emo: t > atW(1, 'умный') ? 'smug' : 'think', armR: [1.9, -0.2, 2.2], headZ: 0.15 }), 2);
  act(st.gpt, t, pose(t, 1, { emo: 'angry', look: [0.9, 0] }), 1); st.gpt.rotation.y = 0.9;
  camKeys(st.camera, [[0, [2.6, 1.9, 4.2], [1.8, 1.7, 1.6]], [1, [2.3, 1.85, 3.6], [1.8, 1.75, 1.6]]], k);
} });
// ДЖИПИ: «Он списал у меня!»
S.push({ s: at(2, -0.25), scene: 'school', fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true; st.ds.position.set(1.8, 0, 1.6); st.ds.rotation.y = -0.6;
  act(st.gpt, t, pose(t, 1, { emo: 'angry', armR: [1.6, 0.9, 0.1], lean: 0.12, look: [0.9, 0] }), 1);
  act(st.ds, t, pose(t, 2, { emo: 'shock', look: [-0.8, 0] }), 2);
  camKeys(st.camera, [[0, [-0.6, 1.8, 4.0], [-1.6, 1.8, 1.6]], [1, [-1.0, 1.85, 3.3], [-1.7, 1.85, 1.6]]], k, easeOut);
  handheld(st.camera, t, 0.012);
} });
// «Это история про ChatGPT и DeepSeek» — облёт класса, доска с именами
S.push({ s: at(3, -0.15), scene: 'school', fadeOut: 0.4, fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true; st.ds.position.set(1.8, 0, 1.6); st.ds.rotation.y = -0.4; st.gpt.rotation.y = 0.4;
  st.drawBoard('ChatGPT  vs  DeepSeek', 'РАЗБИРАЕМСЯ ЧЕСТНО');
  act(st.gpt, t, pose(t, 1, { emo: 'angry', armL: [0.3, 0.3, 1.6], armR: [0.3, 0.3, 1.6] }), 1); act(st.ds, t, pose(t, 2, { emo: 'smug' }), 2);
  camKeys(st.camera, [[0, [0, 1.6, 6.5], [0, 1.8, 0]], [1, [0, 3.2, 8.5], [0, 2.2, -4]]], k);
} });

// ===== 1. КАК УЧИТСЯ =====
S.push({ s: at(5, -0.3), scene: 'datacenter', fn(st, lt, k, t) {
  st.blink(t);
  act(st.gpt, t, pose(t, 1, { emo: t > atW(5, 'ChatGPT') ? 'happy' : 'think', armL: [1.1, 0.2, 1.4], armR: [1.1, -0.2, 1.4], headX: Math.sin(t * 5) * 0.12 }), 1);
  crowdIdle(st.techs, t, (i, c) => { const ph = (t * 0.15 + i * 0.1) % 1; c.position.z = lerp(3, -14, ph); c.position.x = (i % 2 ? -1 : 1) * 0.7; c.rotation.y = Math.PI; return walkPose(t * 1.8 + i, 1); });
  st.money(range(t, atW(5, 'обучение'), atEnd(5)) * 100000000);
  st.counter.visible = t > atW(5, 'обучение', -0.3);
  const kk = range(t, at(5), atW(5, 'ChatGPT')), k2 = range(t, atW(5, 'ChatGPT'), atW(5, 'обучение')), k3 = range(t, atW(5, 'обучение'), atEnd(5) + 0.6);
  if (kk < 1) camKeys(st.camera, [[0, [0.5, 3.3, 10.2], [0, 3.0, 6]], [1, [2.5, 3.4, 10.8], [0, 2.6, 6]]], kk);
  else if (k2 < 1) camKeys(st.camera, [[0, [2.5, 3.2, 10.5], [0, 2.2, 6]], [0.4, [1.2, 5.6, 9.5], [0, 2.4, -6]], [1, [0, 3.4, 1.0], [0, 1.6, -30]]], k2);
  else camKeys(st.camera, [[0, [0, 2.0, 1.0], [0, 1.6, -30]], [1, [0, 3.0, 6.0], [0, 5.0, -2]]], k3);
} });

// ===== 2. ЯНВАРЬ 2025 =====
S.push({ s: at(7, -0.3), scene: 'plaza', fn(st, lt, k, t) {
  const kr = range(t, atW(7, 'обогнала'), atW(7, 'Store', 0.4));
  st.rank(kr); st.r1.visible = t > atW(7, 'R1', -0.1); st.r1.scale.setScalar(easeOutBack(range(t, atW(7, 'R1', -0.1), atW(7, 'R1', 0.3))));
  st.r1.lookAt(st.camera.position);
  act(st.ds, t, pose(t, 2, { emo: 'happy', armR: t > atW(7, 'R1') ? [2.4, 0.3, 0.3] : [0.1, 0.1, 0.2] }), 2);
  act(st.gpt, t, pose(t, 1, { emo: kr > 0.5 ? 'shock' : 'smug', look: [0.6, 0.3] }), 1);
  crowdIdle(st.fans, t, (i) => kr > 0.4 ? cheer(t, i) : { look: [0, 0.6] });
  camKeys(st.camera, [[0, [14, 3, 18], [0, 4, -3]], [0.55, [5, 2.2, 8], [1.5, 2, 0]], [1, [0, 5.0, 4.0], [0, 5.0, -3]]], k);
} });
S.push({ s: at(8, -0.2), scene: 'stock', fn(st, lt, k, t) {
  const kc = range(t, atW(8, 'подешевели', -0.3), atW(8, 'долларов', 0.3));
  st.chart(0.7 + kc * 0.3, kc); st.ticker(t); st.monitors(kc > 0.3);
  crowdIdle(st.brokers, t, (i) => kc > 0.3 ? panic(t, i) : { look: [0, 0.5] });
  camKeys(st.camera, [[0, [0, 2.0, 9], [0, 3.5, -6]], [0.5, [0, 3.5, 4], [0, 4.2, -6]], [1, [5, 1.5, 3], [0, 1.3, 1]]], k);
  handheld(st.camera, t, kc > 0.3 ? 0.04 : 0.01);
}, fadeOut: 0.3 });

// ===== 3. ДИСТИЛЛЯЦИЯ =====
S.push({ s: at(10, -0.3), scene: 'school', fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true; st.ds.position.set(1.8, 0, 1.6); st.ds.rotation.y = -0.6; st.gpt.rotation.y = 0.6;
  st.drawBoard('ДИСТИЛЛЯЦИЯ', '?');
  act(st.gpt, t, pose(t, 1, { emo: 'angry', armR: [1.6, 0.9, 0.1], lean: 0.1, look: [0.9, 0] }), 1);
  act(st.ds, t, pose(t, 2, { emo: 'think', look: [-0.8, 0] }), 2);
  camKeys(st.camera, [[0, [0, 3.0, 2.0], [0, 2.4, -5]], [1, [0, 1.8, 5.5], [0, 1.8, 0]]], k);
} });
// «Представь…»: вопросы летят к ДЖИПИ, ответы складываются в коробку, ДИПСИК учит мини-ученика
S.push({ s: at(11, -0.2), scene: 'school', fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true; st.drawBoard('ВОПРОС → ОТВЕТ', 'ДИСТИЛЛЯЦИЯ');
  st.gpt.position.set(-1.8, 0, 1.6); st.gpt.rotation.y = 0.9; st.ds.position.set(0.6, 0, 1.6); st.ds.rotation.y = -1.2;
  const kq = range(t, at(11), atW(11, 'записываешь')), ka = range(t, atW(11, 'записываешь'), atW(11, 'учишь')), km = range(t, atW(11, 'учишь', -0.2), atEnd(11));
  act(st.gpt, t, pose(t, 1, { emo: 'happy', talk: ka > 0 && ka < 1 ? Math.abs(Math.sin(t * 14)) : 0, armR: [1.2, 0.5, 0.6] }), 1);
  act(st.ds, t, pose(t, 2, { emo: 'smug', armR: km > 0 ? [1.4, -0.3, 0.5] : [1.1, 0.4, 1.4] }), 2);
  st.qcloud.forEach((q, i) => { const u = ((t - at(11)) * 0.9 + i / 14) % 1; const on = kq > 0 && t < atW(11, 'учишь'); q.visible = on; q.position.set(lerp(0.6, -1.8, u), 1.9 + Math.sin(u * Math.PI) * 1.2 + (i % 3) * 0.2, 1.6 + (i % 4 - 1.5) * 0.25); q.lookAt(st.camera.position); });
  st.answerBox.visible = ka > 0;
  st.sheets.visible = ka > 0; const o = new T.Object3D(); const r = rng(3);
  for (let i = 0; i < 60; i++) { const u = clamp(ka * 1.6 - i / 60 * 0.6 + 0 * r()); const tx = 1.6 + (r() - .5) * 0.5, tz = 1.4 + (r() - .5) * 0.4; o.position.set(lerp(-1.8, tx, u), 1.5 + Math.sin(u * Math.PI) * 1.4 - u * 0.95 + i * 0.004, lerp(1.6, tz, u)); o.rotation.set(-Math.PI / 2 + (1 - u) * 3 * r(), r() * 6, 0); o.updateMatrix(); st.sheets.setMatrixAt(i, o.matrix); }
  st.sheets.instanceMatrix.needsUpdate = true;
  st.mini.visible = km > 0; st.mini.position.set(2.8, 0, 2.2); st.mini.rotation.y = -2.2; st.mini.scale.setScalar(0.55 * easeOutBack(range(km, 0, 0.2)));
  setPose(st.mini, idlePose(t, 5, { emo: km > 0.5 ? 'happy' : 'think', armR: [km > 0.5 ? 2.6 : 0.2, 0.3, 0.3], blink: blinkAt(t, 5) }));
  const kk = range(t, at(11), atEnd(11));
  camKeys(st.camera, [[0, [-0.6, 2.2, 6.2], [-0.6, 1.8, 1.6]], [0.45, [-1.0, 2.8, 5.8], [0.6, 1.3, 1.5]], [1, [3.6, 1.5, 5.2], [2.4, 0.9, 1.8]]], kk);
} });
S.push({ s: at(12, -0.2), scene: 'school', fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true; st.ds.position.set(0.6, 0, 1.6); st.ds.rotation.y = 0.2; st.mini.visible = true;
  act(st.ds, t, pose(t, 2, { emo: 'smug', armL: [0.5, 0.9, 1.2], armR: [0.5, 0.9, 1.2], headZ: 0.12 + Math.sin(t * 2) * 0.05, look: [0.2, 0] }), 2);
  camKeys(st.camera, [[0, [0.9, 1.85, 3.6], [0.6, 1.75, 1.6]], [1, [0.75, 1.85, 3.0], [0.6, 1.8, 1.6]]], k);
} });
S.push({ s: at(13, -0.2), scene: 'school', fadeOut: 0.3, fn(st, lt, k, t) {
  st.setDay(0); st.ds.visible = true; st.ds.position.set(0.6, 0, 1.6); st.ds.rotation.y = 0; st.mini.visible = false; st.sheets.visible = false; st.answerBox.visible = false;
  st.drawBoard('НЕЛЬЗЯ', 'ИСПОЛЬЗОВАТЬ ОТВЕТЫ ДЛЯ КОНКУРЕНТА');
  st.rules.visible = true; st.rules.scale.setScalar(easeOutBack(range(t, at(13, 0.4), at(13, 0.9))));
  act(st.gpt, t, pose(t, 1, { emo: 'smug', armR: [2.0, 0.5, 0.2], look: [0, 0.6] }), 1); act(st.ds, t, pose(t, 2, { emo: 'sad', look: [0, 0.6] }), 2);
  camKeys(st.camera, [[0, [0, 1.6, 6.2], [0, 2.2, -2]], [1, [0, 3.0, 2.2], [0, 3.3, -5]]], k);
} });

// ===== 4. УЛИКИ =====
S.push({ s: at(15, -0.3), scene: 'evidence', fn(st, lt, k, t) {
  const kq = t > atW(15, 'называла', -0.6);
  st.q.visible = t > atW(15, 'декабре'); st.sign.visible = kq; st.sign.scale.setScalar(easeOutBack(range(t, atW(15, 'называла', -0.6), atW(15, 'называла', -0.2))));
  st.sign.lookAt(st.camera.position); st.q.lookAt(st.camera.position);
  act(st.ds, t, pose(t, 2, { emo: kq ? 'happy' : 'neutral', armR: kq ? [2.5, 0.2, 0.3] : [0.1, 0.1, 0.2], armL: kq ? [2.5, -0.2, 0.3] : [0.1, 0.1, 0.2] }), 2);
  const weak = t > atW(15, 'слабая', -0.3);
  crowdIdle(st.kids, t, (i) => kq && !weak ? laugh(t, i) : { emo: weak ? 'think' : 'neutral', look: [0, 0.3] });
  camKeys(st.camera, [[0, [0, 3.2, 9], [0, 2.6, -2.8]], [0.5, [1.5, 2.0, 5.5], [0, 2.0, 1.0]], [1, [-2.5, 2.4, 6.5], [0, 2.0, 0]]], k);
} });
S.push({ s: atW(15, 'интернет', -0.3), scene: 'ocean', fn(st, lt, k, t) {
  st.anim(t); st.tags.forEach(g => g.lookAt(st.camera.position));
  act(st.ds, t, pose(t, 2, { emo: 'shock', armR: [1.6, 0.3, 0.6] }), 2);
  camKeys(st.camera, [[0, [10, 8, 18], [0, 0, -10]], [1, [3, 3, 8], [0, 1, 0]]], k);
} });
S.push({ s: at(16, -0.2), scene: 'capitol', fn(st, lt, k, t) {
  const kf = range(t, at(16), atW(16, 'аккаунты'));
  st.env.position.set(0, 3 + Math.sin(kf * Math.PI) * 3, lerp(18, 0, kf)); st.env.rotation.set(0, kf * 6.28, Math.sin(t * 3) * 0.2); st.env.visible = kf < 1;
  st.memo.visible = t > atW(16, 'написала'); st.memo.lookAt(st.camera.position);
  const kh = range(t, atW(16, 'аккаунты', -0.3), atEnd(16));
  st.hoods.forEach((c, i) => { const d = i % 3; const u = clamp(kh * 1.6 - Math.floor(i / 3) * 0.25); c.position.set(-6 + d * 6, 0, lerp(27, 17, u)); c.rotation.y = Math.PI; c.visible = u > 0 && u < 1; setPose(c, walkPose(t * 1.4 + i, 0.9, { lean: 0.25, emo: 'smug', blink: blinkAt(t, i) })); });
  const np = t > atW(16, 'обвинение', -0.4); st.notProven.visible = np; st.notProven.scale.setScalar(easeOutBack(range(t, atW(16, 'обвинение', -0.4), atW(16, 'обвинение', 0.1)))); st.notProven.lookAt(st.camera.position);
  if (kh <= 0) camKeys(st.camera, [[0, [2, 2.4, 24], [0, 4, 10]], [1, [1, 6, 34], [0, 10, -16]]], kf);
  else camKeys(st.camera, [[0, [10, 4.5, 34], [0, 1.6, 22]], [1, [4, 3.6, 30], [0, 2.5, 19]]], kh);
}, fadeOut: 0.3 });

// ===== 5. ВТОРАЯ СТОРОНА =====
S.push({ s: at(18, -0.3), scene: 'lab', fn(st, lt, k, t) {
  st.globe.rotation.y = t * 0.3;
  const kc = range(t, atW(18, 'выложил', -0.2), atW(18, 'доступ', 0.6));
  st.cube.position.set(0, lerp(1.6, 6.8, easeOut(kc)), lerp(3.2, 0, kc)); st.cube.rotation.set(t, t * 1.3, 0); st.cube.visible = kc > 0;
  st.copies.forEach((c, i) => { const a = i / 18 * 6.28; const u = range(t, atW(18, 'доступ') + i * 0.04, atW(18, 'доступ') + 1.2 + i * 0.04); c.visible = u > 0; c.position.set(Math.cos(a) * 6 * u, 6.8 - 5.6 * u + Math.sin(u * Math.PI) * 2, Math.sin(a) * 6 * u); c.rotation.set(t * 2, t, 0); });
  act(st.ds, t, pose(t, 2, { emo: 'happy', armL: [2.4, 0.4, 0.4], armR: [2.4, 0.4, 0.4] }), 2);
  crowdIdle(st.world, t, (i) => t > atW(18, 'доступ') + 1.2 ? cheer(t, i) : { look: [0, 0.6] });
  st.free.lookAt(st.camera.position);
  st.stamp.visible = t > atW(18, 'напечатали', -0.2); st.stamp.scale.setScalar(easeOutBack(range(t, atW(18, 'напечатали', -0.2), atW(18, 'напечатали', 0.3))));
  crowdIdle(st.sci, t, (i) => ({ lean: 0.2, armR: [1.4, 0.2, 0.6], emo: 'think' }));
  const kn = range(t, atW(18, 'статью', -0.4), atEnd(18));
  if (kn <= 0) camKeys(st.camera, [[0, [0, 2.5, 12], [0, 3, 0]], [1, [6, 7, 10], [0, 3.5, 0]]], range(t, at(18), atW(18, 'статью', -0.4)));
  else camKeys(st.camera, [[0, [6, 7, 10], [0, 3.5, 0]], [0.35, [14, 3.5, 9], [16, 2.8, 0]], [1, [16.5, 3, 6.5], [16, 2.8, 0]]], kn);
} });
S.push({ s: at(19, -0.2), scene: 'lab', fn(st, lt, k, t) {
  const ktr = range(t, atW(19, 'проб', -0.5), atW(19, 'Стоило', -0.3));
  const n = Math.floor(ktr * 8); st.drawTask(n, ktr <= 0 ? null : (n % 4 !== 1));
  st.stars.forEach((s, i) => { s.visible = i < ktr * 16; });
  act(st.ds3, t, pose(t, 4, { emo: n % 4 === 1 ? 'sad' : 'happy', armR: [1.0 + Math.sin(t * 9) * 0.2, 0.2, 1.4], lean: 0.15 }), 4);
  const kp = range(t, atW(19, 'Стоило', -0.3), atEnd(19) + 0.6);
  [st.tagSmall, st.tagMid, st.tagBig].forEach((g, i) => { const u = range(t, atW(19, ['Стоило', 'плюс', 'базовую'][i], -0.2), atW(19, ['Стоило', 'плюс', 'базовую'][i], 0.3)); g.scale.setScalar(Math.max(0.001, easeOutBack(u))); });
  if (kp <= 0) camKeys(st.camera, [[0, [32, 3.4, 7], [32, 2.6, 0]], [1, [30.5, 4.5, 4.5], [32, 3.6, -1.4]]], range(t, at(19), atW(19, 'Стоило', -0.3)));
  else camKeys(st.camera, [[0, [40, 4, 9], [46, 2, 0]], [1, [48.6, 3.0, 10.5], [49.2, 2.2, -1]]], kp);
}, fadeOut: 0.3 });

// ===== 6. ИРОНИЯ =====
S.push({ s: at(21, -0.3), scene: 'court', fn(st, lt, k, t) {
  st.lbl.visible = t > atW(21, 'Times', -0.2); st.lbl.lookAt(st.camera.position);
  const bang = Math.max(0, Math.sin((t - at(21)) * 4)) * (t > atW(21, 'спроса', -0.3) ? 1 : 0);
  setPose(st.judge, idlePose(t, 9, { armR: [1.4 + bang * 0.6, 0.2, 0.9], emo: 'think', blink: blinkAt(t, 9) }));
  act(st.gpt, t, pose(t, 1, { emo: t > atW(21, 'судят') ? 'shock' : 'smug', headX: t > atW(21, 'Times') ? 0.25 : 0, look: [0.5, -0.3] }), 1);
  setPose(st.rep, idlePose(t, 7, { armR: [1.3, 0.3, 1.0], emo: 'angry', talk: Math.abs(Math.sin(t * 11)) * (t > atW(21, 'говорит') ? 0.8 : 0), blink: blinkAt(t, 7) }));
  crowdIdle(st.audience, t, (i) => ({ emo: 'shock', look: [0, 0.3] }));
  camKeys(st.camera, [[0, [0, 2.6, 10], [0, 1.8, -1]], [1, [-0.6, 1.9, 4.0], [-1.0, 1.7, 0.8]]], k);
}, fadeOut: 0.3 });

// ===== 7. ФИНАЛ =====
S.push({ s: at(23, -0.3), scene: 'school', fn(st, lt, k, t) {
  st.setDay(clamp(k * 1.4)); st.ds.visible = true; st.rules.visible = false; st.mini.visible = false; st.sheets.visible = false; st.answerBox.visible = false; st.qcloud.forEach(q => q.visible = false);
  st.drawBoard('А ТЫ КАК ДУМАЕШЬ?', 'ПИШИ В КОММЕНТАХ');
  st.gpt.position.set(-0.5, 0, 0.8); st.gpt.rotation.y = 0; st.ds.position.set(0.5, 0, 0.8); st.ds.rotation.y = 0;
  const side = Math.sin(t * 1.2) > 0;
  act(st.gpt, t, { ...pose(t, 1, { emo: 'smug', look: [side ? 1 : 0, 0], hipY: -0.45, legL: [1.5, 1.5], legR: [1.5, 1.5], armL: [0.6, 0.2, 1.0], armR: [0.6, 0.2, 1.0] }) }, 1);
  act(st.ds, t, { ...pose(t, 2, { emo: 'smug', look: [side ? 0 : -1, 0], hipY: -0.45, legL: [1.5, 1.5], legR: [1.5, 1.5], armL: [0.6, 0.2, 1.0], armR: [0.6, 0.2, 1.0] }) }, 2);
  camKeys(st.camera, [[0, [0, 1.5, 3.2], [0, 1.3, 0.8]], [0.6, [0, 1.9, 5.5], [0, 2.0, -1]], [1, [-3, 3.0, 8.5], [0, 2.6, -4]]], k);
}, fadeOut: 1.2 });

export const SHOTS = (() => {
  const all = S.sort((a, b) => a.s - b.s);
  all.forEach((s, i) => s.e = all[i + 1] ? all[i + 1].s : END);
  return all;
})();
