// ---------- shots: «Зачем в бетон кладут железо» ----------
const handheld = (t, a = 4) => shake(t * .35, a, 1, 2);
const SHOTS = [];
const crossArms = { L: { ik: [.1, -.42], bend: -1 }, R: { ik: [-.1, -.44], bend: -1 } };
const shrugArms = { L: [1.25, 1.35], R: [1.25, 1.35] };
const point = (side) => side === 'R' ? { L: [.3, -.1], R: [1.75, .05] } : { L: [1.75, .05], R: [.3, -.1] };
function blinkAt(t, ph = 0) { return ((t + ph) % 3.1) < .1 ? 1 : 0; }

// S0 hook: grandpa lays rebar, guy is sceptical and knocks on a block
SHOTS.push({ start: 0, end: 4.62, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0] - lt * 8, y: 1090 + hh[1], z: 1.0 + lt * .03 + (lt > 3.6 ? .05 * easeOut(clamp((lt - 3.6) / .3)) : 0), r: 0 };
  if (lt > 3.62 && lt < 3.9) { const s = shake(t * 3, 10); cam.x += s[0]; cam.y += s[1]; }
  yardBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  mixer(ctx, 1090, 1500, 1.0, t); sandPile(ctx, 980, 1600, .9); brickStack(ctx, 40, 1560, 1.0);
  formwork(ctx, 330, 1580, 440, 130, 0, 1);
  // grandpa bends over the form, placing a rod
  const dip = Math.sin(lt * 3.2) * .5 + .5;
  drawStick(ctx, C(DED, { x: 790, y: 1560, s: 500, flip: -1, lean: -.18 - dip * .05,
    arms: { L: { ik: [.42, -.18 + dip * .06], bend: 1 }, R: { ik: [.36, -.2 + dip * .06], bend: 1 } },
    prop: (c, k, p) => { if (k === 'R') { line(c, p[0] - .5, p[1] + .05, p[0] + .1, p[1] - .02, .03, INK); line(c, p[0] - .5, p[1] + .05, p[0] + .1, p[1] - .02, .018, STEEL); } },
    face: { eyes: 'normal', look: [.6, .6], mouth: lt > 3.9 ? 'smirk' : 'flat', blink: blinkAt(t, 1), browOne: lt > 4 ? 1 : 0 } }));
  // sceptical guy
  const knock = lt > 2.9 ? 1 : 0; const kk = lt > 3.5 && lt < 4.1 ? Math.abs(Math.sin((lt - 3.5) * 16)) : 0;
  block(ctx, 50, 1600, 150, 130, 7);
  drawStick(ctx, C(GUY, { x: 270, y: 1560, s: 500, flip: 1,
    arms: knock ? { L: { ik: [-.36, -.2 - kk * .06], bend: -1 }, R: [.3, -.15] } : crossArms,
    headTilt: knock ? -.08 : .06,
    face: { eyes: knock ? 'normal' : 'half', look: knock ? [-.6, .2] : [.7, 0], mouth: mouthFor('A', t, 'smirk'), browOne: 1, browAng: -.1, blink: blinkAt(t) } }));
  if (lt > 3.55 && lt < 3.75) burst(ctx, 180, 1480, 50, 9, '#fff', 3);
  if (lt > 3.8 && lt < 4.0) burst(ctx, 160, 1500, 44, 9, '#fff', 4);
  plate(ctx, 'ТУК-ТУК', 170, 1680, 44, '#ffffff', INK, -.1, pop01(lt, 3.55) * (lt < 4.5 ? 1 : 0));
} });

// S1 grandpa close-up: "как камень, говоришь?"
SHOTS.push({ start: 4.62, end: 7.45, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 960 + hh[1] - lt * 8, z: 1.12 + lt * .02 };
  blurBG(ctx, c => { yardBG(c, t, cam); applyCam(c, cam, 1); formwork(c, 300, 1640, 440, 130, 0, 1); });
  applyCam(ctx, { x: 540 + hh[0] * .5, y: 960, z: 1 }, 1);
  const show = kf(lt, [[1.55, 0], [1.95, 1, backOut]]);
  drawStick(ctx, C(DED, { x: 540, y: 2100, s: 1550, shadow: false, headTilt: Math.sin(t * 1.4) * .03 - .04, bob: Math.sin(t * 3) * .004,
    arms: show > 0 ? { L: [.25, -.1], R: { ik: [lerp(.3, .26, show), lerp(-.3, -.72, show)], bend: -1 } } : POSE.idle.arms, armLen: 1.2,
    prop: (c, k, p) => { if (k === 'R' && show > 0) { c.save(); c.translate(p[0], p[1] - .02); c.scale(.0009 * show, .0009 * show); cubeFace(c, 0, 0, 120, { eyes: 'normal', mouth: 'smile' }); c.restore(); } },
    face: { eyes: lt < 1.5 ? 'smug' : 'normal', mouth: mouthFor('I', t, 'smirk'), browOne: -1, look: [-.2, 0], blink: blinkAt(t, .5) } }));
  if (show > .9) sparkle(ctx, 540 + 300, 2100 - .9 * 1550 - 40, 50, kf(lt, [[1.95, 1], [2.5, 0]]));
} });

