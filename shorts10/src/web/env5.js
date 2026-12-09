// ---------- 10: kitchen at night, talking kettle, inside-the-kettle bubbles ----------
const CTR = 1400;                 // counter top (world y)
const KX = 560, KY = CTR;         // kettle base centre on the counter
const LERA = { cols: ['#e8566f', '#e8566f'], hat: 'none', belt: false, blush: true };
const TIM = { cols: ['#2f9e8f', '#2f9e8f'], hat: 'none', belt: false };

function drawLera(ctx, o) {
  const s = o.s, f = o.flip || 1, hx = o.x + Math.sin(o.lean || 0) * .765 * s * f, hy = o.y + (-.765 + (o.bob || 0)) * s;
  // hair behind the head: long dark-brown hair + top bun
  ctx.save(); ctx.translate(hx, hy); ctx.scale(f, 1);
  const sw = Math.sin((o.t || 0) * 3) * .015;
  ctx.beginPath(); ctx.moveTo(-.2 * s, -.02 * s); ctx.quadraticCurveTo(-.27 * s, .22 * s, -.2 * s + sw * s, .34 * s); ctx.lineTo(.2 * s + sw * s, .34 * s); ctx.quadraticCurveTo(.27 * s, .22 * s, .2 * s, -.02 * s); ctx.closePath();
  fillStroke(ctx, '#4a2a1e', .017 * s);
  circle(ctx, .02 * s, -.22 * s, .085 * s); fillStroke(ctx, '#4a2a1e', .017 * s);
  ctx.restore();
  drawStick(ctx, C(LERA, o));
  // fringe on top of the head
  ctx.save(); ctx.translate(hx, hy); ctx.rotate((o.lean || 0) * f + (o.headTilt || 0) * f); ctx.scale(s * f, s);
  ctx.beginPath(); ctx.arc(0, 0, .2, Math.PI * 1.05, Math.PI * 1.95); ctx.quadraticCurveTo(.1, -.05, -.02, -.1); ctx.quadraticCurveTo(-.12, -.04, -.2, -.02); ctx.closePath();
  fillStroke(ctx, '#4a2a1e', .017);
  circle(ctx, .17, .02, .025); fillStroke(ctx, '#ffd23a', .01);
  ctx.restore();
}
function drawTim(ctx, o) {
  drawStick(ctx, C(TIM, o));
  const s = o.s, f = o.flip || 1, hx = o.x + Math.sin(o.lean || 0) * .765 * s * f, hy = o.y + (-.765 + (o.bob || 0)) * s;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate((o.lean || 0) * f + (o.headTilt || 0) * f); ctx.scale(s * f, s);
  // black spiky hair
  ctx.beginPath(); ctx.arc(0, 0, .2, Math.PI * 1.06, Math.PI * 1.94);
  const sp = [[.19, -.07], [.16, -.2], [.1, -.13], [.07, -.27], [.0, -.14], [-.06, -.26], [-.1, -.13], [-.17, -.2], [-.19, -.07]];
  sp.forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); fillStroke(ctx, '#1f1a24', .017);
  ctx.restore();
}

