// ---------- construction world (dacha yard, concrete, rebar, city) ----------
const HZ = 1060; // horizon line in world coords
const CONC = '#b9b6ae', CONC_D = '#8f8b83', STEEL = '#c96f3b', STEEL_GLOW = '#ffb46a';
const RUSSIAN = 'Montserrat';

// speech: is this speaker on a word right now?
function talking(who, t) { for (const w of WORDS) { if (w.who === who && t >= w.s - .03 && t <= w.e) return true; } return false; }
function mouthFor(who, t, rest = 'smile') { return talking(who, t) ? (Math.sin(t * 26) > -.2 ? 'o' : 'flat') : rest; }

// characters
const DED = { cols: ['#2f5fb8', '#2f5fb8'], vest: '#ff8a1e', hat: 'hardhat', hatCol: '#f6c21c', glasses: true, stache: true, belt: false };
const GUY = { cols: ['#2fa36b', '#2fa36b'], hat: 'cap', hatCol: '#e0392f', belt: false };
const WORKER = (c, h) => ({ cols: [c, c], hat: 'hardhat', hatCol: h || '#f6c21c', belt: false });

function plate(ctx, str, x, y, size = 64, bg = '#ffd23a', fg = '#221c22', rot = 0, sc = 1) {
  if (sc <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px ${RUSSIAN}`; const w = ctx.measureText(str).width + size * .9, h = size * 1.45;
  ctx.fillStyle = 'rgba(30,10,30,.28)'; rrect(ctx, -w / 2 + 8, -h / 2 + 10, w, h, size * .3); ctx.fill();
  rrect(ctx, -w / 2, -h / 2, w, h, size * .3); fillStroke(ctx, bg, size * .09);
  text(ctx, str, 0, size * .04, size, fg, INK, 0, RUSSIAN, 900);
  ctx.restore();
}
function bigText(ctx, str, x, y, size, fill = '#fff', sc = 1, rot = 0) {
  if (sc <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
  text(ctx, str, 0, 0, size, fill, INK, size * .2, RUSSIAN, 900); ctx.shadowColor = 'transparent';
  text(ctx, str, 0, 0, size, fill, INK, 0, RUSSIAN, 900); ctx.restore();
}
function arrow(ctx, x1, y1, x2, y2, col = '#e8392f', w = 30) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 2) return;
  ctx.save(); ctx.translate(x1, y1); ctx.rotate(a);
  const hl = Math.min(L * .55, w * 1.9);
  path(ctx, [[0, -w / 2], [L - hl, -w / 2], [L - hl, -w * 1.15], [L, 0], [L - hl, w * 1.15], [L - hl, w / 2], [0, w / 2]]);
  fillStroke(ctx, col, w * .2); ctx.restore();
}
function pop01(lt, t0, d = .25) { return backOut(clamp((lt - t0) / d)); }

// --- background: sunny dacha yard with lots of detail ---
function drawHills(ctx, base, cols, seed) {
  cols.forEach((c, k) => {
    const R = rng(seed + k); ctx.beginPath(); ctx.moveTo(-1200, base + 400);
    for (let x = -1200; x <= 2300; x += 60) { const y = base - 60 - k * -50 - (Math.sin(x * .004 + k * 2 + seed) * 70 + Math.sin(x * .011 + k) * 25) - (k === 0 ? 120 : 40); ctx.lineTo(x, y); }
    ctx.lineTo(2300, base + 400); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
  });
}
function tree(ctx, x, y, s, seed = 1, col = '#3d9a4a') {
  const R = rng(seed);
  rrect(ctx, x - 9 * s, y - 70 * s, 18 * s, 75 * s, 5 * s); fillStroke(ctx, '#7a4a2a', 4 * s);
  ctx.beginPath(); const bl = [[0, -150, 70], [-50, -110, 52], [50, -110, 52], [-25, -175, 50], [30, -170, 48]];
  bl.forEach(b => { const k = .9 + R() * .2; ctx.moveTo(x + b[0] * s + b[2] * k * s, y + b[1] * s); ctx.arc(x + b[0] * s, y + b[1] * s, b[2] * k * s, 0, TAU); });
  ctx.lineWidth = 7 * s; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,200,.22)'; ctx.fillRect(x - 130 * s, y - 240 * s, 120 * s, 120 * s); ctx.fillStyle = 'rgba(0,40,20,.18)'; ctx.fillRect(x + 10 * s, y - 160 * s, 120 * s, 120 * s); ctx.restore();
  // apples
  if (seed % 3 === 0) for (let i = 0; i < 5; i++) { circle(ctx, x + (R() - .5) * 120 * s, y - (100 + R() * 90) * s, 8 * s); fillStroke(ctx, '#e0392f', 2 * s); }
}
function pine(ctx, x, y, s, col = '#2f7d4a') {
  for (let k = 0; k < 3; k++) { path(ctx, [[x - (60 - k * 12) * s, y - (40 + k * 55) * s], [x, y - (130 + k * 55) * s], [x + (60 - k * 12) * s, y - (40 + k * 55) * s]]); fillStroke(ctx, col, 5 * s); }
  rrect(ctx, x - 7 * s, y - 40 * s, 14 * s, 40 * s, 3); fillStroke(ctx, '#6a4026', 4 * s);
}
function dacha(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -170, -220, 340, 220, 6); fillStroke(ctx, '#d99a5b', 7);
  ctx.save(); rrect(ctx, -170, -220, 340, 220, 6); ctx.clip(); ctx.strokeStyle = 'rgba(90,50,20,.35)'; ctx.lineWidth = 4; for (let i = 1; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-170, -220 + i * 25); ctx.lineTo(170, -220 + i * 25); ctx.stroke(); } ctx.fillStyle = 'rgba(60,20,0,.18)'; ctx.fillRect(60, -220, 120, 220); ctx.restore();
  path(ctx, [[-200, -215], [0, -360], [200, -215]]); fillStroke(ctx, '#c4473a', 7);
  rrect(ctx, -110, -165, 80, 80, 4); fillStroke(ctx, '#9fd8f2', 6); line(ctx, -70, -165, -70, -85, 5); line(ctx, -110, -125, -30, -125, 5);
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-100, -158, 18, 30);
  rrect(ctx, 40, -150, 75, 150, 4); fillStroke(ctx, '#8a5530', 6); circle(ctx, 100, -75, 6); ctx.fillStyle = '#e8c04a'; ctx.fill();
  rrect(ctx, 90, -330, 36, 80, 3); fillStroke(ctx, '#a0453a', 6);
  ctx.restore();
}
function fence(ctx, x0, x1, y, h = 90) {
  for (let x = x0; x < x1; x += 46) { path(ctx, [[x, y], [x, y - h], [x + 17, y - h - 16], [x + 34, y - h], [x + 34, y]]); fillStroke(ctx, '#e8d2a6', 5); }
  rrect(ctx, x0 - 10, y - h * .75, x1 - x0 + 20, 14, 3); fillStroke(ctx, '#c9ae80', 4);
  rrect(ctx, x0 - 10, y - h * .3, x1 - x0 + 20, 14, 3); fillStroke(ctx, '#c9ae80', 4);
}
function grassField(ctx, top, seed = 1, t = 0, col = '#6cc24a') {
  const g = ctx.createLinearGradient(0, top, 0, top + 1200); g.addColorStop(0, '#8fd36a'); g.addColorStop(1, '#4ea53c');
  ctx.fillStyle = g; ctx.fillRect(-1500, top, 4080, 3000);
  const R = rng(seed);
  // mow stripes
  ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-1500 + i * 520, 3000); ctx.lineTo(-1260 + i * 520, 3000); ctx.lineTo(540 + (i - 4) * 40 + 20, top); ctx.lineTo(540 + (i - 4) * 40, top); ctx.closePath(); ctx.fill(); }
  // tufts + flowers
  for (let i = 0; i < 260; i++) {
    const yy = top + Math.pow(R(), 1.6) * 1300, k = .4 + (yy - top) / 900, xx = -400 + R() * 1900;
    const sw = Math.sin(t * 2 + xx * .01) * 3 * k;
    ctx.strokeStyle = R() < .5 ? '#3f8f33' : '#5cb246'; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(xx - 8 * k, yy); ctx.lineTo(xx - 12 * k + sw, yy - 22 * k); ctx.moveTo(xx, yy); ctx.lineTo(xx + sw, yy - 30 * k); ctx.moveTo(xx + 8 * k, yy); ctx.lineTo(xx + 13 * k + sw, yy - 20 * k); ctx.stroke();
    if (R() < .22) { const fc = ['#ff5a6e', '#ffd23a', '#ffffff', '#b77cff', '#ff9a3a'][Math.floor(R() * 5)]; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; circle(ctx, xx + sw + Math.cos(a) * 6 * k, yy - 32 * k + Math.sin(a) * 6 * k, 5 * k); ctx.fillStyle = fc; ctx.fill(); } circle(ctx, xx + sw, yy - 32 * k, 4 * k); ctx.fillStyle = '#f2a91a'; ctx.fill(); }
  }
}
function haze(ctx, y, h = 260, a = .45) { const g = ctx.createLinearGradient(0, y - h, 0, y + 40); g.addColorStop(0, 'rgba(255,248,230,0)'); g.addColorStop(1, `rgba(255,248,230,${a})`); ctx.fillStyle = g; ctx.fillRect(-1500, y - h, 4080, h + 40); }
function butterfly(ctx, x, y, t, col = '#ffd23a') { const f = Math.abs(Math.sin(t * 18)); ctx.save(); ctx.translate(x, y); ellipse(ctx, -9 * f, 0, 10 * f + 2, 8); fillStroke(ctx, col, 2.5); ellipse(ctx, 9 * f, 0, 10 * f + 2, 8); fillStroke(ctx, col, 2.5); line(ctx, 0, -6, 0, 6, 3); ctx.restore(); }
function yardBG(ctx, t, cam, o = {}) {
  applyCam(ctx, cam, .05); drawSky(ctx, o.skyTop || '#4fb0ee', o.skyBot || '#fdf1cf', -500, HZ + 50);
  applyCam(ctx, cam, .08); drawSun(ctx, o.sunX || 860, o.sunY || 260, 80, t, o.sunPow || 1);
  applyCam(ctx, cam, .14); drawCloud(ctx, 160 + t * 7, 300, 110, 1); drawCloud(ctx, 760 + t * 5, 170, 85, 2); drawCloud(ctx, 1120 + t * 6, 470, 70, 3, .9); drawCloud(ctx, -150 + t * 6, 560, 70, 4, .9);
  applyCam(ctx, cam, .22); drawHills(ctx, HZ, ['#a9d7a8', '#8cc98a'], 3); haze(ctx, HZ - 40, 300, .5);
  applyCam(ctx, cam, .38); for (let i = 0; i < 12; i++) { const x = -300 + i * 150; i % 2 ? pine(ctx, x, HZ + 4, .9 + (i % 3) * .15, '#3f8d58') : tree(ctx, x, HZ + 6, .8 + (i % 3) * .12, i + 2, '#4fa65a'); } haze(ctx, HZ, 120, .35);
  applyCam(ctx, cam, .55); dacha(ctx, o.houseX != null ? o.houseX : 150, HZ + 40, 1.0); tree(ctx, 930, HZ + 60, 1.35, 6, '#3d9a4a');
  applyCam(ctx, cam, .7); fence(ctx, -500, 1700, HZ + 90, 80);
  applyCam(ctx, cam, 1); grassField(ctx, HZ + 70, 5, t);
  // dirt work area
  ctx.fillStyle = '#c9a272'; ellipse(ctx, 540, 1640, 760, 210); ctx.fill(); ctx.fillStyle = 'rgba(120,80,40,.18)'; ellipse(ctx, 560, 1660, 640, 150); ctx.fill();
  butterfly(ctx, 200 + Math.sin(t * .9) * 120, 1200 + Math.sin(t * 1.7) * 60, t, '#ffd23a'); butterfly(ctx, 880 + Math.sin(t * .7 + 2) * 90, 1150 + Math.cos(t * 1.3) * 50, t + 1, '#ff8ad0');
}
function sandPile(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x - 140 * s, y); ctx.quadraticCurveTo(x - 40 * s, y - 150 * s, x, y - 140 * s); ctx.quadraticCurveTo(x + 50 * s, y - 150 * s, x + 150 * s, y); ctx.closePath(); fillStroke(ctx, '#eac77e', 6 * s); ctx.fillStyle = 'rgba(160,110,40,.25)'; ellipse(ctx, x + 50 * s, y - 40 * s, 60 * s, 30 * s); ctx.fill(); line(ctx, x + 30 * s, y - 130 * s, x + 110 * s, y - 260 * s, 7 * s, '#7a4a2a'); rrect(ctx, x + 5 * s, y - 135 * s, 50 * s, 40 * s, 6); fillStroke(ctx, '#9aa3ad', 5 * s); }
function mixer(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  line(ctx, -80, 0, -40, -110, 10); line(ctx, 80, 0, 40, -110, 10); circle(ctx, -95, -5, 22); fillStroke(ctx, '#333', 6);
  ctx.save(); ctx.translate(0, -170); ctx.rotate(-.5);
  ctx.beginPath(); ctx.moveTo(-90, 70); ctx.lineTo(-110, -30); ctx.lineTo(-50, -100); ctx.lineTo(50, -100); ctx.lineTo(110, -30); ctx.lineTo(90, 70); ctx.closePath(); fillStroke(ctx, '#e8392f', 7);
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 4; i++) { const yy = -90 + ((i * 50 + t * 120) % 200); ctx.fillRect(-120, yy, 240, 14); } ctx.restore();
  ellipse(ctx, 0, -100, 50, 14); fillStroke(ctx, '#555', 6);
  ctx.restore(); ctx.restore();
}
function brickStack(ctx, x, y, s) { for (let r = 0; r < 4; r++) for (let c = 0; c < 3 - (r > 2 ? 1 : 0); c++) { rrect(ctx, x + (c * 64 + (r % 2) * 32) * s, y - (r + 1) * 30 * s, 60 * s, 28 * s, 3); fillStroke(ctx, '#c8573c', 4 * s); } }
function concreteTex(ctx, x, y, w, h, seed = 3) {
  const R = rng(seed); ctx.fillStyle = 'rgba(70,65,60,.25)';
  for (let i = 0; i < w * h / 900; i++) { circle(ctx, x + R() * w, y + R() * h, 1.5 + R() * 3); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < w * h / 2500; i++) { circle(ctx, x + R() * w, y + R() * h, 2 + R() * 2); ctx.fill(); }
}
function block(ctx, x, y, w, h, seed = 2, col = CONC) {
  rrect(ctx, x, y - h, w, h, 8); fillStroke(ctx, col, 7);
  ctx.save(); rrect(ctx, x, y - h, w, h, 8); ctx.clip(); concreteTex(ctx, x, y - h, w, h, seed); ctx.fillStyle = 'rgba(30,20,40,.16)'; ctx.fillRect(x + w * .7, y - h, w, h); ctx.restore();
}
// form box for a bench, seen from front with the rebar cage visible
function formwork(ctx, x, y, w, h, fill = 0, rebar = 1) {
  rrect(ctx, x - 20, y - h - 20, w + 40, h + 20, 6); fillStroke(ctx, '#6b4527', 6);
  rrect(ctx, x, y - h, w, h, 4); ctx.fillStyle = '#3a2a1e'; ctx.fill();
  if (rebar > 0) { ctx.save(); ctx.globalAlpha = rebar; for (let i = 0; i < 2; i++) line(ctx, x + 20, y - 26 - i * 34, x + w - 20, y - 26 - i * 34, 12, STEEL); for (let k = 0; k <= 6; k++) line(ctx, x + 30 + k * (w - 60) / 6, y - 16, x + 30 + k * (w - 60) / 6, y - h + 14, 7, '#a95a30'); ctx.restore(); }
  if (fill > 0) { rrect(ctx, x, y - h * fill, w, h * fill, 4); ctx.fillStyle = '#a6a39b'; ctx.fill(); }
  // front planks
  for (let k = 0; k < 2; k++) { rrect(ctx, x - 26, y - h * (k + 1) / 2 + 4, w + 52, h / 2 - 8, 5); fillStroke(ctx, '#c98d55', 6); ctx.strokeStyle = 'rgba(90,50,20,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - h * (k + .5) / 2 * 1 - h * .1); ctx.lineTo(x + w, y - h * (k + .5) / 2 - h * .08); ctx.stroke(); }
  for (const sx of [x - 40, x + w + 14]) { rrect(ctx, sx, y - h - 30, 26, h + 40, 4); fillStroke(ctx, '#a86f3f', 5); }
}
function rebarRod(ctx, x1, y1, x2, y2, w = 14, glow = 0) {
  if (glow > 0) { ctx.save(); ctx.globalAlpha = glow * .6; line(ctx, x1, y1, x2, y2, w * 3, STEEL_GLOW); ctx.restore(); }
  line(ctx, x1, y1, x2, y2, w + 6, INK); line(ctx, x1, y1, x2, y2, w, glow > 0 ? mix(STEEL, '#ffd9a0', glow * .6) : STEEL);
  const L = Math.hypot(x2 - x1, y2 - y1), n = Math.floor(L / 22), a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save(); ctx.strokeStyle = 'rgba(60,20,10,.6)'; ctx.lineWidth = 3;
  for (let i = 1; i < n; i++) { const px = x1 + Math.cos(a) * i * 22, py = y1 + Math.sin(a) * i * 22; ctx.beginPath(); ctx.moveTo(px - Math.sin(a) * w * .45 - Math.cos(a) * 4, py + Math.cos(a) * w * .45 - Math.sin(a) * 4); ctx.lineTo(px + Math.sin(a) * w * .45 + Math.cos(a) * 4, py - Math.cos(a) * w * .45 + Math.sin(a) * 4); ctx.stroke(); }
  ctx.restore();
}
function cubeFace(ctx, cx, cy, s, f = {}) {
  // concrete cube with a cute face; f: {eyes, mouth, flex(0..1), squash}
  const sq = f.squash || 1;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1 / Math.sqrt(sq), sq);
  const d = s * .28;
  path(ctx, [[-s / 2, -s], [-s / 2 + d, -s - d], [s / 2 + d, -s - d], [s / 2, -s]]); fillStroke(ctx, '#d4d1c9', s * .03);
  path(ctx, [[s / 2, -s], [s / 2 + d, -s - d], [s / 2 + d, -d], [s / 2, 0]]); fillStroke(ctx, CONC_D, s * .03);
  rrect(ctx, -s / 2, -s, s, s, s * .03); fillStroke(ctx, CONC, s * .03);
  ctx.save(); rrect(ctx, -s / 2, -s, s, s, s * .03); ctx.clip(); concreteTex(ctx, -s / 2, -s, s, s, 9); ctx.restore();
  if (f.arms) {
    const fl = f.flex || 0;
    for (const sd of [-1, 1]) {
      const sx = sd * s / 2, sy = -s * .45; const ex = sx + sd * s * .32, ey = sy + s * .05 - fl * s * .1; const hx = ex + sd * s * .02 * (1 - fl) - sd * fl * s * .08, hy = ey - fl * s * .32 + (1 - fl) * s * .25;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.lineWidth = s * .055; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      if (fl > .3) { ellipse(ctx, (sx + ex) / 2, (sy + ey) / 2 - s * .05, s * .07 * fl, s * .05 * fl); ctx.fillStyle = INK; ctx.fill(); }
      circle(ctx, hx, hy, s * .05); ctx.fillStyle = INK; ctx.fill();
    }
  }
  ctx.save(); ctx.translate(0, -s * .55); ctx.scale(s, s); drawFace(ctx, 0, 0, .3, { eyes: f.eyes || 'normal', mouth: f.mouth || 'smile', browAng: f.browAng || 0, look: f.look || [0, 0] }, {}, null); ctx.restore();
  ctx.restore();
}
function truck(ctx, x, y, s, t, col = '#f2b52a') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -260, -230, 330, 170, 10); fillStroke(ctx, '#8a8f99', 8); // dumper
  ctx.beginPath(); ctx.moveTo(-250, -230); ctx.quadraticCurveTo(-100, -300, 60, -230); ctx.closePath(); fillStroke(ctx, '#eac77e', 6);
  for (let i = 0; i < 4; i++) line(ctx, -240 + i * 85, -210, -240 + i * 85, -80, 5, 'rgba(40,40,50,.35)');
  rrect(ctx, 80, -210, 160, 150, 18); fillStroke(ctx, col, 8);
  rrect(ctx, 130, -190, 90, 60, 10); fillStroke(ctx, '#9fd8f2', 6); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(140, -182, 18, 40);
  rrect(ctx, -280, -75, 540, 40, 10); fillStroke(ctx, '#4a4f5a', 7);
  for (const wx of [-190, -60, 170]) { circle(ctx, wx, -30, 45); fillStroke(ctx, '#2b2b30', 8); circle(ctx, wx, -30, 18); fillStroke(ctx, '#c9ccd2', 5); }
  rrect(ctx, 236, -120, 18, 30, 4); fillStroke(ctx, '#fff3b0', 4);
  ctx.restore();
}
function bench(ctx, x, y, w, sag = 0, o = {}) {
  // concrete beam/bench resting on two blocks; sag in px at the middle
  const h = o.h || 90;
  block(ctx, x - 20, y + 150, 120, 150, 4, '#a7a49c'); block(ctx, x + w - 100, y + 150, 120, 150, 5, '#a7a49c');
  beamShape(ctx, x, y, w, h, sag, o);
}
function beamPath(ctx, x, y, w, h, sag) {
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x + w / 2, y - h + sag * 2, x + w, y - h); ctx.lineTo(x + w, y); ctx.quadraticCurveTo(x + w / 2, y + sag * 2, x, y); ctx.closePath();
}
function beamShape(ctx, x, y, w, h, sag, o = {}) {
  beamPath(ctx, x, y, w, h, sag); ctx.fillStyle = o.xray ? 'rgba(200,215,230,.35)' : CONC; ctx.fill();
  if (!o.xray) { ctx.save(); beamPath(ctx, x, y, w, h, sag); ctx.clip(); concreteTex(ctx, x, y - h - 40, w, h + 120, 6); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x, y - h - 50, w, 18 + sag); ctx.restore(); }
  if (o.rebar) { const n = o.rebarN || 3; for (let i = 0; i < n; i++) { const yy = y - 18 - i * 0; const ins = o.rebarIn != null ? o.rebarIn : 1; const xx0 = x + 18 + (1 - ins) * (w + 300); ctx.save(); beamPath(ctx, x, y, w, h, sag); ctx.clip(); ctx.beginPath(); ctx.moveTo(xx0, yy); ctx.quadraticCurveTo(x + w / 2 + (1 - ins) * (w + 300), yy + sag * 2, x + w - 18 + (1 - ins) * (w + 300), yy); ctx.lineWidth = o.rebarW || 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = (o.rebarW || 16) - 6; ctx.strokeStyle = o.glow ? mix(STEEL, '#ffe0a8', o.glow) : STEEL; ctx.stroke(); ctx.restore(); } }
  beamPath(ctx, x, y, w, h, sag); fillStroke(ctx, null, o.lw || 7);
  if (o.cracks > 0) {
    const R = rng(12);
    for (let k = 0; k < 5; k++) {
      const cx = x + w * (.3 + k * .1), cy = y + sag * 2 * (1 - Math.pow((cx - x - w / 2) / (w / 2), 2)) - 2;
      const len = h * .7 * clamp(o.cracks * 1.4 - k * .12);
      if (len <= 0) continue;
      ctx.beginPath(); ctx.moveTo(cx, cy); let px = cx, py = cy; for (let j = 0; j < 4; j++) { px += (R() - .5) * 16; py -= len / 4; ctx.lineTo(px, py); }
      ctx.lineWidth = 6; ctx.strokeStyle = '#2a1a1a'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#e8392f'; ctx.stroke();
    }
  }
}
function blueprintBG(ctx, cam, t, col = '#163a6b') {
  applyCam(ctx, cam, .3); ctx.fillStyle = col; ctx.fillRect(-1000, -1000, 3080, 3920);
  ctx.strokeStyle = 'rgba(160,210,255,.13)'; ctx.lineWidth = 2;
  for (let x = -1000; x < 2100; x += 60) { ctx.beginPath(); ctx.moveTo(x, -1000); ctx.lineTo(x, 2900); ctx.stroke(); }
  for (let y = -1000; y < 2900; y += 60) { ctx.beginPath(); ctx.moveTo(-1000, y); ctx.lineTo(2100, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(160,210,255,.22)'; ctx.lineWidth = 3;
  for (let x = -1000; x < 2100; x += 300) { ctx.beginPath(); ctx.moveTo(x, -1000); ctx.lineTo(x, 2900); ctx.stroke(); }
  for (let y = -1000; y < 2900; y += 300) { ctx.beginPath(); ctx.moveTo(-1000, y); ctx.lineTo(2100, y); ctx.stroke(); }
}
function thermometer(ctx, x, y, h, lvl) {
  rrect(ctx, x - 26, y - h, 52, h, 26); fillStroke(ctx, '#fff', 7); circle(ctx, x, y + 10, 46); fillStroke(ctx, '#e8392f', 7);
  rrect(ctx, x - 12, y - 20 - (h - 40) * lvl, 24, (h - 40) * lvl + 30, 12); ctx.fillStyle = '#e8392f'; ctx.fill();
  for (let i = 1; i < 6; i++) line(ctx, x + 26, y - h * i / 6, x + 46, y - h * i / 6, 5);
}
function cloudRain(ctx, x, y, s, t) { drawCloud(ctx, x, y, s, 8); ctx.fillStyle = '#7fb8ff'; for (let i = 0; i < 14; i++) { const xx = x - s + (i * 37) % (s * 2), yy = y + s * .3 + ((t * 700 + i * 97) % 380); rrect(ctx, xx, yy, 8, 30, 4); ctx.fill(); } }
function pot(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // flowers
  if (o.flowers !== false) { for (let i = 0; i < 5; i++) { const a = -.6 + i * .3; const fx = Math.sin(a) * 120, fy = -260 - Math.cos(a) * 110; line(ctx, 0, -190, fx, fy, 8, '#3f8f33'); const fc = ['#ff5a6e', '#ffd23a', '#b77cff', '#ff9a3a', '#ff5a6e'][i]; for (let p = 0; p < 6; p++) { const b = p / 6 * TAU; circle(ctx, fx + Math.cos(b) * 22, fy + Math.sin(b) * 22, 18); fillStroke(ctx, fc, 4); } circle(ctx, fx, fy, 14); fillStroke(ctx, '#f2a91a', 4); } }
  const shape = () => { ctx.beginPath(); ctx.moveTo(-150, -200); ctx.lineTo(150, -200); ctx.lineTo(110, 0); ctx.lineTo(-110, 0); ctx.closePath(); };
  shape(); ctx.fillStyle = o.col || CONC; ctx.fill();
  ctx.save(); shape(); ctx.clip(); concreteTex(ctx, -150, -200, 300, 200, 4);
  if (o.mesh > 0) { ctx.globalAlpha = o.mesh; ctx.fillStyle = 'rgba(20,30,50,.45)'; ctx.fillRect(-160, -210, 320, 220); for (let i = -6; i <= 6; i++) { line(ctx, i * 26, -210, i * 22, 10, 7, STEEL); } for (let j = 0; j < 7; j++) line(ctx, -160, -185 + j * 28, 160, -185 + j * 28, 7, STEEL); }
  ctx.fillStyle = 'rgba(30,20,40,.15)'; ctx.fillRect(40, -210, 140, 220); ctx.restore();
  shape(); fillStroke(ctx, null, 8);
  rrect(ctx, -165, -225, 330, 40, 10); fillStroke(ctx, o.col || CONC, 8);
  if (o.cracked) { ctx.beginPath(); ctx.moveTo(-20, -200); ctx.lineTo(10, -140); ctx.lineTo(-15, -90); ctx.lineTo(20, -30); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.restore();
}
function building(ctx, x, base, w, h, col, seed = 1, rise = 1, xr = 0) {
  const hh = h * rise; if (hh < 2) return;
  rrect(ctx, x, base - hh, w, hh, 6); fillStroke(ctx, col, 6);
  ctx.save(); rrect(ctx, x, base - hh, w, hh, 6); ctx.clip();
  const R = rng(seed); for (let yy = base - hh + 24; yy < base - 20; yy += 46) for (let xx = x + 16; xx < x + w - 30; xx += 40) { ctx.fillStyle = R() < .3 ? '#ffe9a0' : 'rgba(150,215,245,.85)'; ctx.fillRect(xx, yy, 24, 28); }
  ctx.fillStyle = 'rgba(20,10,40,.18)'; ctx.fillRect(x + w * .65, base - hh, w, hh);
  if (xr > 0) { ctx.globalAlpha = xr; ctx.fillStyle = 'rgba(15,35,70,.75)'; ctx.fillRect(x, base - hh, w, hh); for (let yy = base; yy > base - hh; yy -= 70) line(ctx, x, yy, x + w, yy, 5, STEEL_GLOW); for (let xx = x + 12; xx < x + w; xx += 34) line(ctx, xx, base, xx, base - hh, 4, STEEL); }
  ctx.restore();
}
function bridge(ctx, x0, x1, y, t) {
  rrect(ctx, x0, y - 40, x1 - x0, 50, 6); fillStroke(ctx, '#c9c6be', 7);
  const n = 4, span = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * span; ctx.beginPath(); ctx.moveTo(a, y + 10); ctx.quadraticCurveTo(a + span / 2, y + 170, a + span, y + 10); ctx.lineTo(a + span, y + 400); ctx.lineTo(a + span - 26, y + 400); ctx.quadraticCurveTo(a + span / 2, y + 220, a + 26, y + 400); ctx.lineTo(a, y + 400); ctx.closePath(); fillStroke(ctx, '#b3afa6', 7); }
  for (let x = x0; x < x1; x += 40) line(ctx, x, y - 40, x, y - 80, 5, '#6d6a64'); line(ctx, x0, y - 80, x1, y - 80, 6, '#6d6a64');
}
function river(ctx, y, t) { ctx.fillStyle = '#3aa0d6'; ctx.fillRect(-1500, y, 4080, 900); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 5; for (let i = 0; i < 18; i++) { const xx = (i * 173 + t * 40) % 1400 - 200, yy = y + 40 + (i * 61) % 400; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 60, yy); ctx.stroke(); } }
function thoughtBubble(ctx, x, y, r, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; circle(ctx, x - r * .9, y + r * 1.25, r * .1); fillStroke(ctx, '#fff', 6); circle(ctx, x - r * .7, y + r * 1.0, r * .16); fillStroke(ctx, '#fff', 6); cloudShape(ctx, x, y, r * .82, 4); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke(); cloudShape(ctx, x, y, r * .82, 4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
function paper(ctx, x, y, w, h, rot, stamp) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  rrect(ctx, -w / 2, -h / 2, w, h, 6); fillStroke(ctx, '#f6ecd2', 7);
  text(ctx, 'BREVET', 0, -h / 2 + 70, 56, '#5a3a20', INK, 0, 'Lora', 700);
  for (let i = 0; i < 7; i++) line(ctx, -w / 2 + 50, -h / 2 + 140 + i * 40, w / 2 - 50 - (i % 3) * 40, -h / 2 + 140 + i * 40, 5, 'rgba(90,60,30,.45)');
  if (stamp > 0) { ctx.save(); ctx.translate(w * .18, h * .25); ctx.rotate(-.25); ctx.scale(lerp(2.2, 1, easeOut(clamp(stamp))), lerp(2.2, 1, easeOut(clamp(stamp)))); ctx.globalAlpha = clamp(stamp * 2); circle(ctx, 0, 0, 80); ctx.lineWidth = 10; ctx.strokeStyle = '#d02a2a'; ctx.stroke(); text(ctx, '1867', 0, 4, 46, '#d02a2a', INK, 0, RUSSIAN, 900); ctx.restore(); }
  ctx.restore();
}
const C = (base, extra) => Object.assign({}, base, extra);
const walkLegs = (t, sp = 9, amp = .55) => ({ L: [Math.sin(t * sp) * amp + .05, -Math.max(0, Math.sin(t * sp + 1)) * .7], R: [-Math.sin(t * sp) * amp + .05, -Math.max(0, -Math.sin(t * sp + 1)) * .7] });
const walkArms = (t, sp = 9, amp = .6) => ({ L: [.3 - Math.sin(t * sp) * amp, -.3], R: [.3 + Math.sin(t * sp) * amp, -.3] });
function checkMark(ctx, x, y, s, sc) { if (sc <= .01) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc * s, sc * s); circle(ctx, 0, 0, 1); fillStroke(ctx, '#5fe07a', .1); path(ctx, [[-.5, 0], [-.15, .38], [.52, -.35]], false); ctx.lineWidth = .22; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.lineWidth = .06; ctx.restore(); }

const _bc = document.createElement('canvas'); _bc.width = 216; _bc.height = 384; const _bx = _bc.getContext('2d'); _bx.__base = 216 / 1080;
function blurBG(ctx, fn) {
  _bx.setTransform(1, 0, 0, 1, 0, 0); _bx.fillStyle = '#000'; _bx.fillRect(0, 0, 216, 384);
  fn(_bx);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(_bc, 0, 0, W, H); ctx.restore();
}
// ---- v2: two workers & boss, houses, earthquake ----
const VASYA = { cols: ['#e8392f', '#e8392f'], hat: 'hardhat', hatCol: '#ff8a1e', belt: false };
const PETYA = { cols: ['#2f63c9', '#2f63c9'], hat: 'hardhat', hatCol: '#f6c21c', belt: false };
const BOSS = { cols: ['#f4f4f4', '#f4f4f4'], vest: '#2b2f3a', hat: 'hardhat', hatCol: '#ffffff', belt: false };
function concHouse(ctx, x, base, w, h, o = {}) {
  // x = centre; o: sway (rad), crack 0..1, xray 0..1, collapse 0..1, seed
  const col = o.col || '#cfcac0', R = rng(o.seed || 3);
  const cl = o.collapse || 0;
  if (cl > 0) {
    // pieces fall and tumble, ending as a rubble pile
    const pieces = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) pieces.push([x - w / 2 + j * w / 3, base - h + i * h / 4, w / 3, h / 4, R(), R()]);
    pieces.forEach(([px, py, pw, ph, r1, r2], k) => {
      const d = clamp(cl * 1.4 - (3 - Math.floor(k / 3)) * .08);
      const fy = lerp(py, base - ph * .45 - r2 * 40 - (k % 3 === 1 ? 50 : 0), easeIn(d));
      const fx = px + (r1 - .5) * 160 * d + (k % 3 - 1) * 70 * d;
      ctx.save(); ctx.translate(fx + pw / 2, fy + ph / 2); ctx.rotate((r1 - .5) * 1.6 * d);
      rrect(ctx, -pw / 2, -ph / 2, pw, ph, 6); fillStroke(ctx, col, 6);
      ctx.save(); rrect(ctx, -pw / 2, -ph / 2, pw, ph, 6); ctx.clip(); concreteTex(ctx, -pw / 2, -ph / 2, pw, ph, k + 3); ctx.fillStyle = 'rgba(30,20,40,.18)'; ctx.fillRect(pw * .2, -ph / 2, pw, ph); ctx.restore();
      ctx.restore();
    });
    return;
  }
  ctx.save(); ctx.translate(x, base); ctx.transform(1, 0, Math.tan(o.sway || 0), 1, 0, 0);
  // roof slab
  rrect(ctx, -w / 2 - 30, -h - 36, w + 60, 40, 6); fillStroke(ctx, '#8f8b83', 7);
  rrect(ctx, -w / 2, -h, w, h, 6); fillStroke(ctx, col, 7);
  ctx.save(); rrect(ctx, -w / 2, -h, w, h, 6); ctx.clip(); concreteTex(ctx, -w / 2, -h, w, h, o.seed || 3); ctx.fillStyle = 'rgba(30,20,40,.15)'; ctx.fillRect(w * .2, -h, w, h);
  if (o.xray > 0) { ctx.globalAlpha = o.xray; ctx.fillStyle = 'rgba(15,35,70,.72)'; ctx.fillRect(-w / 2, -h, w, h); for (let yy = -20; yy > -h; yy -= 46) line(ctx, -w / 2, yy, w / 2, yy, 8, o.glow ? mix(STEEL, '#ffe0a8', o.glow) : STEEL); for (let xx = -w / 2 + 22; xx < w / 2; xx += 46) line(ctx, xx, 0, xx, -h, 8, o.glow ? mix(STEEL, '#ffe0a8', o.glow) : STEEL); ctx.globalAlpha = 1; }
  ctx.restore();
  // windows + door
  for (const [wx, wy] of [[-w * .3, -h * .72], [w * .14, -h * .72]]) { rrect(ctx, wx, wy, w * .18, h * .22, 5); fillStroke(ctx, o.xray > .5 ? 'rgba(159,216,242,.4)' : '#9fd8f2', 6); }
  rrect(ctx, -w * .1, -h * .42, w * .2, h * .42, 5); fillStroke(ctx, '#8a5530', 6);
  if (o.crack > 0) {
    const R2 = rng(21);
    for (let k = 0; k < 4; k++) { const sx = -w / 2 + w * (.15 + k * .23), sy = -h * (.1 + R2() * .7); const len = h * .5 * clamp(o.crack * 1.5 - k * .15); if (len <= 0) continue; ctx.beginPath(); ctx.moveTo(sx, sy); let px = sx, py = sy; for (let j = 0; j < 5; j++) { px += (R2() - .5) * 40; py += len / 5 * (R2() < .5 ? 1 : -1); ctx.lineTo(px, py); } ctx.lineWidth = 7; ctx.strokeStyle = '#2a1a1a'; ctx.stroke(); }
  }
  ctx.restore();
}
function siteBG(ctx, t, cam, o = {}) {
  applyCam(ctx, cam, .05); drawSky(ctx, o.skyTop || '#4fb0ee', o.skyBot || '#fdf1cf', -500, HZ + 50);
  applyCam(ctx, cam, .08); drawSun(ctx, o.sunX || 860, o.sunY || 260, 80, t, o.sunPow || 1);
  applyCam(ctx, cam, .14); drawCloud(ctx, 160 + t * 7, 300, 110, 1); drawCloud(ctx, 760 + t * 5, 170, 85, 2); drawCloud(ctx, 1120 + t * 6, 470, 70, 3, .9);
  applyCam(ctx, cam, .22); drawHills(ctx, HZ, ['#a9d7a8', '#8cc98a'], 3); haze(ctx, HZ - 40, 300, .5);
  applyCam(ctx, cam, .32); for (let i = 0; i < 6; i++) building(ctx, -200 + i * 260, HZ, 140, 260 + (i * 97) % 220, ['#e8c79a', '#9fc4e8', '#f0a37a', '#c4b4e8'][i % 4], i + 2, 1, 0);
  // crane
  ctx.save(); ctx.translate(980, HZ); for (let y = 0; y > -700; y -= 60) { line(ctx, -20, y, 20, y - 60, 5, '#e8a21a'); line(ctx, 20, y, -20, y - 60, 5, '#e8a21a'); } line(ctx, -20, 0, -20, -700, 8, '#e8a21a'); line(ctx, 20, 0, 20, -700, 8, '#e8a21a'); line(ctx, -420, -700, 160, -700, 12, '#e8a21a'); const hx = -300 + Math.sin(t * .4) * 60; line(ctx, hx, -700, hx, -420, 3, INK); rrect(ctx, hx - 50, -420, 100, 30, 4); fillStroke(ctx, '#8a8f99', 4); ctx.restore();
  haze(ctx, HZ, 120, .35);
  applyCam(ctx, cam, .7); fence(ctx, -500, 1700, HZ + 90, 70);
  applyCam(ctx, cam, 1); grassField(ctx, HZ + 70, 5, t);
  ctx.fillStyle = '#c9a272'; ellipse(ctx, 540, 1640, 820, 230); ctx.fill(); ctx.fillStyle = 'rgba(120,80,40,.18)'; ellipse(ctx, 560, 1660, 680, 160); ctx.fill();
}
function calendar(ctx, x, y, s, str, flip = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -90, -100, 180, 200, 14); fillStroke(ctx, '#fff', 7); rrect(ctx, -90, -100, 180, 54, [14, 14, 0, 0]); fillStroke(ctx, '#e8392f', 7);
  for (const rx of [-45, 45]) { rrect(ctx, rx - 8, -118, 16, 36, 6); fillStroke(ctx, '#555', 5); }
  text(ctx, str, 0, 28, str.length > 2 ? 64 : 84, INK, INK, 0, RUSSIAN, 900);
  if (flip > 0 && flip < 1) { ctx.save(); ctx.translate(0, -46); ctx.scale(1, Math.cos(flip * Math.PI)); rrect(ctx, -90, 0, 180, 146, 6); fillStroke(ctx, '#f2efe8', 6); ctx.restore(); }
  ctx.restore();
}
function stopwatch(ctx, x, y, r, t) { circle(ctx, x, y, r); fillStroke(ctx, '#fff', r * .1); rrect(ctx, x - r * .15, y - r * 1.35, r * .3, r * .3, 4); fillStroke(ctx, '#e8392f', r * .08); const a = t * 8; line(ctx, x, y, x + Math.sin(a) * r * .75, y - Math.cos(a) * r * .75, r * .1, '#e8392f'); circle(ctx, x, y, r * .1); ctx.fillStyle = INK; ctx.fill(); }
function moneyBag(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-30, -100); ctx.quadraticCurveTo(-110, 0, -80, 60); ctx.quadraticCurveTo(0, 90, 80, 60); ctx.quadraticCurveTo(110, 0, 30, -100); ctx.closePath(); fillStroke(ctx, '#c9a35a', 7); rrect(ctx, -40, -112, 80, 22, 8); fillStroke(ctx, '#8a6a30', 6); text(ctx, '₽', 0, 10, 80, '#5a3a10', INK, 0, RUSSIAN, 900); ctx.restore(); }
function picnicTable(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); line(ctx, -200, 0, -160, -110, 12, '#7a4a2a'); line(ctx, 200, 0, 160, -110, 12, '#7a4a2a'); rrect(ctx, -240, -130, 480, 30, 6); fillStroke(ctx, '#b07a45', 6); ctx.restore(); }
function cup(ctx, x, y, s, col = '#fff') { rrect(ctx, x - 18 * s, y - 40 * s, 36 * s, 40 * s, 6); fillStroke(ctx, col, 4 * s); }
function sandwich(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); rrect(ctx, -40, -14, 80, 14, 6); fillStroke(ctx, '#e8b86a', 4); rrect(ctx, -44, -22, 88, 8, 4); fillStroke(ctx, '#7fcf5a', 3); rrect(ctx, -40, -36, 80, 14, 6); fillStroke(ctx, '#e8b86a', 4); ctx.restore(); }
