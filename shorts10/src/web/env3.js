// ---------- 08: dacha porches & frost heave ----------
const TOLIK = { cols: ['#ff8a1e', '#ff8a1e'], hat: 'cap', hatCol: '#e0392f', belt: false };
const SERGA = { cols: ['#3fa35b', '#f6f1e8'], hat: 'straw', belt: false };
const SOIL = '#9a6a42', SOIL_D = '#7a4f30', FROZ = '#a9c8e6', ICE = '#e9f6ff';
const M = 600; // px per metre in cross-sections

// snowy ground / winter tint helpers
function snowfall(ctx, t, a = 1, seed = 1, n = 90) {
  if (a <= 0) return; const R = rng(seed); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { const sp = 80 + R() * 140, x0 = R() * 1400 - 160, y0 = R() * 2200, r = 4 + R() * 8;
    const y = ((y0 + t * sp) % 2200) - 140, x = x0 + Math.sin(t * 1.3 + i) * 30; circle(ctx, x, y, r); ctx.fill(); }
  ctx.restore();
}
function snowCap(ctx, x, y, w, h = 18) { ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.quadraticCurveTo(x + w * .25, y - h, x + w * .5, y - h * .7); ctx.quadraticCurveTo(x + w * .8, y - h * 1.1, x + w + 6, y + 4); ctx.closePath(); fillStroke(ctx, '#fbfdff', 4, 'rgba(90,120,160,.6)'); }

// little house front wall with door and porch (stairs + slab). x = porch centre, base = ground
function porch(ctx, x, base, s, o = {}) {
  const tilt = o.tilt || 0, cr = o.crack || 0, sn = o.snow || 0, lift = o.lift || 0;
  ctx.save(); ctx.translate(x, base); ctx.scale(s, s);
  // wall
  rrect(ctx, -260, -560, 520, 560, 4); fillStroke(ctx, o.wall || '#d99a5b', 7);
  ctx.save(); rrect(ctx, -260, -560, 520, 560, 4); ctx.clip(); ctx.strokeStyle = 'rgba(90,50,20,.3)'; ctx.lineWidth = 4; for (let i = 1; i < 23; i++) { ctx.beginPath(); ctx.moveTo(-260, -560 + i * 25); ctx.lineTo(260, -560 + i * 25); ctx.stroke(); } ctx.fillStyle = 'rgba(60,20,0,.14)'; ctx.fillRect(120, -560, 200, 560); ctx.restore();
  // window
  rrect(ctx, 120, -430, 100, 110, 4); fillStroke(ctx, o.night ? '#ffe9a0' : '#9fd8f2', 6); line(ctx, 170, -430, 170, -320, 5); line(ctx, 120, -375, 220, -375, 5);
  if (sn) snowCap(ctx, 116, -320, 108, 14);
  // door (in wall) — jammed door is skewed
  ctx.save(); ctx.translate(-60, -175); ctx.rotate(-tilt * .6);
  rrect(ctx, -60, -230, 120, 230, 4); fillStroke(ctx, '#8a5530', 6); circle(ctx, 40, -110, 7); ctx.fillStyle = '#e8c04a'; ctx.fill();
  ctx.restore();
  // porch: slab + steps, rotated about the far (wall) corner
  ctx.save(); ctx.translate(-200, -lift); ctx.rotate(-tilt); ctx.translate(200, 0);
  const pc = o.col || '#c9c4b8';
  rrect(ctx, -200, -175, 280, 175, 6); fillStroke(ctx, pc, 7);
  ctx.save(); rrect(ctx, -200, -175, 280, 175, 6); ctx.clip(); concreteTex(ctx, -200, -175, 280, 175, 5); ctx.restore();
  for (let k = 0; k < 3; k++) { rrect(ctx, 80 + k * 0, -175 + k * 58, 70 + k * 60, 58, 4); fillStroke(ctx, pc, 6); }
  if (sn) { snowCap(ctx, -200, -175, 280, 16); for (let k = 0; k < 3; k++) snowCap(ctx, 80, -175 + k * 58, 70 + k * 60, 10); }
  if (cr > 0) { ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = '#2a1a1a'; ctx.lineCap = 'round';
    const L = clamp(cr); ctx.beginPath(); ctx.moveTo(150, -175); ctx.lineTo(150 - 20 * L, -140); ctx.lineTo(160 - 10 * L, -100 * L - 40); ctx.lineTo(140, -175 + 175 * L); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, -175); ctx.lineTo(-20, -175 + 60 * L); ctx.lineTo(-50, -175 + 120 * L); ctx.lineTo(-30, -175 + 170 * L); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  // roof edge
  rrect(ctx, -300, -600, 600, 48, 6); fillStroke(ctx, o.roof || '#c4473a', 7);
  if (sn) snowCap(ctx, -300, -600, 600, 34);
  ctx.restore();
}