// ---- kitchen ----
function tiles(ctx, x0, y0, x1, y1) {
  ctx.fillStyle = '#dff1ef'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = 'rgba(80,140,140,.35)'; ctx.lineWidth = 4;
  for (let y = y0; y <= y1; y += 64) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
  for (let y = y0, r = 0; y < y1; y += 64, r++) for (let x = x0 + (r % 2) * 48; x < x1; x += 96) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 64); ctx.stroke(); }
}
function jar(ctx, x, y, w, h, col, lid = '#c9483a') { rrect(ctx, x - w / 2, y - h, w, h, 14); fillStroke(ctx, 'rgba(255,255,255,.7)', 5); rrect(ctx, x - w / 2 + 8, y - h * .7, w - 16, h * .7 - 8, 8); ctx.fillStyle = col; ctx.fill(); rrect(ctx, x - w / 2 - 4, y - h - 16, w + 8, 20, 6); fillStroke(ctx, lid, 5); }
function hangPlant(ctx, x, y, t) {
  line(ctx, x, y - 260, x, y - 40, 4, '#7a5a3a');
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4 + Math.sin(t * 1.3 + i) * .05; const L = 90 + (i % 3) * 30; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ellipse(ctx, 0, L * .5, 22, L * .5); fillStroke(ctx, i % 2 ? '#3d9a4a' : '#4fb35a', 4); ctx.restore(); }
  rrect(ctx, x - 50, y - 50, 100, 70, 16); fillStroke(ctx, '#e07a4f', 5);
}
function mugAt(ctx, x, y, s, col = '#ffd23a', tea = 0, bag = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(62, -62, 30, -1.4, 1.4); ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = col; ctx.stroke();
  rrect(ctx, -62, -130, 124, 130, 18); fillStroke(ctx, col, 6);
  ellipse(ctx, 0, -128, 56, 14); ctx.fillStyle = tea > 0 ? mix('#d9c9a8', '#8a4a1e', tea) : '#4a3a30'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  if (bag) { line(ctx, 20, -128, 70, -200, 3, '#f6f1e8'); rrect(ctx, 56, -200, 30, 26, 4); fillStroke(ctx, '#e0392f', 3); ellipse(ctx, -10, -128, 24, 7); ctx.fillStyle = '#c99a5a'; ctx.fill(); }
  ctx.restore();
}
function steam(ctx, x, y, t, a = 1, s = 1) {
  if (a <= 0) return; ctx.save();
  for (let i = 0; i < 4; i++) { const p = (t * .55 + i / 4) % 1; ctx.globalAlpha = a * Math.sin(p * Math.PI) * .75; ctx.beginPath(); const xx = x + (i - 1.5) * 16 * s; ctx.moveTo(xx, y); for (let k = 1; k <= 8; k++) ctx.lineTo(xx + Math.sin(k * .9 + t * 3 + i) * 14 * s, y - k * 22 * s - p * 60 * s); ctx.lineWidth = 10 * s; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.stroke(); }
  ctx.restore();
}
function kitchenBG(ctx, t, cam, o = {}) {
  applyCam(ctx, cam, 1);
  // wall
  ctx.fillStyle = '#f3e3c8'; ctx.fillRect(-1200, -1200, 3500, 4000);
  ctx.fillStyle = 'rgba(220,180,130,.25)'; for (let x = -1200; x < 2300; x += 60) ctx.fillRect(x, -1200, 26, 2400);
  // window with night city
  const wx = -240, wy = 330, ww = 420, wh = 560;
  ctx.save(); rrect(ctx, wx, wy, ww, wh, 6); ctx.clip(); cityView(ctx, wx, wy, ww, wh, t, true); ctx.fillStyle = 'rgba(20,20,70,.35)'; ctx.fillRect(wx, wy, ww, wh * .6);
  for (let i = 0; i < 18; i++) { const R = rng(i + 50); circle(ctx, wx + R() * ww, wy + R() * wh * .4, 2 + R() * 2.5); ctx.fillStyle = `rgba(255,255,230,${.4 + .5 * Math.abs(Math.sin(t * 2 + i))})`; ctx.fill(); }
  ctx.restore();
  rrect(ctx, wx, wy, ww, wh, 6); ctx.lineWidth = 18; ctx.strokeStyle = '#fbf8f0'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  line(ctx, wx + ww / 2, wy, wx + ww / 2, wy + wh, 12, '#fbf8f0');
  rrect(ctx, wx - 30, wy + wh, ww + 60, 24, 6); fillStroke(ctx, '#fbf8f0', 5);
  plantPot(ctx, wx + 330, wy + wh, .7, t);
  // upper cabinets
  for (let i = 0; i < 4; i++) { const x = 260 + i * 250; rrect(ctx, x, 120, 240, 420, 10); fillStroke(ctx, '#7fbfb0', 6); rrect(ctx, x + 22, 142, 196, 376, 8); fillStroke(ctx, '#92cdbf', 4); circle(ctx, x + (i % 2 ? 40 : 200), 470, 10); fillStroke(ctx, '#e8c04a', 3); }
  // backsplash tiles
  tiles(ctx, 230, 540, 1300, CTR);
  // shelf with jars
  rrect(ctx, 760, 800, 470, 22, 6); fillStroke(ctx, '#b07a45', 5);
  jar(ctx, 820, 800, 80, 140, '#e8b04a'); jar(ctx, 920, 800, 70, 110, '#8a5a3a', '#3f7fc4'); jar(ctx, 1010, 800, 76, 150, '#f6f1e8', '#3fa35b');
  jar(ctx, 1105, 800, 64, 100, '#c9483a', '#e8b04a');
  // clock
  circle(ctx, 1150, 650, 62); fillStroke(ctx, '#fff', 7); const hA = t * .05 + 2.6, mA = t * .6;
  line(ctx, 1150, 650, 1150 + Math.sin(hA) * 30, 650 - Math.cos(hA) * 30, 8); line(ctx, 1150, 650, 1150 + Math.sin(mA) * 46, 650 - Math.cos(mA) * 46, 5);
  hangPlant(ctx, 360, 740, t);
  // fridge on the far right
  rrect(ctx, 1320, 260, 380, 1480, 30); fillStroke(ctx, '#f4f4f8', 7); line(ctx, 1320, 800, 1700, 800, 6); rrect(ctx, 1350, 520, 18, 220, 8); fillStroke(ctx, '#c8c8d4', 4); rrect(ctx, 1350, 880, 18, 260, 8); fillStroke(ctx, '#c8c8d4', 4);
  for (let i = 0; i < 3; i++) { rrect(ctx, 1420 + i * 70, 960 + (i % 2) * 40, 54, 54, 8); fillStroke(ctx, ['#ffd23a', '#e8566f', '#5fb0e8'][i], 4); }
  catLoaf(ctx, 1500, 230, .9, t, !o.catAwake);
  // counter
  rrect(ctx, -900, CTR, 2220, 46, 8); fillStroke(ctx, '#e9e2d6', 7);
  rrect(ctx, -900, CTR + 46, 2220, 900, 0); fillStroke(ctx, '#5f9e93', 7);
  for (let i = -3; i < 5; i++) { rrect(ctx, 20 + i * 300, CTR + 90, 270, 560, 10); fillStroke(ctx, '#6fb0a4', 5); line(ctx, 120 + i * 300, CTR + 140, 200 + i * 300, CTR + 140, 10, '#e8c04a'); }
  // floor
  ctx.fillStyle = '#c99868'; ctx.fillRect(-1200, 1740, 3500, 1400); ctx.strokeStyle = 'rgba(90,50,20,.3)'; ctx.lineWidth = 4;
  for (let k = -14; k <= 14; k++) { ctx.beginPath(); ctx.moveTo(540 + k * 90, 1740); ctx.lineTo(540 + k * 300, 2600); ctx.stroke(); }
  // counter clutter
  if (o.board !== false) { rrect(ctx, 840, CTR - 22, 260, 24, 10); fillStroke(ctx, '#d9a46a', 5); circle(ctx, 920, CTR - 40, 26); fillStroke(ctx, '#e8392f', 4); circle(ctx, 990, CTR - 36, 20); fillStroke(ctx, '#f2b52a', 4); }
  lampHang(ctx, 760, t, 1);
}

