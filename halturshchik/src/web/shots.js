// ---------- shots v2: «Халтурщик и арматура» ----------
const handheld = (t, a = 4) => shake(t * .35, a, 1, 2);
const SHOTS = [];
const shrugArms = { L: [1.25, 1.35], R: [1.25, 1.35] };
const thumbUp = { L: [.3, -.1], R: [1.4, 1.5] };
function blinkAt(t, ph = 0) { return ((t + ph) % 3.1) < .1 ? 1 : 0; }
function quakeOff(t, amp) { return [Math.sin(t * 47) * amp + Math.sin(t * 29) * amp * .5, Math.sin(t * 39 + 1) * amp * .4]; }

// S0 hook: Vasya pours concrete with no rebar, Petya ties rebar behind
SHOTS.push({ start: 0, end: 3.9, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 1080 + hh[1], z: 1.04 + lt * .03 };
  siteBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  // Petya in the back, tying a cage
  ctx.save(); ctx.globalAlpha = .95;
  for (let i = 0; i < 5; i++) line(ctx, 700 + i * 40, 1380, 700 + i * 40, 1240, 7, STEEL); for (let j = 0; j < 3; j++) line(ctx, 690, 1370 - j * 55, 870, 1370 - j * 55, 7, STEEL);
  drawStick(ctx, C(PETYA, { x: 940, y: 1400, s: 300, flip: -1, lean: -.15, arms: { L: { ik: [.3, -.42 + Math.sin(t * 9) * .03], bend: 1 }, R: { ik: [.28, -.36], bend: 1 } }, face: { eyes: 'normal', look: [.6, .4], mouth: 'flat', blink: blinkAt(t, 1) } }));
  ctx.restore();
  formwork(ctx, 120, 1640, 420, 140, clamp(lt / 3.5) * .9, 0);
  // Vasya with a bucket, pouring
  const pour = lt > 1.9 ? 1 : 0;
  drawStick(ctx, C(VASYA, { x: 640, y: 1520, s: 500, flip: -1, lean: pour ? -.12 : 0,
    arms: pour ? { L: { ik: [.36, -.62], bend: 1 }, R: { ik: [.42, -.5], bend: 1 } } : thumbUp,
    prop: (c, k, p) => { if (pour && k === 'L') { c.save(); c.translate(p[0], p[1]); c.rotate(-1.1); rrect(c, -.06, -.02, .12, .12, .015); fillStroke(c, '#8a8f99', .012); c.restore(); } },
    face: { eyes: 'half', mouth: mouthFor('V', t, 'smirk'), browOne: 1, look: [.5, 0], blink: blinkAt(t) }, headTilt: .05 }));
  if (pour) { const fx = 640 - .36 * 500 - 40; ctx.save(); ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(fx, 1270); ctx.quadraticCurveTo(fx - 50, 1380, fx - 70, 1520); ctx.lineWidth = 26; ctx.strokeStyle = '#a6a39b'; ctx.stroke(); ctx.restore(); }
  plate(ctx, 'БЕЗ АРМАТУРЫ', 330, 1740, 48, '#ff6a4a', '#fff', -.03, pop01(lt, 2.2));
} });