// summer/winter yard with two dachas behind a fence
function yard2BG(ctx, t, cam, o = {}) {
  const wn = o.winter || 0;
  applyCam(ctx, cam, .05); drawSky(ctx, wn > .5 ? '#7fa7cf' : '#4fb0ee', wn > .5 ? '#e8eef6' : '#fdf1cf', -500, HZ + 50);
  applyCam(ctx, cam, .08); if (wn < .5) drawSun(ctx, o.sunX || 860, o.sunY || 260, 80, t, 1); else { circle(ctx, 820, 300, 60); ctx.fillStyle = 'rgba(255,255,240,.8)'; ctx.fill(); }
  applyCam(ctx, cam, .14); drawCloud(ctx, 160 + t * 7, 300, 110, 1, wn > .5 ? .85 : 1); drawCloud(ctx, 760 + t * 5, 170, 85, 2); drawCloud(ctx, 1120 + t * 6, 470, 70, 3, .9);
  applyCam(ctx, cam, .22); drawHills(ctx, HZ, wn > .5 ? ['#dfe8f2', '#cfdbe8'] : ['#a9d7a8', '#8cc98a'], 3); haze(ctx, HZ - 40, 300, .5);
  applyCam(ctx, cam, .38); for (let i = 0; i < 12; i++) { const x = -300 + i * 150; if (wn > .5) { pine(ctx, x, HZ + 4, .9 + (i % 3) * .15, '#2f6d4a'); snowCap(ctx, x - 40, HZ - 120 - (i % 3) * 20, 80, 12); } else i % 2 ? pine(ctx, x, HZ + 4, .9 + (i % 3) * .15, '#3f8d58') : tree(ctx, x, HZ + 6, .8 + (i % 3) * .12, i + 2, '#4fa65a'); } haze(ctx, HZ, 120, .35);
  applyCam(ctx, cam, .55); dacha(ctx, -40, HZ + 40, .9); dacha(ctx, 1120, HZ + 40, .9);
  if (wn > .5) { snowCap(ctx, -220, HZ - 155, 360, 30); snowCap(ctx, 940, HZ - 155, 360, 30); }
  applyCam(ctx, cam, .7); fence(ctx, -500, 1700, HZ + 90, 80);
  applyCam(ctx, cam, 1);
  if (wn > .5) { const g = ctx.createLinearGradient(0, HZ + 70, 0, HZ + 1270); g.addColorStop(0, '#f4f8fc'); g.addColorStop(1, '#d6e2ef'); ctx.fillStyle = g; ctx.fillRect(-1500, HZ + 70, 4080, 3000);
    const R = rng(9); ctx.fillStyle = 'rgba(150,175,205,.35)'; for (let i = 0; i < 40; i++) { ellipse(ctx, -200 + R() * 1500, HZ + 120 + Math.pow(R(), 1.4) * 1100, 60 + R() * 90, 10 + R() * 8); ctx.fill(); } }
  else { grassField(ctx, HZ + 70, 5, t); butterfly(ctx, 200 + Math.sin(t * .9) * 120, 1200 + Math.sin(t * 1.7) * 60, t, '#ffd23a'); butterfly(ctx, 880 + Math.sin(t * .7 + 2) * 90, 1150 + Math.cos(t * 1.3) * 50, t + 1, '#ff8ad0'); }
}
function shovel(ctx, x, y, ang, s = 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s); line(ctx, 0, -150, 0, 60, 10, '#a0703f'); line(ctx, -22, -150, 22, -150, 10, '#a0703f'); path(ctx, [[-34, 60], [34, 60], [30, 120], [0, 145], [-30, 120]]); fillStroke(ctx, '#9aa3ad', 6); ctx.restore(); }
function dirtFly(ctx, x, y, t, a = 1) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 7; i++) { const p = (t * 1.6 + i / 7) % 1; circle(ctx, x + (i - 3) * 22 * p + Math.sin(i) * 20, y - Math.sin(p * Math.PI) * 220 + p * 60, 10 + (i % 3) * 4); fillStroke(ctx, SOIL, 3); } ctx.restore(); }
function ruler(ctx, x, y0, y1, lab, col = '#ffd23a') { line(ctx, x, y0, x, y1, 10, col); line(ctx, x - 26, y0, x + 26, y0, 8, col); line(ctx, x - 26, y1, x + 26, y1, 8, col); if (lab) plate(ctx, lab, x, (y0 + y1) / 2, 42, col, INK, 0, 1); }

