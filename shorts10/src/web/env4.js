// ---------- 09: apartment wall, hidden wiring, drill, detector ----------
const CEIL = 250, FLOOR = 1500;           // wall top / bottom in world coords
const OX = 640, OY = 1360;                // outlet
const SWX = 860, SWY = 1083;              // light switch
const MARK = [640, 980];                  // pencil mark for the shelf
const WIRE_Y = 330;                       // horizontal run under the ceiling (~17 cm)
const TY = { cols: ['#7a4bc4', '#7a4bc4'], hat: 'none', belt: false };
const GALA = { cols: ['#2a3f8f', '#2a3f8f'], vest: '#ff8a1e', hat: 'hardhat', hatCol: '#f6f1e8', blush: true, belt: true };
const KHALT = { cols: ['#a39578', '#a39578'], hat: 'cap', hatCol: '#5a5a5a', belt: false };

// hero ("ты") with a hair tuft, Galina with bob + ponytail
function drawTy(ctx, o) {
  drawStick(ctx, C(TY, o));
  const s = o.s, f = o.flip || 1, hx = o.x + Math.sin(o.lean || 0) * .765 * s * f, hy = o.y + (-.765 + (o.bob || 0)) * s;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate((o.lean || 0) * f + (o.headTilt || 0) * f); ctx.scale(s * f, s);
  // messy brown hair cap with a fringe
  ctx.beginPath(); ctx.arc(0, 0, .2, Math.PI * 1.08, Math.PI * 1.92);
  ctx.lineTo(.17, -.06); ctx.lineTo(.12, -.1); ctx.lineTo(.08, -.05); ctx.lineTo(.03, -.11); ctx.lineTo(-.03, -.06); ctx.lineTo(-.08, -.12); ctx.lineTo(-.13, -.07); ctx.lineTo(-.19, -.06); ctx.closePath();
  fillStroke(ctx, '#5a3420', .017);
  ctx.beginPath(); ctx.moveTo(-.02, -.2); ctx.quadraticCurveTo(.02, -.27, .08, -.25); ctx.lineWidth = .02; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
}
function drawGala(ctx, o) {
  const s = o.s, f = o.flip || 1, hx = o.x + Math.sin(o.lean || 0) * .765 * s * f, hy = o.y + (-.765 + (o.bob || 0)) * s;
  ctx.save(); ctx.translate(hx, hy);
  const sw = Math.sin((o.t || 0) * 5) * .08;
  ctx.save(); ctx.translate(-f * .2 * s, -.06 * s); ctx.rotate(-f * (.9 + sw)); ellipse(ctx, 0, .16 * s, .075 * s, .17 * s); fillStroke(ctx, '#8a4a22', .017 * s); ctx.restore();
  circle(ctx, -f * .2 * s, -.06 * s, .035 * s); fillStroke(ctx, '#e0392f', .014 * s);
  ellipse(ctx, 0, .05 * s, .235 * s, .21 * s); fillStroke(ctx, '#8a4a22', .017 * s);
  ctx.restore();
  drawStick(ctx, C(GALA, o));
}