// S2 compression: cube flexes, a truck drops on it and it holds
SHOTS.push({ start: 7.45, end: 13.62, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const TD = 4.3, LAND = 4.75; // truck drop starts / lands (lt)
  let cam = { x: 540 + hh[0], y: kf(lt, [[0, 1000], [2.5, 1080], [TD, 980], [LAND, 1060]]) + hh[1], z: kf(lt, [[0, .95], [2.5, 1.12], [TD, .95]]) };
  if (lt > LAND && lt < LAND + .4) { const s = shake(t * 4, 26 * (1 - (lt - LAND) / .4)); cam.x += s[0]; cam.y += s[1]; }
  yardBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  rrect(ctx, 360, 1560, 360, 40, 8); fillStroke(ctx, '#6d7480', 7);
  const landed = lt > LAND; const sq = landed ? kf(lt, [[LAND, .9], [LAND + .3, 1, elastic]]) : 1;
  cubeFace(ctx, 540, 1560, 220, { arms: true, flex: kf(lt, [[1.7, 0], [2.0, 1, backOut], [3.6, 1], [3.9, 0]]), squash: sq,
    eyes: landed ? (lt < LAND + .6 ? 'squint' : 'happy') : (lt > TD ? 'wide' : 'normal'), mouth: landed ? (lt < LAND + .6 ? 'teeth' : 'grin') : (lt > TD ? 'o' : 'smile'), look: lt > TD - .2 && !landed ? [0, -1] : [0, 0] });
  // size label
  const lab = pop01(lt, 2.6);
  if (lab > 0 && lt < TD) { ctx.save(); ctx.globalAlpha = clamp(lab); line(ctx, 430, 1620, 650, 1620, 6, '#fff'); line(ctx, 430, 1600, 430, 1640, 6, '#fff'); line(ctx, 650, 1600, 650, 1640, 6, '#fff'); ctx.restore(); plate(ctx, '10 СМ', 540, 1690, 52, '#ffffff', INK, 0, lab); }
  // compression arrows + plate
  const ar = pop01(lt, .2);
  if (lt < TD) { const pul = Math.sin(t * 8) * 10; arrow(ctx, 540, 1000 - pul, 540, 1150 - pul, '#e8392f', 44 * ar); plate(ctx, 'СЖАТИЕ', 540, 820, 78, '#ffd23a', INK, -.03, ar); }
  // truck
  if (lt > TD) {
    const ty = landed ? 1560 - 220 - 34 + 0 - (lt < LAND + .3 ? Math.sin((lt - LAND) / .3 * Math.PI) * 30 : 0) : lerp(-500, 1306, easeIn(clamp((lt - TD) / (LAND - TD))));
    truck(ctx, 540, ty + 22, .85, t);
    if (!landed) for (let i = 0; i < 3; i++) line(ctx, 330 + i * 200, ty - 330, 330 + i * 200, ty - 520, 6, 'rgba(255,255,255,.7)');
  }
  if (landed && lt < LAND + .35) burst(ctx, 540, 1350, 200 * easeOut((lt - LAND) / .35), 12, '#ffd23a', 6);
  if (landed) { const pa = kf(lt, [[LAND, 1], [LAND + .8, 0]]); puff(ctx, 330, 1570, 80 * (1 + lt - LAND), t, '#efe3cf', 2, pa); puff(ctx, 750, 1570, 80 * (1 + lt - LAND), t, '#efe3cf', 3, pa); }
  plate(ctx, '> 20 ТОНН', 540, 760, 84, '#ff5a3a', '#fff', .04, pop01(lt, LAND + .25));
  // guy reacting at the edge
  drawStick(ctx, C(GUY, { x: 960, y: 1880, s: 520, flip: -1, arms: landed ? POSE.handsUp.arms : POSE.idle.arms, face: { eyes: landed ? 'wide' : 'normal', mouth: landed ? 'o' : 'flat', look: [-.6, -.4] }, headTilt: .05 }));
} });