// S1 boss gives the task: two plots
SHOTS.push({ start: 3.9, end: 8.2, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 1060 + hh[1], z: 1.0 + lt * .02 };
  siteBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  // two plots with stakes and string
  for (const [px, c] of [[270, '#e8392f'], [810, '#2f63c9']]) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.setLineDash([16, 10]); rrect(ctx, px - 170, 1500, 340, 160, 4); ctx.stroke(); ctx.restore(); for (const [sx, sy] of [[-170, 1500], [170, 1500], [-170, 1660], [170, 1660]]) line(ctx, px + sx, sy, px + sx, sy - 40, 8, c); }
  drawStick(ctx, C(BOSS, { x: 540, y: 1540, s: 520, arms: lt > 2.4 ? { L: [1.75, .05], R: [1.75, .05] } : { L: [.3, -.1], R: { ik: [.2, -.52], bend: -1 } },
    prop: (c, k, p) => { if (k === 'R' && lt <= 2.4) { c.save(); c.translate(p[0] + .04, p[1]); rrect(c, -.03, -.12, .13, .17, .01); fillStroke(c, '#c8a46a', .012); rrect(c, -.015, -.1, .1, .13, .005); fillStroke(c, '#fff', .006); c.restore(); } },
    face: { eyes: 'normal', mouth: mouthFor('B', t, 'flat'), browAng: .1, blink: blinkAt(t, .4) } }));
  const sal = lt > 1.2;
  drawStick(ctx, C(VASYA, { x: 180, y: 1960, s: 560, arms: sal ? { L: [.3, -.1], R: { ik: [-.03, -.8], bend: -1 } } : POSE.idle.arms, face: { eyes: 'normal', mouth: 'grin', look: [.6, -.4] } }));
  drawStick(ctx, C(PETYA, { x: 900, y: 1960, s: 560, flip: -1, arms: sal ? { L: [.3, -.1], R: { ik: [-.03, -.8], bend: -1 } } : POSE.idle.arms, face: { eyes: 'normal', mouth: 'smile', look: [.6, -.4] } }));
  plate(ctx, 'ЗАДАНИЕ: ДОМИК', 540, 640, 66, '#ffd23a', INK, -.02, pop01(lt, 2.2));
  plate(ctx, 'ВАСЯ', 270, 1440, 40, '#ffffff', INK, 0, pop01(lt, .5)); plate(ctx, 'ПЕТЯ', 810, 1440, 40, '#ffffff', INK, 0, pop01(lt, .7));
} });

// S2 Vasya: fast build, 2 days
SHOTS.push({ start: 8.2, end: 11.45, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const day = clamp(lt / 2.8);
  const cam = { x: 540 + hh[0], y: 1060 + hh[1], z: 1.02 + lt * .03 };
  siteBG(ctx, t, cam, { sunX: lerp(200, 900, (lt * 1.6) % 1), sunY: 260 });
  applyCam(ctx, cam, 1);
  const hgt = easeOut(day) * 420;
  if (hgt > 5) { ctx.save(); ctx.beginPath(); ctx.rect(0, 1620 - hgt, 1080, hgt + 50); ctx.clip(); concHouse(ctx, 560, 1620, 420, 420, { seed: 4 }); ctx.restore(); }
  // Vasya zooming around
  const vx = 560 + Math.sin(lt * 9) * 300;
  drawStick(ctx, C(VASYA, { x: vx, y: 1800, s: 380, flip: Math.cos(lt * 9) > 0 ? 1 : -1, legs: walkLegs(lt, 30, .8), arms: walkArms(lt, 30, .8), lean: Math.cos(lt * 9) * .2, face: { eyes: 'happy', mouth: 'grin' } }));
  for (let i = 0; i < 3; i++) line(ctx, vx - Math.cos(lt * 9) * (80 + i * 40), 1650 + i * 30, vx - Math.cos(lt * 9) * (180 + i * 40), 1650 + i * 30, 6, 'rgba(255,255,255,.7)');
  calendar(ctx, 900, 560, 1.0, String(1 + Math.floor(day * 1.99)), (lt * 0.72) % 1 < .25 ? ((lt * .72) % 1) * 4 : 0);
  plate(ctx, '2 ДНЯ', 900, 760, 56, '#ffd23a', INK, .04, pop01(lt, 2.6));
  stopwatch(ctx, 170, 600, 80, t * 3);
} });