// ---- the kettle ----
// o: {s, shake, face, mood, led, lidOpen, clickAnim, glowBody}
function kettle(ctx, x, y, t, o = {}) {
  const s = o.s || 1; const sh = o.shake || 0;
  const [jx, jy] = sh ? [Math.sin(t * 71) * 5 * sh, Math.cos(t * 59) * 3 * sh] : [0, 0];
  ctx.save(); ctx.translate(x + jx, y + jy); ctx.scale(s, s);
  // base
  rrect(ctx, -170, -40, 340, 40, 16); fillStroke(ctx, '#3a3a46', 6);
  if (o.led) { rrect(ctx, -40, -26, 80, 12, 6); ctx.fillStyle = `rgba(80,180,255,${.6 + .4 * Math.sin(t * 6)})`; ctx.fill(); }
  // handle
  ctx.beginPath(); ctx.moveTo(110, -330); ctx.bezierCurveTo(240, -340, 250, -110, 120, -90); ctx.lineWidth = 46; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 32; ctx.strokeStyle = '#e8392f'; ctx.stroke();
  // switch on the handle
  const sw = o.switchOn ? 1 : 0; rrect(ctx, 150, -130 - sw * 8, 46, 30, 8); fillStroke(ctx, sw ? '#ffd23a' : '#9a9aa8', 5);
  // spout
  path(ctx, [[-120, -300], [-215, -350], [-205, -318], [-125, -240]]); fillStroke(ctx, '#e8392f', 6);
  // body
  const body = () => { ctx.beginPath(); ctx.moveTo(-130, -360); ctx.quadraticCurveTo(-165, -200, -150, -48); ctx.lineTo(150, -48); ctx.quadraticCurveTo(165, -200, 130, -360); ctx.closePath(); };
  body(); fillStroke(ctx, '#e8392f', 7);
  ctx.save(); body(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.28)'; rrect(ctx, -120, -330, 34, 250, 17); ctx.fill();
  ctx.fillStyle = 'rgba(60,0,20,.18)'; ctx.fillRect(70, -400, 120, 400);
  // water window
  rrect(ctx, -105, -300, 34, 220, 14); ctx.fillStyle = 'rgba(200,235,255,.9)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 4; i++) line(ctx, -100, -270 + i * 50, -84, -270 + i * 50, 3, INK);
  if (o.glowBody) { ctx.fillStyle = `rgba(255,200,60,${o.glowBody})`; ctx.fillRect(-200, -400, 400, 400); }
  ctx.restore();
  // lid
  const lo = o.lidOpen || 0;
  ctx.save(); ctx.translate(-120, -362); ctx.rotate(-lo * .5);
  rrect(ctx, 0, -26, 250, 30, 14); fillStroke(ctx, '#c9302a', 6); rrect(ctx, 95, -56, 60, 32, 12); fillStroke(ctx, '#3a3a46', 5);
  ctx.restore();
  // face
  if (o.face) {
    const f = o.face; const ey = -230;
    for (const sd of [-1, 1]) {
      const ex = 15 + sd * 52;
      if (f.eyes === 'happy') { ctx.beginPath(); ctx.arc(ex, ey + 8, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); continue; }
      if (f.eyes === 'wink' && sd > 0) { line(ctx, ex - 20, ey, ex + 20, ey, 9); continue; }
      const r = f.eyes === 'wide' ? 34 : 28; const bl = f.blink || 0;
      ellipse(ctx, ex, ey, r, r * (1 - bl * .9)); fillStroke(ctx, '#fff', 7);
      const lk = f.look || [0, 0]; if (bl < .5) { circle(ctx, ex + lk[0] * 10, ey + lk[1] * 10, r * .45); ctx.fillStyle = INK; ctx.fill(); circle(ctx, ex + lk[0] * 10 - 5, ey + lk[1] * 10 - 6, r * .14); ctx.fillStyle = '#fff'; ctx.fill(); }
      // brows
      const ba = f.brow || 0; ctx.save(); ctx.translate(ex, ey - r - 16 - (f.browUp || 0) * 10); ctx.rotate(sd * ba); line(ctx, -24, 0, 24, 0, 10); ctx.restore();
    }
    const m = f.mouth || 'smile'; const mx = 15, my = -140;
    if (m === 'open') { const k = f.open == null ? .7 : f.open; ellipse(ctx, mx, my, 40, 10 + 28 * k); fillStroke(ctx, '#5a1e24', 7); ellipse(ctx, mx, my + 10 + 14 * k, 20, 6 + 6 * k); ctx.fillStyle = '#e8707a'; ctx.fill(); }
    else if (m === 'smile') { ctx.beginPath(); ctx.arc(mx, my - 30, 44, .5, Math.PI - .5); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); }
    else if (m === 'grin') { ctx.beginPath(); ctx.moveTo(mx - 50, my - 12); ctx.quadraticCurveTo(mx, my + 50, mx + 50, my - 12); ctx.closePath(); fillStroke(ctx, '#fff', 8); }
    else if (m === 'frown') { ctx.beginPath(); ctx.arc(mx, my + 30, 40, Math.PI + .6, -.6); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); }
    else if (m === 'pout') { ellipse(ctx, mx, my, 18, 14); fillStroke(ctx, '#5a1e24', 7); }
    if (f.cheeks) { ellipse(ctx, -50, -175, 22, 12); ellipse(ctx, 90, -175, 22, 12); ctx.fillStyle = 'rgba(255,170,170,.6)'; ctx.fill(); }
  }
  ctx.restore();
}
const kMouth = (t, rest = 'smile') => talking('K', t) ? { mouth: 'open', open: .35 + .65 * Math.abs(Math.sin(t * 13)) } : { mouth: rest };
// sound rings around the kettle
function noiseRings(ctx, x, y, t, a = 1, col = '255,255,255') {
  if (a <= 0) return; ctx.save();
  for (let i = 0; i < 4; i++) { const p = (t * 1.6 + i / 4) % 1; ctx.globalAlpha = a * (1 - p); ctx.beginPath(); ctx.arc(x, y, 160 + p * 260, -1.1, 1.1); ctx.lineWidth = 12; ctx.strokeStyle = `rgb(${col})`; ctx.lineCap = 'round'; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 160 + p * 260, Math.PI - 1.1, Math.PI + 1.1); ctx.stroke(); }
  ctx.restore();
}
// loudness meter
function meter(ctx, x, y, lvl, sc = 1, label = 'ШУМ') {
  if (sc <= .01) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  rrect(ctx, -60, -380, 120, 420, 24); fillStroke(ctx, '#2a2433', 7);
  const n = 10; for (let i = 0; i < n; i++) { const on = i < lvl * n; const c = i < 4 ? '#5fe07a' : i < 7 ? '#ffd23a' : '#ff4a3a'; rrect(ctx, -38, -20 - (i + 1) * 34, 76, 26, 6); ctx.fillStyle = on ? c : 'rgba(255,255,255,.08)'; ctx.fill(); }
  text(ctx, label, 0, 80, 44, '#fff', INK, 12, RUSSIAN, 900);
  ctx.restore();
}
function thermo(ctx, x, y, h, lvl, sc = 1) {
  if (sc <= .01) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  rrect(ctx, -26, -h, 52, h, 26); fillStroke(ctx, '#fff', 7); circle(ctx, 0, 30, 52); fillStroke(ctx, '#ff4a3a', 7);
  rrect(ctx, -12, -h * lvl, 24, h * lvl + 20, 12); ctx.fillStyle = '#ff4a3a'; ctx.fill();
  for (let i = 1; i < 6; i++) line(ctx, 14, -h * i / 6, 30, -h * i / 6, 4);
  ctx.restore();
}