// S3 tension: two workers pull a concrete bar, it snaps
SHOTS.push({ start: 13.62, end: 17.62, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const SNAP = 2.5;
  const cam = { x: 540 + hh[0], y: 1000 + hh[1], z: 1.0 + lt * .03 };
  if (lt > SNAP && lt < SNAP + .35) { const s = shake(t * 4, 18); cam.x += s[0]; cam.y += s[1]; }
  yardBG(ctx, t, cam, { houseX: 900 });
  applyCam(ctx, cam, 1);
  const snapped = lt > SNAP; const sp = snapped ? easeOut(clamp((lt - SNAP) / .5)) * 200 : 0;
  const strain = kf(lt, [[0, 0], [SNAP, 1]]);
  const by = 1080, half = 230;
  // ropes and bar halves
  const L0 = 540 - half - sp, R0 = 540 + half + sp;
  const lx = snapped ? 150 - sp * .8 : 150 - strain * 12, rx = snapped ? 930 + sp * .8 : 930 + strain * 12;
  line(ctx, L0, by - 45, lx + 60, by + 160, 8, '#7a5a3a'); line(ctx, R0, by - 45, rx - 60, by + 160, 8, '#7a5a3a');
  ctx.save(); ctx.translate(540 - sp, by + (snapped ? sp * .3 : 0)); ctx.rotate(snapped ? -sp * .001 : 0);
  block(ctx, -half, 0, half, 90, 3); ctx.restore();
  ctx.save(); ctx.translate(540 + sp, by + (snapped ? sp * .3 : 0)); ctx.rotate(snapped ? sp * .001 : 0);
  block(ctx, 0, 0, half, 90, 4); ctx.restore();
  if (!snapped && lt > 1.3) { const ck = clamp((lt - 1.3) / (SNAP - 1.3)); ctx.beginPath(); ctx.moveTo(540, by); ctx.lineTo(530, by - 30 * ck); ctx.lineTo(548, by - 55 * ck); ctx.lineTo(536, by - 90 * ck); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  if (snapped && lt < SNAP + .3) burst(ctx, 540, by - 45, 160 * easeOut((lt - SNAP) / .3), 11, '#ffd23a', 8);
  // outward arrows
  const ar = pop01(lt, .25);
  if (!snapped) { const pul = Math.sin(t * 8) * 10; arrow(ctx, 640 + pul, 900, 840 + pul, 900, '#2f8de8', 40 * ar); arrow(ctx, 440 - pul, 900, 240 - pul, 900, '#2f8de8', 40 * ar); }
  plate(ctx, 'РАСТЯЖЕНИЕ', 540, 720, 74, '#7fd0ff', INK, .03, ar);
  plate(ctx, 'В 10 РАЗ СЛАБЕЕ', 540, 1540, 60, '#ff5a3a', '#fff', -.03, pop01(lt, SNAP + .2));
  // workers
  const fall = snapped ? easeOut(clamp((lt - SNAP) / .45)) : 0;
  for (const [x, fl, col, h] of [[lx, 1, '#e8392f', '#f6c21c'], [rx, -1, '#7a4bc4', '#ffffff']]) {
    drawStick(ctx, C(WORKER(col, h), { x: x, y: 1460 + fall * 40, s: 470, flip: fl, lean: (-.35 - strain * .1) - fall * 1.0,
      legs: fall > .5 ? { L: [1.6, -.4], R: [1.9, -.2] } : { L: [-.35, -.05], R: [.45, -.15] },
      arms: { L: { ik: [.36, -.4], bend: 1 }, R: { ik: [.38, -.36], bend: 1 } },
      face: { eyes: fall > .3 ? 'spiral' : 'squint', mouth: fall > .3 ? 'o' : 'teeth', browAng: .3 }, t }));
  }
} });

// S4 guy shrugs next to the bench form
SHOTS.push({ start: 17.62, end: 20.38, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 600 + hh[0], y: 1100 + hh[1], z: 1.2 - lt * .02 };
  blurBG(ctx, c => yardBG(c, t, cam));
  applyCam(ctx, cam, 1);
  formwork(ctx, 560, 1600, 440, 130, 1, 0);
  const sh = kf(lt, [[.05, 0], [.3, 1, backOut], [1.0, 1], [1.3, .3], [1.6, 1]]);
  drawStick(ctx, C(GUY, { x: 380, y: 1580, s: 600, headTilt: .12 * sh,
    arms: { L: [lerp(.3, 1.25, sh), lerp(-.1, 1.35, sh)], R: [lerp(.3, 1.25, sh), lerp(-.1, 1.35, sh)] }, squash: 1 - sh * .03,
    face: { eyes: 'half', mouth: mouthFor('A', t, 'flat'), browUp: sh, look: [.4, 0], blink: blinkAt(t, 2) } }));
  plate(ctx, '?', 680, 820, 90, '#ffffff', INK, .1, pop01(lt, .3));
} });