// S3 boss praises Vasya
SHOTS.push({ start: 11.45, end: 14.85, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 1060 + hh[1], z: 1.1 + lt * .02 };
  blurBG(ctx, c => { siteBG(c, t, cam); applyCam(c, cam, 1); concHouse(c, 760, 1500, 420, 420, { seed: 4 }); });
  applyCam(ctx, { x: 540, y: 960, z: 1 }, 1);
  drawStick(ctx, C(BOSS, { x: 330, y: 2000, s: 700, arms: thumbUp, face: { eyes: 'happy', mouth: mouthFor('B', t, 'grin'), blink: 0 }, headTilt: -.05, bob: Math.sin(t * 6) * .006 }));
  const proud = pop01(lt, 1.6);
  drawStick(ctx, C(VASYA, { x: 800, y: 2000, s: 660, flip: -1, arms: { L: [.95, -2.1], R: [.95, -2.1] }, squash: 1 + proud * .02, face: { eyes: 'smug', mouth: 'grin', browOne: 1 }, headTilt: -.08 }));
  // medal on Vasya
  if (proud > 0) { ctx.save(); ctx.translate(800 + 10, 2000 - .5 * 660); ctx.scale(proud, proud); line(ctx, -20, -60, 0, 0, 8, '#e8392f'); line(ctx, 20, -60, 0, 0, 8, '#2f63c9'); circle(ctx, 0, 14, 30); fillStroke(ctx, '#ffd23a', 6); star5(ctx, 0, 14, 16, 0, '#fff3a0'); ctx.restore(); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t; sparkle(ctx, 800 + Math.cos(a) * 200, 1300 + Math.sin(a) * 120 - 300, 26, proud * .9); }
  plate(ctx, 'МОЛОДЕЦ!', 540, 600, 84, '#5fe07a', INK, -.04, pop01(lt, 1.7));
} });

// S4 Petya: ties a steel cage for two weeks
SHOTS.push({ start: 14.85, end: 18.45, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 1060 + hh[1], z: 1.05 + lt * .03 };
  siteBG(ctx, t, cam, { sunX: lerp(200, 900, (lt * .9) % 1) });
  applyCam(ctx, cam, 1);
  // steel cage growing (walls as mesh)
  const g = clamp(lt / 3.2);
  ctx.save(); ctx.translate(560, 1600);
  const cols = Math.floor(2 + g * 9), rows = Math.floor(1 + g * 8);
  for (let i = 0; i < cols; i++) rebarRod(ctx, -210 + i * 46, 0, -210 + i * 46, -400, 12, .3);
  for (let j = 0; j < rows; j++) rebarRod(ctx, -230, -20 - j * 46, 230, -20 - j * 46, 12, .3);
  ctx.restore();
  drawStick(ctx, C(PETYA, { x: 240, y: 1600, s: 500, lean: .1, arms: { L: { ik: [.38, -.5 + Math.sin(t * 7) * .04], bend: -1 }, R: { ik: [.42, -.6], bend: -1 } }, face: { eyes: 'normal', mouth: 'flat', look: [.7, -.3], browAng: .2, blink: blinkAt(t, 2) } }));
  sweat(ctx, 350, 1140, 28, clamp((lt - 1) * 2));
  const days = 1 + Math.floor(g * 13.99);
  calendar(ctx, 900, 560, 1.0, String(days), (lt * 4) % 1 < .3 ? ((lt * 4) % 1) / .3 : 0);
  plate(ctx, '2 НЕДЕЛИ', 900, 760, 54, '#7fd0ff', INK, .04, pop01(lt, 2.9));
  plate(ctx, 'СТАЛЬНАЯ СЕТКА', 560, 1700, 46, STEEL_GLOW, INK, -.02, pop01(lt, 1.6));
} });

// S5 boss scolds Petya
SHOTS.push({ start: 18.45, end: 21.35, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const s5 = shake(t * 2, lt > .7 && lt < 2.2 ? 6 : 0);
  const cam = { x: 540 + hh[0] + s5[0], y: 1060 + hh[1] + s5[1], z: 1.12 };
  blurBG(ctx, c => siteBG(c, t, cam));
  applyCam(ctx, { x: 540, y: 960, z: 1 }, 1);
  const angry = lt > .5;
  drawStick(ctx, C(BOSS, { x: 330, y: 2000, s: 720, cols: angry ? ['#ffdede', '#ffdede'] : BOSS.cols, arms: angry ? { L: [.9, -2.2], R: [2.3, .5] } : POSE.idle.arms, lean: .06,
    face: { eyes: 'normal', mouth: mouthFor('B', t, 'frown'), browAng: -.45, look: [.6, 0] }, bob: Math.sin(t * 12) * .004 }));
  if (angry) { puff(ctx, 160, 1060 - (lt % .6) * 200, 40, t, '#ffffff', 4, .8 - (lt % .6)); puff(ctx, 500, 1060 - ((lt + .3) % .6) * 200, 40, t, '#ffffff', 5, .8 - ((lt + .3) % .6)); }
  drawStick(ctx, C(PETYA, { x: 820, y: 2020, s: 620, flip: -1, squash: .95, headTilt: .15, arms: POSE.idle.arms, face: { eyes: 'normal', mouth: 'frown', look: [.6, .5], browAng: .35, browUp: 1 } }));
  plate(ctx, 'ПРЕМИИ НЕ БУДЕТ', 540, 600, 64, '#ff5a3a', '#fff', -.03, pop01(lt, 1.6));
} });

