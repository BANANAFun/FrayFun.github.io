// ---------- shots 10: «Почему чайник шумит громче всего ДО кипения?» ----------
const handheld = (t, a = 4) => shake(t * .35, a, 1, 2);
const SHOTS = [];
function blinkAt(t, ph = 0) { return ((t + ph) % 3.1) < .1 ? 1 : 0; }
const loc = (wx, wy, x, y, s, f) => [(wx - x) / (s * f), (wy - y) / s];
const FY = 1770, FS = 760;            // feet line and figure size in the kitchen
const LX = 230, TX = 880;             // Lera / Tim positions
const face = (who, t, o = {}) => Object.assign({ eyes: 'normal', mouth: mouthFor(who, t, o.rest || 'smile'), blink: blinkAt(t, who === 'L' ? .7 : 0) }, o);
const W_ = t => WORDS.find(w => t >= w.s && t <= w.e);

// S0 hook — kettle roars, Lera asks the viewer
SHOTS.push({ start: 0, end: 3.72, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 470 + hh[0], y: kf(lt, [[0, 1200], [3.7, 1150]]) + hh[1], z: kf(lt, [[0, 1.42], [3.7, 1.2]]) };
  kitchenBG(ctx, t, cam, {});
  steam(ctx, KX - 200, KY - 360, t, .5);
  kettle(ctx, KX, KY, t, { shake: 1, led: 1, switchOn: 1 });
  noiseRings(ctx, KX, KY - 200, t, 1);
  drawLera(ctx, { x: LX, y: FY, s: FS, t, arms: { L: [.3, -.1], R: { ik: loc(420, 1180, LX, FY, FS, 1), bend: -1 } }, face: face('L', t, { look: [.6, -.2], browUp: 1 }) });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  meter(ctx, 960, 1040, .55 + .4 * Math.abs(Math.sin(t * 9)) * clamp(lt / .6), pop01(lt, .3));
  bigText(ctx, 'ГРОМЧЕ ВСЕГО', 540, 330, 100, '#fff', pop01(lt, .2), -.03);
  bigText(ctx, 'ДО КИПЕНИЯ?', 540, 460, 112, '#ffd23a', pop01(lt, 2.7), .02);
} });

// S1 Tim: "Ревёт — значит, вскипел"
SHOTS.push({ start: 3.72, end: 6.72, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: kf(lt, [[0, 700], [3, 760]]) + hh[0], y: 1060 + hh[1], z: 1.3 };
  kitchenBG(ctx, t, cam, {});
  const grab = clamp((lt - 1.6) / .5);
  kettle(ctx, KX + grab * 40, KY - grab * 60, t, { shake: 1 - grab * .6, led: 1, switchOn: 1 });
  noiseRings(ctx, KX, KY - 200, t, 1 - grab * .5);
  drawTim(ctx, { x: TX, y: FY, s: FS, flip: -1, t, lean: -.05, arms: { L: lt < 1.6 ? [.3, -.1] : { ik: loc(KX + 200, KY - 150 - grab * 60, TX, FY, FS, -1), bend: 1 }, R: lt < 1.6 ? { ik: loc(TX - 40, FY - 860, TX, FY, FS, -1), bend: 1 } : [.9, -2.2] },
    face: face('T', t, { look: [-.6, 0], eyes: lt < 1.2 ? 'normal' : 'smug', rest: 'smirk' }) });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  plate(ctx, 'РЕВЁТ = ВСКИПЕЛ?', 540, 400, 70, '#fff', INK, -.03, pop01(lt, .9));
} });