// ---- inside the kettle ----
// a bubble-person
function bubbleGuy(ctx, x, y, r, mood = 'happy', a = 1, t = 0) {
  if (r < 2 || a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y);
  circle(ctx, 0, 0, r); ctx.fillStyle = 'rgba(235,250,255,.55)'; ctx.fill(); ctx.lineWidth = Math.max(3, r * .1); ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ellipse(ctx, -r * .38, -r * .42, r * .22, r * .13, -.6); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
  if (r > 14) {
    const ex = r * .3, ey = -r * .05, er = r * .14;
    if (mood === 'scared') { for (const sd of [-1, 1]) { circle(ctx, sd * ex, ey, er * 1.25); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = r * .05; ctx.strokeStyle = INK; ctx.stroke(); circle(ctx, sd * ex, ey, er * .45); ctx.fillStyle = INK; ctx.fill(); } ellipse(ctx, 0, r * .4, r * .12, r * .16); ctx.fillStyle = '#5a1e24'; ctx.fill(); }
    else if (mood === 'sleepy') { for (const sd of [-1, 1]) line(ctx, sd * ex - er, ey, sd * ex + er, ey, r * .06); ctx.beginPath(); ctx.arc(0, r * .3, r * .15, .3, Math.PI - .3); ctx.lineWidth = r * .06; ctx.strokeStyle = INK; ctx.stroke(); }
    else { for (const sd of [-1, 1]) { circle(ctx, sd * ex, ey, er); ctx.fillStyle = INK; ctx.fill(); circle(ctx, sd * ex - er * .3, ey - er * .3, er * .35); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.beginPath(); ctx.arc(0, r * .2, r * .22, .25, Math.PI - .25); ctx.lineWidth = r * .07; ctx.strokeStyle = INK; ctx.stroke(); ellipse(ctx, -r * .55, r * .2, r * .12, r * .07); ellipse(ctx, r * .55, r * .2, r * .12, r * .07); ctx.fillStyle = 'rgba(255,140,160,.6)'; ctx.fill(); }
  }
  ctx.restore();
}
function popStar(ctx, x, y, r, p, seed = 1) {
  // p 0..1 lifetime of a "pop": star + droplets
  if (p <= 0 || p >= 1) return; ctx.save(); ctx.globalAlpha = 1 - p;
  burst(ctx, x, y, r * (.6 + p * .8), 9, '#ffffff', seed, .45);
  const R = rng(seed); for (let i = 0; i < 7; i++) { const a = R() * TAU, d = r * (.8 + p * 1.6); circle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * .12 * (1 - p)); ctx.fillStyle = '#e8fbff'; ctx.fill(); }
  ctx.restore();
}
// cross-section of the kettle: body outline fills the frame
// heat: 0 = top cold / bottom hot gradient, 1 = all hot
const IN = { x0: 120, x1: 960, top: 520, bot: 1560 };
function insideBG(ctx, t, cam, heat = 0, o = {}) {
  applyCam(ctx, cam, 1);
  ctx.fillStyle = '#2a1830'; ctx.fillRect(-1000, -1000, 3100, 4000);
  // red shell
  ctx.beginPath(); ctx.moveTo(60, 380); ctx.quadraticCurveTo(-10, 1000, 30, 1660); ctx.lineTo(1050, 1660); ctx.quadraticCurveTo(1090, 1000, 1020, 380); ctx.closePath(); fillStroke(ctx, '#e8392f', 10);
  // water
  const wtop = IN.top + Math.sin(t * 2) * 6;
  ctx.save(); ctx.beginPath(); ctx.moveTo(IN.x0 - 20, wtop); ctx.quadraticCurveTo(70, 1000, 110, 1560); ctx.lineTo(970, 1560); ctx.quadraticCurveTo(1010, 1000, IN.x1 + 20, wtop); ctx.closePath(); ctx.clip();
  const g = ctx.createLinearGradient(0, wtop, 0, 1560);
  const top = mix('#3f8fe0', '#ff9a3a', heat), mid = mix('#6fb8f0', '#ffb040', heat), bot = mix('#ff8a3a', '#ff7a2a', heat);
  g.addColorStop(0, top); g.addColorStop(.55, mid); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, wtop - 40, 1080, 1200);
  // shimmer lines
  ctx.globalAlpha = .18; for (let i = 0; i < 12; i++) { const y = wtop + 60 + i * 80; ctx.beginPath(); for (let x = 100; x <= 980; x += 20) ctx.lineTo(x, y + Math.sin(x * .02 + t * 2 + i) * 8); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke(); }
  ctx.globalAlpha = 1;
  if (o.inner) o.inner(ctx, wtop);
  ctx.restore();
  // surface line
  ctx.beginPath(); for (let x = IN.x0; x <= IN.x1; x += 20) ctx.lineTo(x, wtop + Math.sin(x * .03 + t * 3) * 6); ctx.lineWidth = 8; ctx.strokeStyle = '#e8fbff'; ctx.stroke();
  // heater coil at the bottom
  const hg = o.coilGlow == null ? 1 : o.coilGlow;
  ctx.save(); ctx.shadowColor = `rgba(255,120,30,${.9 * hg})`; ctx.shadowBlur = 50 * hg;
  rrect(ctx, 150, 1530, 780, 50, 25); fillStroke(ctx, mix('#6a5a5a', '#ff5a1a', hg), 8);
  ctx.restore();
  for (let i = 0; i < 9; i++) { const x = 190 + i * 88; ctx.beginPath(); ctx.moveTo(x, 1540); ctx.quadraticCurveTo(x + 44, 1500 - Math.sin(t * 8 + i) * 4 * hg, x + 88, 1540); ctx.lineWidth = 8; ctx.strokeStyle = `rgba(255,${200 - hg * 60},80,${.5 + .5 * hg})`; ctx.stroke(); }
  // lid and steam above
  rrect(ctx, 30, 300, 1020, 70, 30); fillStroke(ctx, '#c9302a', 8);
}
// deterministic bubble flock: returns per-bubble state for time t
// mode 'collapse' = rise & pop at collapseY; 'surface' = rise to top & pop gently
function bubbles(ctx, t, wtop, o) {
  const n = o.n || 26, rate = o.rate || 6; const out = [];
  const t0 = Math.max(0, Math.floor((t - 6) * rate));
  for (let i = t0; i < t * rate; i++) {
    const R = rng(i * 7 + 3); const born = i / rate + R() * .1; if (t < born) continue;
    const x0 = 190 + R() * 700, rMax = 40 + R() * 42, sp = (o.speed || 260) * (.8 + R() * .5);
    const age = t - born; const grow = clamp(age / .35);
    let y = 1520 - age * sp; const wob = Math.sin(age * 6 + i) * 14;
    let r = rMax * easeOut(grow) * (o.sizeK || 1);
    const cy = o.mode === 'collapse' ? (o.collapseY || 1100) + (R() - .5) * 180 : wtop + 20;
    if (y < cy) {
      const over = (cy - y) / sp; // seconds since reaching the line
      if (o.mode === 'collapse') { const k = clamp(over / .18); r *= 1 - easeIn(k); if (k >= 1) { const pp = (over - .18) / .35; if (pp < 1) popStar(ctx, x0 + wob, cy, rMax, pp, i); continue; } y = cy; }
      else { const pp = over / .4; if (pp < 1) { popStar(ctx, x0 + wob, wtop + 4, rMax * .55, pp, i); } continue; }
    }
    const scared = o.mode === 'collapse' && y < cy + 220;
    bubbleGuy(ctx, x0 + wob, y, r, scared ? 'scared' : 'happy', 1, t);
  }
}
// noise-vs-time chart
function noiseChart(ctx, x0, y0, w, h, prog, t) {
  rrect(ctx, x0 - 40, y0 - h - 80, w + 90, h + 180, 30); fillStroke(ctx, '#fffaf0', 8);
  line(ctx, x0, y0, x0 + w, y0, 8); line(ctx, x0, y0, x0, y0 - h, 8);
  text(ctx, 'ШУМ', x0 + 70, y0 - h - 30, 42, INK, INK, 0, RUSSIAN, 900);
  text(ctx, 'ВРЕМЯ →', x0 + w - 90, y0 + 50, 38, INK, INK, 0, RUSSIAN, 900);
  const f = u => { const rise = Math.pow(clamp(u / .62), 1.6) * .92; const dip = u > .62 ? (u - .62) / .38 : 0; return rise - Math.sin(clamp(dip) * Math.PI * .5) * .52; };
  ctx.beginPath(); const N = 80; for (let i = 0; i <= N * prog; i++) { const u = i / N; const px = x0 + u * w, py = y0 - f(u) * h; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.lineWidth = 16; ctx.strokeStyle = '#e8392f'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  if (prog > .62) { const px = x0 + .62 * w, py = y0 - f(.62) * h; circle(ctx, px, py, 18); fillStroke(ctx, '#ffd23a', 6); plate(ctx, 'РЁВ', px, py - 80, 46, '#ff4a3a', '#fff', -.05, pop01(prog * 3, 1.86, .3)); }
  if (prog > .97) { const px = x0 + w, py = y0 - f(1) * h; circle(ctx, px, py, 18); fillStroke(ctx, '#5fe07a', 6); plate(ctx, 'КИПИТ', px - 40, py - 80, 46, '#5fe07a', INK, .04, 1); }
}