// S6 blueprint: compression fine, tension 10x weaker
SHOTS.push({ start: 21.35, end: 27.4, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.0 + lt * .015 };
  blueprintBG(ctx, cam, t);
  applyCam(ctx, cam, 1);
  plate(ctx, 'СЛАБОСТЬ БЕТОНА', 540, 380, 62, '#ffd23a', INK, -.02, pop01(lt, .6));
  // left: compression, cube holds
  const ca = pop01(lt, 1.9); const pul = Math.sin(t * 8) * 10;
  cubeFace(ctx, 300, 1050, 200, { eyes: ca > 0 ? 'happy' : 'normal', mouth: 'grin', arms: true, flex: ca });
  arrow(ctx, 300, 620 - pul, 300, 760 - pul, '#e8392f', 40 * ca);
  plate(ctx, 'СЖАТИЕ', 300, 1130, 46, '#ff6a4a', '#fff', 0, ca);
  checkMark(ctx, 430, 700, 46, pop01(lt, 2.8));
  // right: tension, bar cracks
  const ta = pop01(lt, 3.8); const snap = lt > 5.0;
  const sp = snap ? easeOut(clamp((lt - 5.0) / .4)) * 60 : 0;
  ctx.save(); ctx.translate(-sp, 0); block(ctx, 640, 1000, 160, 90, 3); ctx.restore();
  ctx.save(); ctx.translate(sp, 0); block(ctx, 800, 1000, 160, 90, 4); ctx.restore();
  arrow(ctx, 660, 860, 600 - pul, 860, '#4aa8ff', 30 * ta); arrow(ctx, 940, 860, 1000 + pul, 860, '#4aa8ff', 30 * ta);
  if (snap && lt < 5.3) burst(ctx, 800, 955, 90, 9, '#ffd23a', 3);
  plate(ctx, 'РАСТЯЖЕНИЕ', 800, 1130, 46, '#7fd0ff', INK, 0, ta);
  bigText(ctx, '×10 СЛАБЕЕ', 800, 760, 64, '#ff6a4a', pop01(lt, 4.6), .04);
} });