// S2 Lera: pour — tea doesn't brew — 80 degrees
SHOTS.push({ start: 6.72, end: 11.48, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 640 + hh[0], y: 1180 + hh[1], z: kf(lt, [[0, 1.55], [4.7, 1.75]]) };
  kitchenBG(ctx, t, cam, {});
  // kettle tilted pouring
  const tilt = kf(lt, [[0, 0], [.6, -.6], [2.6, -.6], [3.1, 0]]);
  ctx.save(); ctx.translate(800, 1260); ctx.rotate(tilt); kettle(ctx, 0, 0, t, { s: .62 }); ctx.restore();
  if (lt > .55 && lt < 2.7) { ctx.beginPath(); ctx.moveTo(680, 1105); ctx.quadraticCurveTo(650, 1150, 640, 1290); ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(190,230,255,.9)'; ctx.stroke(); }
  const tea = clamp((lt - 1.2) / 3) * .18;
  mugAt(ctx, 620, CTR, 1, '#ffd23a', tea + .02, 1);
  steam(ctx, 620, CTR - 150, t, .25, .8);
  const lvl = kf(lt, [[1.3, .2], [3, .8]]);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  thermo(ctx, 930, 1000, 380, lvl * .8, pop01(lt, 1.2));
  plate(ctx, 'ВСЕГО 80°', 540, 380, 80, '#ff4a3a', '#fff', -.04, pop01(lt, 3.0));
  if (lt > 1.6) plate(ctx, 'НЕ ЗАВАРИЛСЯ', 540, 1480, 60, '#fff', INK, .03, pop01(lt, 1.6));
} });

// S3 Tim to kettle: "ты что, меня обманул?!"
SHOTS.push({ start: 11.48, end: 13.65, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 4);
  const cam = { x: 700 + hh[0], y: 1080 + hh[1], z: kf(lt, [[0, 1.3], [2.1, 1.42]]) };
  kitchenBG(ctx, t, cam, {});
  const wake = clamp((lt - 1.6) / .2);
  kettle(ctx, KX, KY, t, { led: 0, face: wake > 0 ? { eyes: 'wide', mouth: 'pout', blink: 1 - wake, look: [.8, 0] } : null });
  drawTim(ctx, { x: TX - 60, y: FY, s: FS, flip: -1, t, lean: -.18, arms: { L: { ik: loc(KX + 120, KY - 260, TX - 60, FY, FS, -1), bend: 1 }, R: [.9, -2.2] },
    face: face('T', t, { look: [-.9, .2], browAng: -.35, rest: 'frown' }) });
  if (lt > .5) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(700, 420); ctx.rotate(.2); text(ctx, '?!', 0, 0, 120, '#ff4a3a', INK, 22, RUSSIAN, 900); ctx.restore(); }
} });

// S4 Kettle wakes up: "Я обманул? Да я честный чайник! Заглядывай внутрь." -> zoom in
SHOTS.push({ start: 13.65, end: 17.75, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const zin = easeIn(clamp((lt - 3.4) / .7));
  const cam = { x: KX + 10 + hh[0], y: KY - 210 + hh[1], z: lerp(2.1, 9, zin) };
  kitchenBG(ctx, t, cam, {});
  const hop = Math.abs(Math.sin(lt * 7)) * (lt < 1.4 ? 22 : 0);
  const fc = Object.assign({ eyes: lt > 3 ? 'happy' : 'normal', brow: lt < 1.4 ? .35 : -.1, browUp: lt > 1.4 ? 1 : 0, blink: blinkAt(t), cheeks: lt > 1.4, look: lt > 2.9 ? [0, .3] : [.5, 0] }, kMouth(t, lt > 2.9 ? 'grin' : 'smile'));
  kettle(ctx, KX, KY - hop, t, { face: fc, lidOpen: lt > 2.9 ? clamp((lt - 2.9) / .4) : (talking('K', t) ? .15 * Math.abs(Math.sin(t * 13)) : 0) });
  if (lt > 1.4 && lt < 3) { star5(ctx, KX - 230, KY - 420, 26, t, '#ffd23a'); star5(ctx, KX + 240, KY - 380, 20, -t, '#ffd23a'); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  plate(ctx, 'ЧЕСТНЫЙ ЧАЙНИК', 540, 330, 70, '#fff', INK, -.04, pop01(lt, 1.6) * (1 - zin));
  if (zin > 0) flash(ctx, zin * zin, '255,250,240');
} });