// ---- room ----
function cityView(ctx, x0, y0, w, h, t, night) {
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#3a3f8f'); g.addColorStop(.55, '#d9708a'); g.addColorStop(1, '#ffb36b');
  ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
  circle(ctx, x0 + w * .72, y0 + h * .55, 34); ctx.fillStyle = 'rgba(255,230,170,.9)'; ctx.fill();
  const R = rng(21);
  for (let i = 0; i < 9; i++) {
    const bw = 50 + R() * 60, bh = 140 + R() * 260, bx = x0 - 20 + i * (w / 7), by = y0 + h - bh;
    ctx.fillStyle = i % 2 ? '#2b2a52' : '#353466'; ctx.fillRect(bx, by, bw, bh);
    for (let r = 0; r < bh / 34 - 1; r++) for (let c = 0; c < bw / 22 - 1; c++) { if (R() < .45) { ctx.fillStyle = R() < .5 ? '#ffd77a' : '#ffe9b0'; ctx.fillRect(bx + 8 + c * 22, by + 12 + r * 34, 10, 14); } }
  }
}
function windowFrame(ctx, t, o) {
  const x0 = 30, y0 = 420, w = 300, h = 560;
  ctx.save(); rrect(ctx, x0, y0, w, h, 6); ctx.clip(); cityView(ctx, x0, y0, w, h, t); ctx.restore();
  rrect(ctx, x0, y0, w, h, 6); ctx.lineWidth = 18; ctx.strokeStyle = '#f8f6f0'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  line(ctx, x0 + w / 2, y0, x0 + w / 2, y0 + h, 14, '#f8f6f0'); line(ctx, x0, y0 + h * .35, x0 + w, y0 + h * .35, 14, '#f8f6f0');
  rrect(ctx, x0 - 30, y0 + h, w + 60, 26, 6); fillStroke(ctx, '#f8f6f0', 6);
  // curtains
  for (const [cx, sd] of [[x0 - 40, -1], [x0 + w + 40, 1]]) { ctx.beginPath(); ctx.moveTo(cx - 50, y0 - 60); ctx.lineTo(cx + 50, y0 - 60); for (let k = 0; k <= 8; k++) ctx.lineTo(cx + 50 - sd * 0 + Math.sin(k * 1.3 + t) * 6, y0 - 60 + k * 85); ctx.lineTo(cx - 50, y0 + 620); ctx.closePath(); fillStroke(ctx, '#e8b04a', 6); ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(150,90,10,.35)'; ctx.lineWidth = 6; for (let k = -2; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 22, y0 - 60); ctx.lineTo(cx + k * 22, y0 + 620); ctx.stroke(); } ctx.restore(); }
  rrect(ctx, x0 - 120, y0 - 75, w + 240, 18, 9); fillStroke(ctx, '#7a4a2a', 5);
}
function outlet(ctx, x, y, s = 1) { rrect(ctx, x - 40 * s, y - 40 * s, 80 * s, 80 * s, 12 * s); fillStroke(ctx, '#fbfaf6', 5 * s); circle(ctx, x - 14 * s, y, 7 * s); ctx.fillStyle = INK; ctx.fill(); circle(ctx, x + 14 * s, y, 7 * s); ctx.fill(); }
function lightSwitch(ctx, x, y, on = 1) { rrect(ctx, x - 34, y - 46, 68, 92, 10); fillStroke(ctx, '#fbfaf6', 5); rrect(ctx, x - 18, y - 28, 36, 56, 6); fillStroke(ctx, on ? '#eeeae0' : '#d8d2c4', 4); line(ctx, x - 12, on ? y - 18 : y + 18, x + 12, on ? y - 18 : y + 18, 4, '#9a9488'); }
function sofa(ctx, x, y) {
  rrect(ctx, x - 250, y - 250, 500, 170, 40); fillStroke(ctx, '#d9674f', 7);
  rrect(ctx, x - 290, y - 140, 580, 120, 30); fillStroke(ctx, '#e07a5f', 7);
  for (const sx of [-1, 1]) { rrect(ctx, x + sx * 270 - 45, y - 190, 90, 190, 30); fillStroke(ctx, '#c9573f', 7); }
  rrect(ctx, x - 180, y - 215, 120, 95, 24); fillStroke(ctx, '#ffd23a', 6); rrect(ctx, x + 60, y - 210, 110, 90, 24); fillStroke(ctx, '#6fc2d9', 6);
  line(ctx, x - 230, y, x - 230, y + 30, 12); line(ctx, x + 230, y, x + 230, y + 30, 12);
}
function catLoaf(ctx, x, y, s, t, sleep = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(ctx, 0, 0, 70, 42); fillStroke(ctx, '#f0a04b', 6);
  ctx.beginPath(); ctx.moveTo(60, 10); ctx.quadraticCurveTo(110, 20, 90, -20); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = '#f0a04b'; ctx.stroke();
  circle(ctx, -55, -22, 34); fillStroke(ctx, '#f0a04b', 6);
  path(ctx, [[-84, -38], [-80, -72], [-62, -50]]); fillStroke(ctx, '#f0a04b', 5); path(ctx, [[-48, -52], [-30, -70], [-28, -40]]); fillStroke(ctx, '#f0a04b', 5);
  for (const k of [-1, 1]) { const ex = -55 + k * 13; if (sleep) { ctx.beginPath(); ctx.arc(ex, -22, 7, .2, Math.PI - .2); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); } else { circle(ctx, ex, -24, 8); fillStroke(ctx, '#fff', 3); circle(ctx, ex, -24, 4); ctx.fillStyle = INK; ctx.fill(); } }
  ctx.fillStyle = 'rgba(160,80,10,.4)'; for (let k = 0; k < 3; k++) { rrect(ctx, -10 + k * 22, -36, 9, 24, 4); ctx.fill(); }
  if (sleep) { const p = (t * .5) % 1; ctx.globalAlpha = 1 - p; text(ctx, 'z', -20 + p * 30, -80 - p * 60, 30 + p * 20, '#fff', INK, 6, RUSSIAN, 900); }
  ctx.restore();
}
function plantPot(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 7; i++) { const a = -1.3 + i * .43 + Math.sin(t * 1.4 + i) * .04; ctx.save(); ctx.rotate(a); ellipse(ctx, 0, -120, 30, 110); fillStroke(ctx, i % 2 ? '#3f9a4f' : '#54b25e', 5); line(ctx, 0, -20, 0, -210, 3, 'rgba(20,60,20,.5)'); ctx.restore(); }
  path(ctx, [[-60, -70], [60, -70], [45, 40], [-45, 40]]); fillStroke(ctx, '#d9784f', 6);
  ctx.restore();
}
function lampHang(ctx, x, t, on) {
  line(ctx, x, CEIL - 10, x, 380, 5);
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, 450, 20, x, 450, 520); g.addColorStop(0, `rgba(255,220,140,${.45 * on})`); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - 600, -100, 1200, 1200); ctx.restore(); }
  path(ctx, [[x - 40, 380], [x + 40, 380], [x + 110, 470], [x - 110, 470]]); fillStroke(ctx, '#f2c94c', 6);
  circle(ctx, x, 482, 22); fillStroke(ctx, on ? '#fff7d6' : '#c9c4b8', 5);
}
function picture(ctx, x, y, w, h, seed) { rrect(ctx, x, y, w, h, 4); fillStroke(ctx, '#7a4a2a', 8); ctx.save(); rrect(ctx, x + 12, y + 12, w - 24, h - 24, 2); ctx.clip(); ctx.fillStyle = '#bfe3f2'; ctx.fillRect(x, y, w, h); drawHills(ctx, y + h * .9, ['#7cc47a', '#5aa55a'], seed); circle(ctx, x + w * .7, y + h * .3, 16); ctx.fillStyle = '#ffd23a'; ctx.fill(); ctx.restore(); }
function wallpaper(ctx) {
  ctx.fillStyle = '#cfe6d8'; ctx.fillRect(-700, CEIL, 2500, FLOOR - CEIL);
  ctx.fillStyle = '#bfdcca'; for (let x = -700; x < 1800; x += 90) ctx.fillRect(x, CEIL, 34, FLOOR - CEIL);
  ctx.fillStyle = 'rgba(255,255,255,.45)'; for (let x = -680; x < 1800; x += 90) for (let y = CEIL + 40; y < FLOOR; y += 120) { const yy = y + ((x / 90) % 2) * 60; circle(ctx, x + 62, yy, 6); ctx.fill(); }
}
function roomBG(ctx, t, cam, o = {}) {
  applyCam(ctx, cam, 1);
  // ceiling
  ctx.fillStyle = '#f4efe6'; ctx.fillRect(-1000, CEIL - 2000, 3100, 2000);
  wallpaper(ctx);
  rrect(ctx, -700, CEIL - 6, 2500, 26, 4); fillStroke(ctx, '#fbf9f3', 5);
  // floor (laminate in perspective)
  const fg = ctx.createLinearGradient(0, FLOOR, 0, 2300); fg.addColorStop(0, '#b98a5a'); fg.addColorStop(1, '#d6a874'); ctx.fillStyle = fg; ctx.fillRect(-1000, FLOOR, 3100, 1400);
  ctx.strokeStyle = 'rgba(90,50,20,.35)'; ctx.lineWidth = 4; for (let k = -14; k <= 14; k++) { ctx.beginPath(); ctx.moveTo(540 + k * 70, FLOOR); ctx.lineTo(540 + k * 260, 2400); ctx.stroke(); }
  for (let k = 0; k < 7; k++) { const y = FLOOR + Math.pow(k / 7, 1.6) * 900; ctx.beginPath(); ctx.moveTo(-1000, y); ctx.lineTo(2100, y); ctx.stroke(); }
  rrect(ctx, -700, FLOOR - 30, 2500, 36, 3); fillStroke(ctx, '#fbf9f3', 5);
  ctx.fillStyle = 'rgba(200,70,80,.55)'; ellipse(ctx, 560, 1760, 420, 110); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.18)'; ellipse(ctx, 560, 1760, 330, 75); ctx.fill();
  // furniture & details
  windowFrame(ctx, t, o);
  picture(ctx, 420, 520, 150, 190, 4);
  sofa(ctx, 170, 1560); catLoaf(ctx, 300, 1360, .8, t, o.catAwake ? false : true);
  plantPot(ctx, 470, 1560, .9, t);
  // door + switch
  rrect(ctx, 960, 560, 300, 945, 6); fillStroke(ctx, '#f8f6f0', 7); rrect(ctx, 985, 585, 250, 920, 4); fillStroke(ctx, '#b07a45', 6);
  circle(ctx, 1010, 1080, 12); fillStroke(ctx, '#e8c04a', 4);
  lightSwitch(ctx, SWX, SWY, o.lampOn !== 0);
  outlet(ctx, OX, OY);
  if (o.cable) { ctx.beginPath(); ctx.moveTo(OX, OY + 20); ctx.bezierCurveTo(OX - 20, 1560, OX + 150, 1590, OX + 260, 1640); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = '#333'; ctx.stroke(); }
  if (o.mark) { const a = o.mark; ctx.save(); ctx.globalAlpha = a; line(ctx, MARK[0] - 16, MARK[1] - 16, MARK[0] + 16, MARK[1] + 16, 6, '#3a3a52'); line(ctx, MARK[0] + 16, MARK[1] - 16, MARK[0] - 16, MARK[1] + 16, 6, '#3a3a52'); ctx.restore(); }
  if (o.hole) { circle(ctx, MARK[0], MARK[1], 14); ctx.fillStyle = '#2a2020'; ctx.fill(); ctx.fillStyle = 'rgba(60,40,40,.4)'; ellipse(ctx, MARK[0], MARK[1] + 6, 40, 26); ctx.fill(); }
  lampHang(ctx, 540, t, o.lampOn == null ? 1 : o.lampOn);
}
// darkness pass with the window still glowing
function darkRoom(ctx, cam, a, t, noWin) {
  if (a <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(8,12,38,${a * .74})`; ctx.fillRect(0, 0, W, H); ctx.restore();
  if (noWin) return; applyCam(ctx, cam, 1); ctx.save(); ctx.globalAlpha = a * .8; rrect(ctx, 30, 420, 300, 560, 6); ctx.clip(); cityView(ctx, 30, 420, 300, 560, t); ctx.restore();
}
function beam(ctx, x, y, ang, len, a = 1, wid = .32) {
  if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(255,240,190,${.5 * a})`); g.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(len, -len * wid); ctx.lineTo(len, len * wid); ctx.lineTo(0, 8); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  const g2 = ctx.createRadialGradient(len * .8, 0, 10, len * .8, 0, len * wid * 1.2); g2.addColorStop(0, `rgba(255,245,210,${.35 * a})`); g2.addColorStop(1, 'rgba(255,245,210,0)'); ctx.fillStyle = g2; ctx.fillRect(len * .8 - len * wid * 1.2, -len * wid * 1.2, len * wid * 2.4, len * wid * 2.4);
  ctx.restore();
}
function torch(ctx, x, y, ang, s = 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s); rrect(ctx, -70, -14, 80, 28, 8); fillStroke(ctx, '#3a3a46', 5); rrect(ctx, 6, -22, 26, 44, 6); fillStroke(ctx, '#5a5a6a', 5); ellipse(ctx, 32, 0, 6, 18); ctx.fillStyle = '#fff7c8'; ctx.fill(); ctx.restore(); }