// S7 earthquake mechanism: a wall swaying; one side squeezed, other stretched
SHOTS.push({ start: 27.4, end: 32.9, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.0 + lt * .02 };
  blueprintBG(ctx, cam, t);
  applyCam(ctx, cam, 1);
  const g = Math.sin(lt * 4.2) * clamp(lt / .8);
  // ground with wave
  ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.moveTo(-100, 1100); for (let x = -100; x <= 1180; x += 20) ctx.lineTo(x, 1100 + Math.sin(x * .02 - lt * 8) * 12 * clamp(lt / .8)); ctx.lineTo(1180, 1500); ctx.lineTo(-100, 1500); ctx.closePath(); fillStroke(ctx, '#8a6a46', 6);
  // bending wall (column)
  const bx = 540 + g * 30, top = 360, base = 1100, wdt = 200, bend = g * 160;
  ctx.beginPath(); ctx.moveTo(bx - wdt / 2, base); ctx.quadraticCurveTo(bx - wdt / 2 + bend * .2, (base + top) / 2, bx - wdt / 2 + bend, top); ctx.lineTo(bx + wdt / 2 + bend, top); ctx.quadraticCurveTo(bx + wdt / 2 + bend * .2, (base + top) / 2, bx + wdt / 2, base); ctx.closePath(); fillStroke(ctx, CONC, 7);
  ctx.save(); ctx.clip(); concreteTex(ctx, bx - 200, top, 500, base - top, 8); ctx.restore();
  // arrows on sides: inner side of bend squeezed (red, inward), outer stretched (blue, outward along height)
  const a = pop01(lt, 2.2) * clamp(Math.abs(g) * 1.5);
  const sq = g > 0 ? 1 : -1; // bending to the right: right side squeezed
  const sxR = bx + sq * (wdt / 2 + 50) + bend * .3, sxL = bx - sq * (wdt / 2 + 50) + bend * .3;
  if (a > .05) { arrow(ctx, sxR, 560, sxR, 680, '#e8392f', 30 * a); arrow(ctx, sxR, 900, sxR, 780, '#e8392f', 30 * a); arrow(ctx, sxL, 700, sxL, 520, '#4aa8ff', 30 * a); arrow(ctx, sxL, 760, sxL, 940, '#4aa8ff', 30 * a); }
  plate(ctx, 'СЖИМАЕТСЯ', 820, 1200, 44, '#ff6a4a', '#fff', .02, pop01(lt, 2.9)); plate(ctx, 'РАСТЯГИВАЕТСЯ', 280, 1440, 44, '#7fd0ff', INK, -.02, pop01(lt, 4.1));
  plate(ctx, 'ЗЕМЛЕТРЯСЕНИЕ', 540, 230, 56, '#ffd23a', INK, -.02, pop01(lt, .2));
} });

// S8 lunch outside, then the shake starts
SHOTS.push({ start: 32.9, end: 36.5, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const Q = 2.65; const q = lt > Q ? quakeOff(t, 16) : [0, 0];
  const cam = { x: 540 + hh[0] + q[0], y: 1080 + hh[1] + q[1], z: 1.0 + lt * .02 };
  siteBG(ctx, t, cam);
  applyCam(ctx, cam, .6); concHouse(ctx, 300, 1300, 330, 330, { seed: 4, crack: lt > Q ? (lt - Q) * .6 : 0 }); concHouse(ctx, 820, 1300, 330, 330, { seed: 7, col: '#d8d3c6' });
  applyCam(ctx, cam, .6); plate(ctx, 'ДОМ ВАСИ', 300, 1360, 34, '#ffffff', INK, 0, 1); plate(ctx, 'ДОМ ПЕТИ', 820, 1360, 34, '#ffffff', INK, 0, 1);
  applyCam(ctx, cam, 1);
  picnicTable(ctx, 540, 1780, 1.3);
  const jump = lt > Q ? Math.abs(Math.sin(t * 30)) * 12 : 0;
  cup(ctx, 420, 1610 - jump, 1.2, '#e8392f'); cup(ctx, 660, 1610 - jump * .7, 1.2, '#2f63c9'); sandwich(ctx, 540, 1610 - jump * .5, 1.2);
  const scared = lt > Q + .2;
  for (const [x, ch, fl, ph] of [[220, VASYA, 1, 0], [540, BOSS, 1, .5], [860, PETYA, -1, 1]]) drawStick(ctx, C(ch, { x, y: 1880, s: 440, flip: fl, arms: scared ? POSE.handsUp.arms : { L: [.3, -.1], R: { ik: [.3, -.5], bend: -1 } }, prop: (c, k, p) => { if (!scared && k === 'R') sandwich(c, p[0] + .03, p[1], .0015); }, face: { eyes: scared ? 'wide' : 'happy', mouth: scared ? 'o' : (Math.sin(t * 6 + ph) > 0 ? 'o' : 'smile') }, bob: scared ? Math.sin(t * 40) * .01 : 0 }));
  plate(ctx, 'ОБЕД. ВСЕ НА УЛИЦЕ', 540, 560, 52, '#ffffff', INK, -.02, pop01(lt, .6) * (lt < Q ? 1 : 0));
  bigText(ctx, 'ТРЯХНУЛО!', 540, 560, 110, '#ff5a3a', pop01(lt, Q), -.06);
} });