// S5 inside: heater > 100 °C, bubbles are born
SHOTS.push({ start: 17.75, end: 24.2, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const zout = easeOut(clamp(lt / .6));
  const cam = { x: 540 + hh[0], y: kf(lt, [[0, 1400], [1.8, 1380], [3.4, 1000], [6.4, 980]]) + hh[1], z: lerp(2.2, kf(lt, [[0, 1.6], [1.8, 1.55], [3.4, 1.02], [6.4, .98]]), zout) };
  insideBG(ctx, t, cam, 0, { coilGlow: clamp(lt / 1.2), inner: (c, wtop) => { if (lt > 3.2) bubbles(c, lt - 3.2, wtop, { mode: 'collapse', collapseY: 1250, rate: 4, speed: 150 }); } });
  if (lt < .6) flash(ctx, 1 - zout, '255,250,240');
  applyCam(ctx, cam, 1);
  plate(ctx, 'НАГРЕВАТЕЛЬ', 350, 1460, 50, '#ffd23a', INK, .02, pop01(lt, .6));
  plate(ctx, '> 100°C', 790, 1460, 56, '#ff4a3a', '#fff', -.06, pop01(lt, 1.3));
  if (lt > 3.5) plate(ctx, 'ПУЗЫРЬКИ ПАРА', 540, 760, 58, '#fff', INK, -.03, pop01(lt, 4.3));
} });

// S6 cold water on top: bubble rises, cools — ХЛОП!
const KHLOP = 4.68;
SHOTS.push({ start: 24.2, end: 30.42, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: kf(lt, [[0, 960], [2, 1000], [3.6, 1080], [6, 1000]]) + hh[1], z: kf(lt, [[0, 1.0], [2, 1.0], [3.6, 1.35], [KHLOP, 1.45], [KHLOP + .2, 1.2], [6, 1.05]]) };
  const q = lt > KHLOP && lt < KHLOP + .4 ? (1 - (lt - KHLOP) / .4) : 0; cam.x += Math.sin(t * 60) * 22 * q; cam.y += Math.cos(t * 50) * 16 * q;
  insideBG(ctx, t, cam, 0, { inner: (c, wtop) => {
    // cold zone tint on top
    c.fillStyle = 'rgba(80,150,255,.22)'; c.fillRect(0, wtop, 1080, 560);
    bubbles(c, lt + 3, wtop, { mode: 'collapse', collapseY: 1080, rate: 3.5, speed: 160, sizeK: .7 });
    // the hero bubble
    const ry = kf(lt, [[1.6, 1500], [KHLOP - .05, 1050]], t => t);
    const rr = lt < KHLOP - .5 ? 70 * easeOut(clamp((lt - 1.4) / .4)) : lerp(70, 22, clamp((lt - (KHLOP - .5)) / .5));
    if (lt > 1.4 && lt < KHLOP) bubbleGuy(c, 540 + Math.sin(lt * 4) * 20, ry, rr, ry < 1250 ? 'scared' : 'happy', 1, t);
    if (lt >= KHLOP) popStar(c, 540, 1050, 120, (lt - KHLOP) / .6, 9);
  } });
  applyCam(ctx, cam, 1);
  plate(ctx, 'ХОЛОДНАЯ', 760, 640, 56, '#5fb0ff', '#fff', .04, pop01(lt, .6));
  plate(ctx, 'ГОРЯЧАЯ', 300, 1420, 52, '#ff7a2a', '#fff', -.04, pop01(lt, .9));
  if (lt >= KHLOP - .05) bigText(ctx, 'ХЛОП!', 540, 900, 150, '#ffd23a', pop01(lt, KHLOP - .05, .2) * (lt > 6 ? 0 : 1), -.08);
} });