// soil cross-section. surf = ground surface y. o.frost: frozen depth (px), o.lenses 0..1, o.heave px, o.drops 0..1, o.line: show frost line label
function soilSection(ctx, t, surf, o = {}) {
  const fd = o.frost || 0, hv = o.heave || 0;
  // deep soil
  const g = ctx.createLinearGradient(0, surf, 0, 2000); g.addColorStop(0, SOIL); g.addColorStop(1, '#5a3a22'); ctx.fillStyle = g; ctx.fillRect(-600, surf - hv, 2300, 3000);
  const R = rng(4); for (let i = 0; i < 70; i++) { const xx = -100 + R() * 1300, yy = surf + 20 + R() * 1300; ellipse(ctx, xx, yy, 8 + R() * 16, 6 + R() * 8, R()); ctx.fillStyle = R() < .5 ? 'rgba(60,35,20,.35)' : 'rgba(200,160,110,.25)'; ctx.fill(); }
  // frozen layer
  if (fd > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(-600, surf - hv - 4, 2300, fd + hv + 4); ctx.clip();
    ctx.fillStyle = 'rgba(150,200,250,.78)'; ctx.fillRect(-600, surf - hv - 4, 2300, fd + hv + 8);
    // ice lenses: horizontal white bands near frost front
    const nl = Math.floor((o.lenses || 0) * 6);
    for (let k = 0; k < nl; k++) { const yy = surf - hv + fd - 30 - k * (fd / 7); const th = 10 + (o.lenses || 0) * 14; const R2 = rng(30 + k);
      for (let j = 0; j < 6; j++) { const xx = -80 + j * 220 + R2() * 60; rrect(ctx, xx, yy - th / 2, 150 + R2() * 60, th, th / 2); fillStroke(ctx, ICE, 3, '#6fa6d8'); } }
    ctx.restore();
    ctx.save(); ctx.setLineDash([26, 16]); line(ctx, -600, surf + fd, 1700, surf + fd, 7, '#2f8fe8'); ctx.restore();
  }
  // water drops rising toward the frost front
  if (o.drops > 0) { ctx.save(); ctx.globalAlpha = clamp(o.drops); for (let i = 0; i < 16; i++) { const p = (t * .5 + i / 16) % 1; const xx = 60 + (i * 137) % 960, yy = surf + fd + 420 - p * 400; ctx.beginPath(); ctx.moveTo(xx, yy - 30); ctx.quadraticCurveTo(xx + 22, yy, xx, yy + 17); ctx.quadraticCurveTo(xx - 22, yy, xx, yy - 30); fillStroke(ctx, '#4fb3ff', 3); } ctx.restore(); }
  // surface line + snow on top in winter
  ctx.beginPath(); ctx.moveTo(-600, surf - hv); ctx.lineTo(1700, surf - hv); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  if (o.snow) { rrect(ctx, -600, surf - hv - 40, 2300, 42, 10); fillStroke(ctx, '#fbfdff', 5, 'rgba(90,120,160,.6)'); }
  else { ctx.fillStyle = '#6cc24a'; ctx.fillRect(-600, surf - hv - 26, 2300, 26); line(ctx, -600, surf - hv - 26, 1700, surf - hv - 26, 6); }
}
function footing(ctx, x, top, depth, w = 130, tilt = 0) { ctx.save(); ctx.translate(x, top); ctx.rotate(tilt); rrect(ctx, -w / 2, 0, w, depth, 6); fillStroke(ctx, CONC, 7); ctx.save(); rrect(ctx, -w / 2, 0, w, depth, 6); ctx.clip(); concreteTex(ctx, -w / 2, 0, w, depth, 6); ctx.restore(); ctx.restore(); }
function mug(ctx, x, y, s, t) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); rrect(ctx, -30, -60, 60, 60, 10); fillStroke(ctx, '#e8392f', 5); ctx.beginPath(); ctx.arc(34, -30, 16, -1.3, 1.3); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.globalAlpha = .7; for (let i = 0; i < 3; i++) { const p = (t * .8 + i / 3) % 1; ctx.beginPath(); ctx.moveTo(-14 + i * 14, -70 - p * 60); ctx.quadraticCurveTo(-4 + i * 14 + Math.sin(t * 4 + i) * 10, -90 - p * 60, -14 + i * 14, -110 - p * 60); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke(); } ctx.restore(); }
function level(ctx, x, y, w, ang, bub) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); rrect(ctx, -w / 2, -22, w, 44, 8); fillStroke(ctx, '#f2b52a', 6); rrect(ctx, -60, -12, 120, 24, 12); fillStroke(ctx, '#c8f2a0', 4); circle(ctx, bub, 0, 10); ctx.fillStyle = '#fff'; ctx.fill(); line(ctx, -16, -12, -16, 12, 3); line(ctx, 16, -12, 16, 12, 3); ctx.restore(); }
function insulation(ctx, x0, x1, y, h = 40) { rrect(ctx, x0, y, x1 - x0, h, 6); fillStroke(ctx, '#f4e04a', 6); ctx.save(); rrect(ctx, x0, y, x1 - x0, h, 6); ctx.clip(); for (let xx = x0; xx < x1; xx += 30) line(ctx, xx, y, xx + 20, y + h, 3, 'rgba(160,120,0,.5)'); ctx.restore(); }