// ---- tools & effects ----
function drill(ctx, x, y, s, ang, t, spin = 0) {
  // bit tip at (x,y), drill body extends to +x
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  rrect(ctx, 0, -7, 120, 14, 5); fillStroke(ctx, '#b9bec6', 4);
  if (spin) { ctx.strokeStyle = 'rgba(40,40,50,.7)'; ctx.lineWidth = 3; for (let k = 0; k < 7; k++) { const xx = 10 + ((k * 17 + t * 900) % 110); ctx.beginPath(); ctx.moveTo(xx, -7); ctx.lineTo(xx + 8, 7); ctx.stroke(); } }
  rrect(ctx, 110, -24, 50, 48, 10); fillStroke(ctx, '#3a3a46', 5);
  rrect(ctx, 150, -48, 170, 96, 30); fillStroke(ctx, '#ff8a1e', 6);
  ctx.save(); rrect(ctx, 150, -48, 170, 96, 30); ctx.clip(); ctx.fillStyle = 'rgba(120,40,0,.25)'; ctx.fillRect(150, 10, 170, 50); ctx.restore();
  path(ctx, [[230, 40], [290, 40], [300, 170], [240, 170]]); fillStroke(ctx, '#3a3a46', 6);
  rrect(ctx, 225, 160, 85, 50, 10); fillStroke(ctx, '#ff8a1e', 6);
  ctx.restore();
}
function dust(ctx, x, y, t, a = 1) { if (a <= 0) return; ctx.save(); for (let i = 0; i < 10; i++) { const p = (t * 1.8 + i / 10) % 1; ctx.globalAlpha = a * (1 - p) * .8; circle(ctx, x + 10 + p * (40 + i * 9), y + p * p * 160 - Math.sin(i) * 20 * p, 5 + p * 14); ctx.fillStyle = '#efe8dc'; ctx.fill(); } ctx.restore(); }
function sparks(ctx, x, y, lt, seed = 3, n = 26, a = 1) {
  if (lt < 0 || lt > 1.4) return; const R = rng(seed);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const ang = R() * TAU, sp = 500 + R() * 1100, life = .5 + R() * .8; if (lt > life) continue;
    const px = x + Math.cos(ang) * sp * lt, py = y + Math.sin(ang) * sp * lt + 900 * lt * lt; const tx = px - Math.cos(ang) * 40, ty = py - Math.sin(ang) * 40 - 30 * lt;
    ctx.globalAlpha = a * (1 - lt / life); line(ctx, tx, ty, px, py, 7, i % 3 ? '#ffd23a' : '#ffffff'); }
  ctx.restore();
}
function flash(ctx, a, col = '255,250,230') { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(${col},${clamp(a)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function smoke(ctx, x, y, t, a = 1) { if (a <= 0) return; ctx.save(); for (let i = 0; i < 6; i++) { const p = (t * .45 + i / 6) % 1; ctx.globalAlpha = a * (1 - p) * .55; circle(ctx, x + Math.sin(t * 2 + i) * 20 * p, y - p * 260, 16 + p * 46); ctx.fillStyle = '#9a96a8'; ctx.fill(); } ctx.restore(); }
function shelfBoard(ctx, x, y, w, books = 0, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (books) { const cols = ['#e0392f', '#2f63c9', '#ffd23a', '#3fa35b', '#7a4bc4']; for (let k = 0; k < 5; k++) { const bh = 80 + (k * 17) % 40; rrect(ctx, -w / 2 + 20 + k * 38, -bh, 32, bh, 4); fillStroke(ctx, cols[k], 5); } }
  rrect(ctx, -w / 2, 0, w, 26, 6); fillStroke(ctx, '#c08a52', 6);
  for (const sx of [-1, 1]) path(ctx, [[sx * w * .32, 26], [sx * w * .32, 90], [sx * w * .32 + sx * -50, 26]]);
  ctx.lineWidth = 0; for (const sx of [-1, 1]) { path(ctx, [[sx * w * .32 - 6, 26], [sx * w * .32 + 6, 26], [sx * w * .32 + 6, 80], [sx * w * .32 - 6, 80]]); fillStroke(ctx, '#55555f', 4); }
  ctx.restore();
}
function panelBox(ctx, x, y, s, off, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -300, -360, 600, 720, 26); fillStroke(ctx, '#d9dbe0', 8);
  rrect(ctx, -260, -320, 520, 640, 18); fillStroke(ctx, '#c4c7ce', 6);
  rrect(ctx, -230, -120, 460, 24, 6); fillStroke(ctx, '#8a8f99', 4);
  for (let k = 0; k < 6; k++) {
    const bx = -205 + k * 82; rrect(ctx, bx - 32, -210, 64, 200, 10); fillStroke(ctx, '#fbfbf8', 5);
    const down = k === 3 ? off : 0;
    rrect(ctx, bx - 16, -150 + down * 70, 32, 46, 8); fillStroke(ctx, k === 3 ? '#e8392f' : '#3a3a46', 5);
    text(ctx, ['C16', 'C16', 'C10', 'C16', 'C25', 'C10'][k], bx, -40, 26, INK, INK, 0, RUSSIAN, 900);
  }
  rrect(ctx, -230, 40, 460, 230, 14); fillStroke(ctx, '#eef0f3', 5);
  text(ctx, 'ЩИТОК', 0, 155, 64, '#8a8f99', INK, 0, RUSSIAN, 900);
  ctx.restore();
}
function detector(ctx, x, y, s, state, t, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -60, -120, 120, 260, 34); fillStroke(ctx, '#f2c230', 7);
  rrect(ctx, -42, -96, 84, 70, 12); fillStroke(ctx, '#2b3a3a', 5);
  const on = state === 'red', ok = state === 'green';
  if (on) { for (let k = 0; k < 3; k++) { rrect(ctx, -32 + k * 22, -50 - k * 14, 16, 14 + k * 14, 3); ctx.fillStyle = '#ff5a4a'; ctx.fill(); } }
  else if (ok) { text(ctx, 'OK', 0, -60, 34, '#6fe08a', INK, 0, RUSSIAN, 900); }
  circle(ctx, 0, 20, 22); fillStroke(ctx, on ? '#ff3a2a' : ok ? '#4ad06a' : '#556', 5);
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 20, 5, 0, 20, 120); g.addColorStop(0, 'rgba(255,80,60,.7)'); g.addColorStop(1, 'rgba(255,60,40,0)'); ctx.fillStyle = g; ctx.fillRect(-130, -110, 260, 260); ctx.restore(); }
  rrect(ctx, -30, 70, 60, 40, 10); fillStroke(ctx, '#3a3a46', 4);
  ctx.restore();
  if (on) { ctx.save(); ctx.globalAlpha = a; for (let k = 0; k < 2; k++) { const p = (t * 2.5 + k * .5) % 1; ctx.globalAlpha = a * (1 - p); ctx.beginPath(); ctx.arc(x, y - 30 * s, (80 + p * 160) * s, -2.6, -.5); ctx.lineWidth = 8; ctx.strokeStyle = '#ff5a4a'; ctx.stroke(); } ctx.restore(); }
}
function bubbleQ(ctx, x, y, sc, t) { if (sc <= .01) return; ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 8); ctx.scale(sc, sc); text(ctx, '?', 0, 0, 150, '#ffd23a', INK, 26, RUSSIAN, 900); text(ctx, '?', 0, 0, 150, '#ffd23a', INK, 0, RUSSIAN, 900); ctx.restore(); }
function zap(ctx, x, y, s, rot = 0, col = '#ffd23a') { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); path(ctx, [[10, -60], [-26, 8], [-2, 8], [-14, 60], [28, -12], [4, -12]]); fillStroke(ctx, col, 6); ctx.restore(); }