// S9 Vasya's house collapses (empty), everyone safe at distance
SHOTS.push({ start: 36.5, end: 41.0, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const C0 = 1.75; const qa = lt < 3 ? 14 : 4;
  const q = quakeOff(t, qa);
  const cam = { x: 540 + hh[0] + q[0], y: 1060 + hh[1] + q[1], z: kf(lt, [[0, 1.12], [C0, 1.05], [4.5, .98]]) };
  siteBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  const cl = clamp((lt - C0) / 1.0);
  concHouse(ctx, 560, 1560, 460, 460, { seed: 4, crack: clamp(lt / 1.4), collapse: cl, sway: cl > 0 ? 0 : Math.sin(t * 20) * .03 });
  if (lt > C0) { const pa = kf(lt, [[C0, .9], [C0 + 2.4, 0]]); for (let i = 0; i < 5; i++) puff(ctx, 340 + i * 110, 1520 - (lt - C0) * 80 - (i % 2) * 40, 110 + (lt - C0) * 60, t, '#e8dfcc', i + 2, pa); }
  // workers watching from a safe spot
  drawStick(ctx, C(VASYA, { x: 150, y: 1900, s: 420, arms: POSE.handsUp.arms, face: { eyes: 'wide', mouth: 'o', look: [.8, -.3] }, squash: lt > C0 + .5 ? .95 : 1 }));
  drawStick(ctx, C(BOSS, { x: 930, y: 1900, s: 420, flip: -1, arms: { L: { ik: [.05, -.78], bend: -1 }, R: { ik: [-.05, -.78], bend: 1 } }, face: { eyes: 'wide', mouth: 'o', look: [.8, -.3] } }));
  plate(ctx, 'ВНУТРИ НИКОГО', 540, 620, 60, '#5fe07a', INK, -.02, pop01(lt, 2.55));
} });

// S10 Petya's house sways and stands, rebar glows
SHOTS.push({ start: 41.0, end: 45.85, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const qa = lt < 3.2 ? 12 : 2;
  const q = quakeOff(t, qa);
  const cam = { x: 540 + hh[0] + q[0], y: 1060 + hh[1] + q[1], z: 1.0 + lt * .02 };
  siteBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  const xr = clamp((lt - .9) / .4) * (lt < 3.4 ? 1 : clamp(1 - (lt - 3.4) / .4));
  const glow = .5 + .5 * Math.sin(t * 10);
  concHouse(ctx, 560, 1560, 460, 460, { seed: 7, col: '#d8d3c6', xray: xr, glow, sway: Math.sin(lt * 9) * .06 * clamp(1 - (lt - 2.6) / 1.2) });
  plate(ctx, 'СТАЛЬ ДЕРЖИТ', 560, 620, 62, STEEL_GLOW, INK, -.02, pop01(lt, 1.1));
  checkMark(ctx, 880, 860, 70, pop01(lt, 3.9));
  drawStick(ctx, C(PETYA, { x: 150, y: 1900, s: 440, arms: lt > 3.9 ? { L: [2.6, .2], R: [2.6, .2] } : POSE.idle.arms, face: { eyes: lt > 3.9 ? 'happy' : 'wide', mouth: lt > 3.9 ? 'grin' : 'o', look: [.8, -.3] } }));
} });