// S5 "sit on the beam" -> it sags
SHOTS.push({ start: 20.38, end: 24.1, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const SIT = 1.95, SAG = 2.8;
  const cam = { x: 540 + hh[0], y: 1060 + hh[1], z: kf(lt, [[0, 1.05], [SIT, .98], [SAG + .3, 1.08]]) };
  yardBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  const sag = kf(lt, [[SAG - .1, 0], [SAG + .35, 70, elastic]]);
  bench(ctx, 170, 1420, 740, sag, { h: 80 });
  // guy jumps onto the beam
  const jumpP = clamp((lt - SIT + .5) / .5);
  const gx = lerp(980, 540, jumpP), gy = lt < SIT - .5 ? 1720 : lt < SIT ? lerp(1720, 1340, jumpP) - Math.sin(jumpP * Math.PI) * 220 : 1340 + sag * 2 * 1;
  const sitting = lt >= SIT;
  drawStick(ctx, C(GUY, { x: gx, y: gy, s: 500, flip: -1, squash: sitting ? kf(lt, [[SIT, .85], [SIT + .2, 1, backOut]]) : 1,
    legs: sitting ? { L: [1.45, -1.45], R: [1.35, -1.35] } : (jumpP > 0 && jumpP < 1 ? { L: [.8, -1.2], R: [.6, -1.0] } : { L: [.12, -.05], R: [.12, -.05] }),
    arms: sitting ? (lt > SAG ? POSE.handsUp.arms : { L: [.6, -.3], R: [.6, -.3] }) : POSE.idle.arms, shadow: !sitting && jumpP === 0,
    face: { eyes: lt > SAG ? 'wide' : 'normal', mouth: lt > SAG ? 'o' : 'smile', look: lt > SAG ? [0, 1] : [.3, 0] } }));
  if (lt > SAG && lt < SAG + .25) burst(ctx, 540, 1460 + sag * 2, 90, 9, '#fff', 2);
  // grandpa points
  drawStick(ctx, C(DED, { x: 190, y: 1920, s: 600, flip: 1, arms: lt < 1.6 ? { L: [.3, -.1], R: [2.4, .3] } : point('R'),
    face: { eyes: 'normal', mouth: mouthFor('I', t, 'smile'), browOne: 1, look: [.6, -.2], blink: blinkAt(t, .7) } }));
} });

// S6 blueprint: top squeezed, bottom stretched, cracks
SHOTS.push({ start: 24.1, end: 28.42, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: kf(lt, [[0, .95], [4.3, 1.12]]) };
  blueprintBG(ctx, cam, t);
  applyCam(ctx, cam, 1);
  const sag = 60;
  bench(ctx, 110, 1000, 860, sag, { h: 170, cracks: clamp((lt - 3.4) / .6) });
  drawStick(ctx, C(GUY, { x: 540, y: 1000 - 170 + sag * 2 - 4, s: 260, flip: -1, legs: { L: [1.45, -1.45], R: [1.35, -1.35] }, arms: POSE.handsUp.arms, face: { eyes: 'wide', mouth: 'o' }, shadow: false }));
  const top = pop01(lt, .1), bot = pop01(lt, 1.6);
  const pul = Math.sin(t * 9) * 12;
  for (const [x, d] of [[200, 1], [880, -1]]) arrow(ctx, x - d * 90 - d * pul, 860 + (d > 0 ? 40 : 40), x + d * 60 - d * pul, 900, '#e8392f', 34 * top);
  plate(ctx, 'СЖАТИЕ', 540, 640, 70, '#ff6a4a', '#fff', -.02, top);
  for (const [x, d] of [[420, -1], [660, 1]]) arrow(ctx, x, 1180, x + d * 230 + d * pul, 1160, '#4aa8ff', 34 * bot);
  plate(ctx, 'РАСТЯЖЕНИЕ', 540, 1540, 70, '#7fd0ff', INK, .02, bot);
  if (lt > 3.4) { const g = clamp((lt - 3.4) / .5) * (.5 + .5 * Math.sin(t * 14)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(540, 1120, 10, 540, 1120, 300); gr.addColorStop(0, `rgba(255,60,40,${.45 * g})`); gr.addColorStop(1, 'rgba(255,60,40,0)'); ctx.fillStyle = gr; ctx.fillRect(200, 900, 700, 450); ctx.restore(); }
} });