// S7 thousands of pops = roar
SHOTS.push({ start: 30.42, end: 33.6, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 5);
  const cam = { x: 540 + hh[0] + Math.sin(t * 50) * 6, y: 1000 + hh[1], z: kf(lt, [[0, 1.0], [3.2, 0.92]]) };
  insideBG(ctx, t, cam, .1, { inner: (c, wtop) => { c.fillStyle = 'rgba(80,150,255,.18)'; c.fillRect(0, wtop, 1080, 560); bubbles(c, lt + 6, wtop, { mode: 'collapse', collapseY: 1050, rate: 22, speed: 220, sizeK: .6 }); } });
  applyCam(ctx, cam, 1);
  const n = Math.floor(clamp(lt / 2) * 1000);
  plate(ctx, '×' + n, 540, 1480, 92, '#fff', INK, -.04, pop01(lt, .1));
  bigText(ctx, 'РЁВ!', 540, 760, 170, '#ff4a3a', pop01(lt, 2.0), .05);
  meter(ctx, 960, 560, .9 + .1 * Math.sin(t * 20), .7);
} });

// S8 all water hot — bubbles float up and gently "буль"
SHOTS.push({ start: 33.6, end: 40.7, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const heat = clamp(lt / 2.4);
  const cam = { x: 540 + hh[0], y: kf(lt, [[0, 1050], [7, 900]]) + hh[1], z: kf(lt, [[0, 1.0], [7, 1.12]]) };
  insideBG(ctx, t, cam, heat, { inner: (c, wtop) => {
    if (heat < 1) bubbles(c, lt + 6, wtop, { mode: 'collapse', collapseY: 1050 - heat * 400, rate: 10 * (1 - heat) + 1, speed: 200, sizeK: .6 });
    if (lt > 2.2) bubbles(c, lt - 2.2, wtop, { mode: 'surface', rate: 5, speed: 230, sizeK: .9 });
  } });
  applyCam(ctx, cam, 1);
  thermo(ctx, 960, 760, 300, .55 + .45 * heat, .8);
  plate(ctx, 'ВЕЗДЕ ГОРЯЧО', 540, 1450, 58, '#ff9a3a', '#fff', .03, pop01(lt, 1.6));
  if (lt > 4.4) { const p = ((lt - 4.4) * 1.2) % 1; ctx.save(); ctx.globalAlpha = 1 - p; text(ctx, 'буль', 300 + ((lt * 1.7) % 1) * 400, 470 - p * 60, 64, '#fff', INK, 14, RUSSIAN, 900); ctx.restore(); }
  meter(ctx, 120, 760, lerp(.95, .35, clamp((lt - 2) / 3)), .7);
} });

// S9 Lera: "Поэтому перед кипением чайник и затихает" — chart
SHOTS.push({ start: 40.7, end: 43.45, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 1000 + hh[1], z: 1.08 };
  kitchenBG(ctx, t, cam, {});
  kettle(ctx, KX, KY, t, { led: 1, switchOn: 1, face: { eyes: 'happy', mouth: 'smile' } });
  steam(ctx, KX - 200, KY - 360, t, .8);
  drawLera(ctx, { x: LX, y: FY, s: FS, t, arms: { L: [.3, -.1], R: { ik: loc(330, 1000, LX, FY, FS, 1), bend: -1 } }, face: face('L', t, { look: [.5, -.4] }) });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  noiseChart(ctx, 170, 760, 760, 380, clamp(lt / 2.4), t);
  ctx.restore();
} });

// S10 Tim recaps: roar = early, quiet + bubbling = almost
SHOTS.push({ start: 43.45, end: 48.35, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 700 + hh[0], y: 1060 + hh[1], z: 1.2 };
  kitchenBG(ctx, t, cam, {});
  kettle(ctx, KX, KY, t, { led: 1, switchOn: 1, shake: lt < 2.3 ? .8 : .1, face: { eyes: 'normal', mouth: 'smile', look: [.7, -.2], blink: blinkAt(t) } });
  if (lt < 2.3) noiseRings(ctx, KX, KY - 200, t, .8); else steam(ctx, KX - 200, KY - 360, t, .8);
  drawTim(ctx, { x: TX, y: FY, s: FS, flip: -1, t, arms: { L: { ik: loc(TX - 140, FY - 520, TX, FY, FS, -1), bend: 1 }, R: { ik: loc(TX + 20, FY - 690, TX, FY, FS, -1), bend: -1 } }, headTilt: .08,
    face: face('T', t, { look: [-.3, -.6], eyes: 'normal', rest: 'flat' }) });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const c1 = pop01(lt, .8), c2 = pop01(lt, 2.5);
  plate(ctx, 'РЕВЁТ — РАНО', 540, 380, 66, '#ff4a3a', '#fff', -.03, c1);
  if (c1 > .9) crossMark(ctx, 920, 380, 46, c1);
  plate(ctx, 'ЗАТИХ, БУЛЬКАЕТ — ПОЧТИ', 540, 540, 54, '#ffd23a', INK, .02, c2);
  ctx.restore();
} });