// ---- x-ray of the wall ----
const WIRES = {
  main: [[-700, WIRE_Y], [1800, WIRE_Y]],
  out: [[OX, WIRE_Y], [OX, OY - 42]],
  down: [[OX, OY + 42], [OX, FLOOR]],
  sw: [[SWX, WIRE_Y], [SWX, SWY - 48]],
  diag: [[150, WIRE_Y], [600, 1250]],
};
function polyLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
function wireDraw(ctx, pts, prog = 1, col = '#ff9a3a', o = {}) {
  if (prog <= 0) return; const L = polyLen(pts) * clamp(prog);
  const sub = []; let acc = 0; sub.push(pts[0]);
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + d >= L) { const k = (L - acc) / d; sub.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); break; } sub.push(pts[i]); acc += d; }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.dash) ctx.setLineDash(o.dash);
  path(ctx, sub, false); ctx.lineWidth = 30; ctx.strokeStyle = INK; ctx.stroke();
  path(ctx, sub, false); ctx.lineWidth = 18; ctx.strokeStyle = col; ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalCompositeOperation = 'lighter'; path(ctx, sub, false); ctx.lineWidth = 46; ctx.strokeStyle = o.glow || 'rgba(255,150,60,.22)'; ctx.stroke();
  // travelling pulse
  if (o.pulse) { const e = sub[sub.length - 1]; circle(ctx, e[0], e[1], 22); ctx.fillStyle = 'rgba(255,240,180,.9)'; ctx.fill(); }
  ctx.restore();
}
function xrayWall(ctx, a, t) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.rect(-700, CEIL + 14, 2500, FLOOR - CEIL - 44); ctx.clip();
  ctx.fillStyle = 'rgba(14,40,96,.86)'; ctx.fillRect(-700, CEIL, 2500, FLOOR - CEIL);
  ctx.strokeStyle = 'rgba(140,200,255,.18)'; ctx.lineWidth = 2; for (let x = -700; x < 1800; x += 60) { ctx.beginPath(); ctx.moveTo(x, CEIL); ctx.lineTo(x, FLOOR); ctx.stroke(); } for (let y = CEIL; y < FLOOR; y += 60) { ctx.beginPath(); ctx.moveTo(-700, y); ctx.lineTo(1800, y); ctx.stroke(); }
  // bricks hint
  ctx.strokeStyle = 'rgba(140,200,255,.12)'; ctx.lineWidth = 3; for (let r = 0; r < 20; r++) { const y = CEIL + 30 + r * 64; for (let x = -700 + (r % 2) * 70; x < 1800; x += 140) ctx.strokeRect(x, y, 136, 60); }
  // ghosts of the outlet/switch
  ctx.globalAlpha = a * .9; rrect(ctx, OX - 44, OY - 44, 88, 88, 14); ctx.lineWidth = 6; ctx.strokeStyle = '#bfe3ff'; ctx.stroke(); circle(ctx, OX, OY, 30); ctx.stroke();
  rrect(ctx, SWX - 38, SWY - 50, 76, 100, 12); ctx.stroke(); circle(ctx, SWX, SWY, 28); ctx.stroke();
  ctx.restore();
}
function jbox(ctx, x, y, sc = 1) { if (sc <= .01) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); circle(ctx, 0, 0, 34); fillStroke(ctx, '#e8edf5', 7); circle(ctx, 0, 0, 14); ctx.fillStyle = '#9aa3ad'; ctx.fill(); ctx.restore(); }
function dangerZone(ctx, x0, y0, x1, y1, a, t) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.fillStyle = 'rgba(255,50,40,.32)'; ctx.fill(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,90,60,.55)'; ctx.lineWidth = 16; const off = (t * 60) % 60; for (let k = -40; k < 60; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * 60 + off, y0); ctx.lineTo(x0 + k * 60 + off - (y1 - y0), y1); ctx.stroke(); }
  ctx.restore(); ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([24, 16]); ctx.lineWidth = 6; ctx.strokeStyle = '#ff5a4a'; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
}
function crossMark(ctx, x, y, s, sc) { if (sc <= .01) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc * s, sc * s); circle(ctx, 0, 0, 1); fillStroke(ctx, '#ff4a3a', .1); line(ctx, -.42, -.42, .42, .42, .22, '#fff'); line(ctx, .42, -.42, -.42, .42, .22, '#fff'); ctx.restore(); }
function sepia(ctx, a) { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(255,214,150,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