// S7 rebar slides into the bottom, beam holds
SHOTS.push({ start: 28.42, end: 34.1, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2); const IN0 = .3, IN1 = 1.6, SIT = 2.45;
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: kf(lt, [[0, 1.0], [2.4, 1.06], [5.6, 1.14]]) };
  blueprintBG(ctx, cam, t);
  applyCam(ctx, cam, 1);
  const ins = easeOut(clamp((lt - IN0) / (IN1 - IN0)));
  const sag = lt > SIT ? kf(lt, [[SIT, 0], [SIT + .15, 8], [SIT + .5, 3, elastic]]) : 0;
  const glow = lt > 4.4 ? .5 + .5 * Math.sin(t * 10) : (lt > SIT ? .5 : 0);
  bench(ctx, 110, 1000, 860, sag, { h: 170, xray: true, rebar: true, rebarIn: ins, rebarW: 22, glow });
  for (let i = 0; i < 2; i++) { ctx.save(); beamPath(ctx, 110, 1000, 860, 170, sag); ctx.clip(); ctx.globalAlpha = .55; rebarRod(ctx, 128 + (1 - ins) * 1160, 1000 - 22 - (i + 1) * 0, 952 + (1 - ins) * 1160, 1000 - 22, 18, glow); ctx.restore(); }
  beamPath(ctx, 110, 1000, 860, 170, sag); fillStroke(ctx, null, 7);
  if (lt > IN0 && lt < IN1) { for (let i = 0; i < 4; i++) line(ctx, 980 + i * 60 + (1 - ins) * 300, 960 + i * 10, 1080 + i * 60 + (1 - ins) * 300, 960 + i * 10, 5, 'rgba(255,255,255,.6)'); }
  plate(ctx, 'СТАЛЬ ВНИЗУ', 540, 1440, 62, STEEL_GLOW, INK, -.02, pop01(lt, IN1 - .1) * (lt < SIT + .2 ? 1 : 0));
  // guy jumps on again (heavier landing), beam holds
  const jp = clamp((lt - SIT + .45) / .45);
  const gx = lerp(1000, 540, jp), gy = lt < SIT ? lerp(1500, 830, jp) - Math.sin(jp * Math.PI) * 160 : 830 + sag * 2;
  if (lt > SIT - .45) drawStick(ctx, C(GUY, { x: gx, y: gy, s: 280, flip: -1, legs: lt >= SIT ? { L: [1.45, -1.45], R: [1.35, -1.35] } : { L: [.8, -1.2], R: [.6, -1.0] }, arms: lt > SIT + .6 ? { L: [2.6, .2], R: [.3, -.1] } : POSE.handsUp.arms, face: { eyes: lt > SIT + .6 ? 'happy' : 'wide', mouth: lt > SIT + .6 ? 'grin' : 'o' }, shadow: false }));
  // tension arrows now caught by the steel
  const ar = pop01(lt, 3.6);
  if (ar > 0) { const pul = Math.sin(t * 9) * 8; arrow(ctx, 420, 1100, 230 - pul, 1100, '#4aa8ff', 30 * ar); arrow(ctx, 660, 1100, 850 + pul, 1100, '#4aa8ff', 30 * ar); }
  plate(ctx, 'ДЕРЖИТ РАСТЯЖЕНИЕ', 540, 1560, 54, '#7fd0ff', INK, .02, pop01(lt, 3.7));
  if (lt > 4.5) sparkle(ctx, 300 + ((t * 300) % 500), 990, 40, .9);
  checkMark(ctx, 900, 660, 90, pop01(lt, 4.6));
} });

// S8 heat: steel and concrete expand the same
SHOTS.push({ start: 34.1, end: 39.38, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.0 + lt * .015 };
  applyCam(ctx, cam, .05); drawSky(ctx, '#ff9a4a', '#ffe6a6', -400, 1900);
  applyCam(ctx, cam, .1); drawSun(ctx, 540, 330, 120, t, 1.6);
  applyCam(ctx, cam, 1);
  const heat = easeOut(clamp((lt - .6) / 2.2));
  // heat shimmer lines
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 6; for (let i = 0; i < 6; i++) { ctx.beginPath(); for (let y = 0; y < 220; y += 10) { const x = 200 + i * 140 + Math.sin(y * .05 + t * 6 + i) * 12; y ? ctx.lineTo(x, 560 + y) : ctx.moveTo(x, 560 + y); } ctx.stroke(); } ctx.restore();
  thermometer(ctx, 110, 1440, 520, .2 + heat * .75);
  const grow = heat * 70;
  // steel bar
  const sx0 = 260, L = 560;
  rebarRod(ctx, sx0, 980, sx0 + L + grow, 980, 44, heat * .5);
  cubeLike(ctx, sx0 + L + grow + 60, 980, 'happy');
  // concrete bar
  block(ctx, sx0, 1180, L + grow, 90, 5);
  cubeLike(ctx, sx0 + L + grow + 60, 1135, 'happy');
  plate(ctx, 'СТАЛЬ', sx0 + 110, 900, 44, '#ffffff', INK, 0, pop01(lt, .2)); plate(ctx, 'БЕТОН', sx0 + 120, 1040, 44, '#ffffff', INK, 0, pop01(lt, .35));
  // equal growth markers
  const ga = pop01(lt, 2.9);
  if (ga > 0) { ctx.save(); ctx.globalAlpha = clamp(ga); for (const y of [930, 1060]) { line(ctx, sx0 + L, y, sx0 + L, y + 60, 5, '#fff'); line(ctx, sx0 + L + grow, y, sx0 + L + grow, y + 60, 5, '#fff'); } ctx.restore(); bigText(ctx, '=', sx0 + L + grow / 2, 1050, 110, '#ffd23a', ga); }
  plate(ctx, 'РАСШИРЯЮТСЯ ОДИНАКОВО', 560, 1620, 50, '#ffd23a', INK, -.02, pop01(lt, 2.4));
  if (lt > 4.2) { checkMark(ctx, 860, 760, 80, pop01(lt, 4.2)); sparkle(ctx, 300, 900, 40, clamp((lt - 4.2) * 3)); sparkle(ctx, 700, 1250, 34, clamp((lt - 4.4) * 3)); }
} });
function cubeLike(ctx, x, y, eyes) { ctx.save(); ctx.translate(x, y); ctx.scale(120, 120); drawFace(ctx, 0, 0, .3, { eyes, mouth: 'grin' }, {}, null); ctx.restore(); }