// S11 norms: build with rebar where earthquakes happen
SHOTS.push({ start: 45.85, end: 50.1, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.0 + lt * .02 };
  blueprintBG(ctx, cam, t, '#1b3f6e');
  applyCam(ctx, cam, 1);
  // seismic map blob with waves
  ctx.save(); ctx.translate(540, 650);
  for (let k = 0; k < 4; k++) { const r = ((lt * 160 + k * 90) % 360) + 30; ctx.globalAlpha = clamp(1 - r / 390); circle(ctx, 0, 0, r); ctx.lineWidth = 8; ctx.strokeStyle = '#ff6a4a'; ctx.stroke(); }
  ctx.globalAlpha = 1; circle(ctx, 0, 0, 26); fillStroke(ctx, '#ff6a4a', 6); ctx.restore();
  plate(ctx, 'ГДЕ БЫВАЮТ ЗЕМЛЕТРЯСЕНИЯ', 540, 260, 46, '#ffd23a', INK, -.02, pop01(lt, .4));
  // document with stamp
  const d = easeOut(clamp((lt - 2.0) / .4));
  if (d > 0) { ctx.save(); ctx.translate(540, lerp(2300, 1520, d)); ctx.rotate(-.05); rrect(ctx, -220, -160, 440, 320, 10); fillStroke(ctx, '#f6ecd2', 7); text(ctx, 'НОРМЫ', 0, -100, 54, '#5a3a20', INK, 0, RUSSIAN, 900); for (let i = 0; i < 4; i++) line(ctx, -170, -40 + i * 36, 170 - (i % 2) * 60, -40 + i * 36, 5, 'rgba(90,60,30,.45)');
    const st = clamp((lt - 2.9) / .25); if (st > 0) { ctx.save(); ctx.translate(60, 90); ctx.rotate(-.18); const sc = lerp(2, 1, easeOut(st)); ctx.scale(sc, sc); ctx.globalAlpha = clamp(st * 2); rrect(ctx, -170, -40, 340, 80, 10); ctx.lineWidth = 9; ctx.strokeStyle = '#d02a2a'; ctx.stroke(); text(ctx, 'АРМИРОВАТЬ', 0, 4, 46, '#d02a2a', INK, 0, RUSSIAN, 900); ctx.restore(); }
    ctx.restore(); }
} });

// S12 boss hands the bonus to Petya, embarrassed
SHOTS.push({ start: 50.1, end: 52.25, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 1060 + hh[1], z: 1.08 };
  blurBG(ctx, c => { siteBG(c, t, cam); applyCam(c, cam, 1); concHouse(c, 760, 1480, 380, 380, { seed: 7, col: '#d8d3c6' }); });
  applyCam(ctx, { x: 540, y: 960, z: 1 }, 1);
  const give = easeOut(clamp((lt - .3) / .5));
  drawStick(ctx, C(BOSS, { x: 330, y: 2000, s: 680, headTilt: .12, blush: true, arms: { L: [.3, -.1], R: { ik: [lerp(.2, .36, give), -.5], bend: -1 } }, face: { eyes: 'normal', mouth: mouthFor('B', t, 'flat'), look: [.4, .5], browAng: .3, browUp: 1 } }));
  moneyBag(ctx, lerp(500, 600, give), 2000 - .5 * 680 - 30, .9);
  drawStick(ctx, C(PETYA, { x: 830, y: 2000, s: 660, flip: -1, arms: give > .8 ? { L: { ik: [.36, -.5], bend: 1 }, R: [.3, -.1] } : POSE.idle.arms, face: { eyes: 'happy', mouth: 'grin' } }));
  plate(ctx, 'ПРЕМИЯ', 600, 1600, 50, '#5fe07a', INK, .03, pop01(lt, .7));
} });

// S13 Vasya on the rubble: "at least I was fast"
SHOTS.push({ start: 52.25, end: 56.0, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 1060 + hh[1], z: 1.04 + lt * .02 };
  siteBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  concHouse(ctx, 560, 1600, 460, 460, { seed: 4, collapse: 1 });
  const sh = kf(lt, [[1.0, 0], [1.3, 1, backOut]]);
  drawStick(ctx, C(VASYA, { x: 560, y: 1480, s: 480, legs: { L: [1.45, -1.45], R: [1.35, -1.35] }, shadow: false, headTilt: .12 * sh,
    arms: { L: [lerp(.3, 1.25, sh), lerp(-.1, 1.35, sh)], R: [lerp(.3, 1.25, sh), lerp(-.1, 1.35, sh)] },
    face: { eyes: 'half', mouth: mouthFor('V', t, 'smirk'), browUp: sh, look: [.3, 0] } }));
  stopwatch(ctx, 860, 640, 90, t * 2);
  puff(ctx, 300, 1640, 60, t, '#e8dfcc', 3, .5); puff(ctx, 820, 1650, 50, t, '#e8dfcc', 4, .4);
  plate(ctx, 'ЗАТО БЫСТРО', 540, 560, 64, '#ffd23a', INK, -.04, pop01(lt, 1.6));
} });