// S11 Kettle: "Именно! А щелчок — значит, готово." — click, steam, tea brews
SHOTS.push({ start: 48.35, end: 51.45, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const CL = 1.25;
  const q = lt > CL && lt < CL + .25 ? 1 - (lt - CL) / .25 : 0;
  const cam = { x: KX + 120 + hh[0] + Math.sin(t * 70) * 10 * q, y: KY - 230 + hh[1], z: kf(lt, [[0, 1.9], [CL, 2.0], [CL + .15, 2.15], [3, 2.0]]) };
  kitchenBG(ctx, t, cam, {});
  const fc = Object.assign({ eyes: lt > CL ? 'wink' : 'normal', brow: -.1, browUp: 1, cheeks: true, look: [.3, -.2], blink: 0 }, kMouth(t, 'grin'));
  kettle(ctx, KX, KY, t, { led: lt < CL, switchOn: lt < CL, face: fc });
  steam(ctx, KX - 200, KY - 360, t, 1);
  mugAt(ctx, KX + 370, KY, .8, '#ffd23a', clamp((lt - 1.8) / 1) * .9 + .05, 1);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (lt > CL) { bigText(ctx, 'ЩЁЛК!', 540, 360, 130, '#ffd23a', pop01(lt, CL, .2), .06); checkMark(ctx, 860, 540, 60, pop01(lt, CL + .3)); }
} });

// S12 Lera: "Ты сейчас с чайником разговаривал?"
SHOTS.push({ start: 51.45, end: 54.1, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 360 + hh[0], y: 1120 + hh[1], z: kf(lt, [[0, 1.35], [2.6, 1.5]]) };
  kitchenBG(ctx, t, cam, { catAwake: true });
  kettle(ctx, KX, KY, t, { face: { eyes: 'normal', mouth: 'smile', look: [-.8, 0], blink: blinkAt(t, 1) } });
  steam(ctx, KX - 200, KY - 360, t, .5);
  drawLera(ctx, { x: LX + 40, y: FY, s: FS, t, arms: { L: [.9, -2.2], R: { ik: loc(LX + 180, FY - 470, LX + 40, FY, FS, 1), bend: -1 } }, propR: true,
    face: face('L', t, { look: [.9, 0], browOne: 1, eyes: 'smug', rest: 'smirk' }) });
  mugAt(ctx, LX + 190, FY - 430, .45, '#5fb0e8', .9, 0);
} });

// S13 Tim: "А ты разве нет?" — the kettle winks
SHOTS.push({ start: 54.1, end: 56.3, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 640 + hh[0], y: kf(lt, [[0, 1080], [2.2, 1040]]) + hh[1], z: kf(lt, [[0, 1.2], [2.2, 1.12]]) };
  kitchenBG(ctx, t, cam, { catAwake: true });
  kettle(ctx, KX, KY, t, { face: { eyes: lt > 1.3 ? 'wink' : 'normal', mouth: lt > 1.3 ? 'grin' : 'smile', look: [0, 0], cheeks: true } });
  drawTim(ctx, { x: TX, y: FY, s: FS, flip: -1, t, arms: { L: [.3, -.1], R: [.3, -.1] }, face: face('T', t, { look: [-.9, 0], eyes: 'half', rest: 'flat' }) });
  if (lt > 1.3) { star5(ctx, KX + 120, KY - 330, 26 * pop01(lt, 1.3), t, '#ffd23a'); }
} });