// S9 rust: bare steel rusts in the rain, steel in concrete stays clean
SHOTS.push({ start: 39.38, end: 42.2, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.02 + lt * .02 };
  applyCam(ctx, cam, .05); drawSky(ctx, '#6f8fae', '#c9d6e2', -400, 1900);
  applyCam(ctx, cam, 1);
  ctx.fillStyle = '#5f8f4a'; ctx.fillRect(-200, 1420, 1500, 800);
  ctx.save(); ctx.translate(0, -190);
  line(ctx, 540, 380, 540, 1500, 8, 'rgba(255,255,255,.7)');
  cloudRain(ctx, 270, 520, 150, t); cloudRain(ctx, 810, 520, 150, t + .3);
  const rust = clamp((lt - .5) / 1.8);
  // left: bare bar
  line(ctx, 160, 1200, 380, 1200, 52, INK); line(ctx, 160, 1200, 380, 1200, 40, mix('#9aa3ad', '#8a3f1c', rust));
  if (rust > .3) { ctx.fillStyle = '#a0461e'; const R = rng(4); for (let i = 0; i < 20 * rust; i++) { circle(ctx, 170 + R() * 200, 1190 + R() * 30, 5 + R() * 8); ctx.fill(); } }
  cubeLike(ctx, 270, 1100, rust > .5 ? 'x' : 'normal');
  // right: bar inside a concrete block (cut away)
  block(ctx, 640, 1330, 340, 260, 6);
  rrect(ctx, 700, 1150, 220, 110, 10); ctx.fillStyle = 'rgba(30,40,70,.55)'; ctx.fill();
  rebarRod(ctx, 720, 1205, 900, 1205, 40, .4);
  // shield
  const sh = pop01(lt, .9);
  if (sh > 0) { ctx.save(); ctx.globalAlpha = .5 * clamp(sh); ctx.beginPath(); ctx.arc(810, 1210, 230 * sh, Math.PI, 0); ctx.lineWidth = 14; ctx.strokeStyle = '#7fe0ff'; ctx.stroke(); ctx.restore(); }
  cubeLike(ctx, 810, 1100, 'happy');
  ctx.restore();
  plate(ctx, 'БЕЗ БЕТОНА', 270, 1520, 44, '#ff6a4a', '#fff', -.03, pop01(lt, .2));
  plate(ctx, 'В БЕТОНЕ', 810, 1520, 44, '#7fe0a0', INK, .03, pop01(lt, .4));
  plate(ctx, 'РЖАВЧИНА', 270, 940, 46, '#a0461e', '#fff', -.05, pop01(lt, 1.8));
} });

// S10 curious guy imagines an engineer
SHOTS.push({ start: 42.2, end: 45.6, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: 1000 + hh[1], z: 1.15 + lt * .02 };
  blurBG(ctx, c => yardBG(c, t, cam));
  applyCam(ctx, { x: 540, y: 960, z: 1 }, 1);
  drawStick(ctx, C(GUY, { x: 380, y: 2650, s: 1400, shadow: false, headTilt: -.1 + Math.sin(t) * .02,
    arms: { L: [.25, -.1], R: { ik: [-.02, -.66], bend: -1 } }, armLen: 1.2,
    face: { eyes: 'normal', look: [.7, -.7], mouth: mouthFor('A', t, 'flat'), browOne: 1, blink: blinkAt(t, 1.3) } }));
  const tb = pop01(lt, 1.2, .35);
  thoughtBubble(ctx, 760, 520, 300 * tb, clamp(tb));
  if (tb > .6) {
    drawStick(ctx, { x: 700, y: 700, s: 300, cols: ['#ffffff', '#ffffff'], belt: false, hat: 'none', glasses: true, shadow: false, arms: { L: [.3, -.1], R: { ik: [.3, -.45], bend: -1 } },
      prop: (c, k, p) => { if (k === 'R') { c.save(); c.translate(p[0] + .05, p[1]); c.rotate(-.3); rrect(c, -.02, -.1, .2, .14, .01); fillStroke(c, '#5fa8ff', .012); line(c, .02, -.06, .15, -.06, .008, '#fff'); line(c, .02, -.02, .12, -.02, .008, '#fff'); c.restore(); } },
      face: { eyes: 'normal', mouth: 'smile' } });
    line(ctx, 700, 700 - .45 * 300, 700, 700 - .3 * 300, 10, '#e8392f');
    bigText(ctx, '?', 900, 420, 110, '#ffd23a', tb, .15);
  }
} });

// S11 1867 garden: gardener Monier
SHOTS.push({ start: 45.6, end: 49.95, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0] + lt * 10, y: 1090 + hh[1], z: 1.0 + lt * .03 };
  applyCam(ctx, cam, .05); drawSky(ctx, '#f2c98a', '#fff1d0', -500, HZ + 50);
  applyCam(ctx, cam, .08); drawSun(ctx, 300, 330, 80, t, .8);
  applyCam(ctx, cam, .22); drawHills(ctx, HZ, ['#c9c59a', '#b4b886'], 7); haze(ctx, HZ - 40, 300, .5);
  applyCam(ctx, cam, .4);
  // greenhouse
  ctx.save(); ctx.translate(820, HZ + 30); rrect(ctx, -200, -220, 400, 220, 6); fillStroke(ctx, 'rgba(200,240,255,.6)', 7); path(ctx, [[-220, -215], [0, -330], [220, -215]]); fillStroke(ctx, 'rgba(200,240,255,.7)', 7); for (let i = -1; i <= 1; i++) line(ctx, i * 100, -220, i * 100, 0, 6); ctx.restore();
  for (let i = 0; i < 6; i++) tree(ctx, -250 + i * 170, HZ + 10, .8, i + 30, '#7fa65a');
  applyCam(ctx, cam, 1); grassField(ctx, HZ + 70, 9, t);
  // rows of pots
  for (let i = 0; i < 5; i++) pot(ctx, 120 + i * 210, 1450 + (i % 2) * 30, .45, { col: i % 2 ? '#c8673c' : CONC, cracked: i === 1 });
  const gx = 540;
  drawStick(ctx, { x: gx, y: 1580, s: 580, cols: ['#f2ede0', '#f2ede0'], belt: false, vest: '#5a7a3a', hat: 'straw', stache: true,
    arms: lt < .6 ? POSE.idle.arms : { L: [.3, -.1], R: { ik: [.34, -.55], bend: -1 } },
    prop: (c, k, p) => { if (k === 'R' && lt >= .6) { c.save(); c.translate(p[0] + .06, p[1] + .06); c.scale(.0008, .0008); pot(c, 0, 0, 1, {}); c.restore(); } },
    face: { eyes: lt < 1.0 ? 'happy' : 'normal', mouth: 'grin', look: [.3, 0] }, t });
  bigText(ctx, 'САДОВНИК!', 540, 640, 110, '#ffd23a', pop01(lt, .1) * (lt < 1.3 ? 1 : 0), -.05);
  plate(ctx, 'ЖОЗЕФ МОНЬЕ · ФРАНЦИЯ', 540, 620, 50, '#ffffff', INK, -.02, pop01(lt, 1.4) * (lt < 2.7 ? 1 : 0));
  bigText(ctx, '1867', 540, 640, 200, '#ffffff', pop01(lt, 2.75, .3), .04);
  // sepia
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,225,170,.35)'; ctx.fillRect(0, 0, W, H); ctx.restore();
} });

// S12 patent + x-ray pot with iron mesh
SHOTS.push({ start: 49.95, end: 53.35, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2);
  const cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.0 + lt * .03 };
  applyCam(ctx, cam, .2); ctx.fillStyle = '#7a5532'; ctx.fillRect(-500, -500, 2080, 2920);
  ctx.strokeStyle = 'rgba(40,20,10,.25)'; ctx.lineWidth = 6; for (let y = -500; y < 2400; y += 70) { ctx.beginPath(); ctx.moveTo(-500, y); ctx.bezierCurveTo(200, y + 20, 700, y - 20, 1600, y + 10); ctx.stroke(); }
  applyCam(ctx, cam, 1);
  const pin = easeOut(clamp(lt / .4));
  paper(ctx, 300, lerp(-400, 640, pin), 420, 560, -.12, clamp((lt - .45) / .25));
  pot(ctx, 700, 1560, 1.25, { mesh: clamp((lt - 1.9) / .4), col: CONC });
  if (lt > 1.9 && lt < 2.3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,200,255,${.35 * (1 - (lt - 1.9) / .4)})`; ctx.fillRect(0, 0, 1200, 2000); ctx.restore(); }
  plate(ctx, 'ЖЕЛЕЗНАЯ СЕТКА', 700, 1660, 52, STEEL_GLOW, INK, .03, pop01(lt, 2.1));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,225,170,.3)'; ctx.fillRect(0, 0, W, H); ctx.restore();
} });

// S13 bridges and skyscrapers
SHOTS.push({ start: 53.35, end: 56.65, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3);
  const cam = { x: 540 + hh[0], y: kf(lt, [[0, 1150], [3.3, 900]]) + hh[1], z: kf(lt, [[0, 1.1], [3.3, .92]]) };
  applyCam(ctx, cam, .05); drawSky(ctx, '#4fb0ee', '#ffe9c4', -600, 1300);
  applyCam(ctx, cam, .1); drawSun(ctx, 200, 260, 70, t, 1);
  applyCam(ctx, cam, .14); drawCloud(ctx, 300 + t * 7, 260, 100, 2); drawCloud(ctx, 900 + t * 5, 420, 80, 3);
  applyCam(ctx, cam, .5);
  const rise = (d) => backOut(clamp((lt - d) / .6));
  const cols = ['#e8c79a', '#9fc4e8', '#f0a37a', '#c4b4e8', '#8fd0b0', '#f2d06a', '#b0c0d0'];
  const xs = [-120, 60, 220, 380, 560, 720, 880, 1040], hs = [520, 760, 980, 640, 1180, 820, 1020, 600];
  xs.forEach((x, i) => building(ctx, x, 1300, 150, hs[i], cols[i % 7], i + 3, rise(.1 + i * .12), lt > 2.3 ? clamp((lt - 2.3) / .3) * .0 : 0));
  haze(ctx, 1300, 200, .4);
  applyCam(ctx, cam, 1);
  river(ctx, 1440, t);
  bridge(ctx, -100, 1180, 1400, t);
  for (let i = 0; i < 5; i++) { const x = ((i * 260 + t * 120) % 1500) - 200; drawStick(ctx, C(i % 2 ? GUY : WORKER('#e8392f'), { x, y: 1360, s: 90, flip: 1, legs: walkLegs(t + i), arms: walkArms(t + i), shadow: false })); }
  // tiny car
  const cx = 1300 - ((t * 260) % 1700); truck(ctx, cx, 1362, .18, t, '#4aa8ff');
} });

// S14 ending: grandpa hands a heavy rebar bundle
SHOTS.push({ start: 56.65, end: 59.5, tr: 'cut', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const GIVE = 1.45;
  const cam = { x: 540 + hh[0], y: 1080 + hh[1], z: 1.06 + lt * .02 };
  yardBG(ctx, t, cam);
  applyCam(ctx, cam, 1);
  formwork(ctx, 330, 1640, 440, 130, 0, 1); sandPile(ctx, 1000, 1600, .9);
  const given = lt > GIVE; const wob = given ? Math.sin((lt - GIVE) * 7) * .08 * Math.exp(-(lt - GIVE) * .8) : 0;
  drawStick(ctx, C(GUY, { x: 330, y: 1960, s: 640, squash: given ? kf(lt, [[GIVE, .82], [GIVE + .4, .93, backOut]]) : 1, lean: wob,
    arms: given ? { L: { ik: [-.05, -.62], bend: -1 }, R: { ik: [.18, -.62], bend: 1 } } : { L: [.3, -.1], R: [.9, -1.6] },
    face: { eyes: given ? 'squint' : 'happy', mouth: given ? 'teeth' : mouthFor('A', t, 'grin'), browAng: given ? .3 : 0 } }));
  if (given) { for (let i = 0; i < 5; i++) rebarRod(ctx, 100, 1550 + i * 10 - wob * 200, 600, 1570 + i * 8 + wob * 200, 16, 0); sweat(ctx, 470, 1420, 30, clamp((lt - GIVE - .3) * 3)); }
  const hold = !given;
  drawStick(ctx, C(DED, { x: 770, y: 1960, s: 620, flip: -1,
    arms: hold ? { L: { ik: [.3, -.55], bend: 1 }, R: { ik: [.42, -.55], bend: 1 } } : { L: [.3, -.1], R: [.95, -2.1] },
    face: { eyes: given ? 'happy' : 'normal', mouth: given ? 'grin' : 'smile', look: [.5, 0] } }));
  if (hold) for (let i = 0; i < 5; i++) rebarRod(ctx, 380, 1600 + i * 9, 900, 1610 + i * 9, 16, 0);
  bigText(ctx, 'УФ!', 260, 860, 100, '#ffd23a', pop01(lt, GIVE + .2), -.15);
} });
