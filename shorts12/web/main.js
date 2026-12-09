// Композитор: 3D-рендер (three.js + bloom) → 2D-холст: переходы, виньетка, зерно, субтитры, плашки глав
import { T, clamp, lerp, rng, easeInOut } from './lib.js';
import { EffectComposer } from './jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './jsm/postprocessing/OutputPass.js';
import { SCENES } from './scenes.js';
import { SHOTS, WORDS, CHAPTERS } from './shots.js';

const W = 1920, H = 1080, FPS = 30;
const glc = document.createElement('canvas');
const R = new T.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setSize(W, H, false); R.setPixelRatio(1);
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
const composer = new EffectComposer(R); composer.setSize(W, H);
const rp = new RenderPass(new T.Scene(), new T.PerspectiveCamera());
const bloom = new UnrealBloomPass(new T.Vector2(W, H), 0.55, 0.5, 0.95);
composer.addPass(rp); composer.addPass(bloom); composer.addPass(new OutputPass());

const out = document.getElementById('c'); out.width = W; out.height = H; const ctx = out.getContext('2d');
const built = {};
function getScene(key) { if (!built[key]) { built[key] = SCENES[key](); built[key].scene.updateMatrixWorld(true); } return built[key]; }

const DUR = SHOTS[SHOTS.length - 1].e;
const TOTAL_FRAMES = Math.round(DUR * FPS);

// зерно
const grains = [];
for (let k = 0; k < 4; k++) { const g = document.createElement('canvas'); g.width = g.height = 256; const gc = g.getContext('2d'); const id = gc.createImageData(256, 256); const r = rng(k + 11); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - .5) * 110; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } gc.putImageData(id, 0, 0); grains.push(g); }

// ---- субтитры: Montserrat 900, ЗАГЛАВНЫЕ, белые/жёлтые, обводка + тень, 1–3 слова, внизу ----
const CHUNKS = (() => {
  const ch = []; let cur = null;
  const clean = x => x.replace(/[.,?!:;«»…"]/g, '');
  WORDS.forEach((w, i) => {
    const prev = WORDS[i - 1];
    const brk = !cur || cur.words.length >= 3 || (cur.text + ' ' + clean(w.w)).length > 18 || /[.,?!:;…—]$/.test(prev ? prev.w : '') || (prev && prev.line !== w.line);
    if (brk) { cur = { words: [w], text: clean(w.w), s: w.s, e: w.e, who: w.who }; ch.push(cur); } else { cur.words.push(w); cur.text += ' ' + clean(w.w); cur.e = w.e; }
  });
  ch.forEach((c, i) => { const n = ch[i + 1]; c.e = n && n.s - c.e < .4 ? n.s : c.e + .2; });
  return ch;
})();
const KEY = /^(\d+|НЕДЕЛЮ|ПЯТЬДЕСЯТ|ГЕРЦ|МИЛЛИОНОВ|ТЫСЯЧ|НАЛИЧНЫЕ|НАСОСЫ|ЧЕТЫРЁХ|ДВУХ|СУТОК|УГАРНЫЙ|НЕЛЬЗЯ|ГИДРОЭЛЕКТРОСТАНЦИИ|ПРОЦЕНТОВ|ДЕВЯНОСТО|ЗВЁЗДЫ|ДОМИНО)/;
function outlined(c, str, x, y, size, fill) {
  c.font = `900 ${size}px Montserrat`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.24; c.strokeStyle = '#000'; c.strokeText(str, x, y); c.fillStyle = fill; c.fillText(str, x, y);
}
function drawCaption(t) {
  const c = CHUNKS.find(c => t >= c.s && t < c.e); if (!c) return;
  const k = clamp((t - c.s) / .12); const sc = k < .5 ? lerp(.8, 1.07, k / .5) : lerp(1.07, 1, (k - .5) / .5);
  const words = c.text.toUpperCase().replace(/[–—]/g, ' ').split(/\s+/).filter(Boolean);
  let size = 78; ctx.font = `900 ${size}px Montserrat`;
  const full = words.join(' '); while (ctx.measureText(full).width > 1500 && size > 44) { size -= 4; ctx.font = `900 ${size}px Montserrat`; }
  ctx.save(); ctx.translate(W / 2, H * 0.86); ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  // слова по одному, ключевые — жёлтые
  const sp = ctx.measureText(' ').width; const widths = words.map(w => ctx.measureText(w).width);
  let x = -(widths.reduce((a, b) => a + b, 0) + sp * (words.length - 1)) / 2;
  words.forEach((w, i) => { outlined(ctx, w, x + widths[i] / 2, 0, size, KEY.test(w) ? '#ffd84a' : '#ffffff'); ctx.shadowColor = 'transparent'; x += widths[i] + sp; });
  ctx.restore();
}
// плашка главы: «ЧАС 4» в углу
function drawClock(t) {
  const ch = [...CHAPTERS].reverse().find(c => t >= c.s); if (!ch || !ch.clock) return;
  const k = clamp((t - ch.s) / 0.4); const a = Math.min(k, clamp((ch.e - t) / 0.4));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(90 + (1 - easeInOut(k)) * -60, 80);
  ctx.font = '900 46px Montserrat'; const tw = ctx.measureText(ch.clock).width;
  ctx.fillStyle = '#141419'; ctx.beginPath(); ctx.roundRect(-14, -36, tw + 90, 72, 18); ctx.fill();
  ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(22, 0, 18, 0, 7); ctx.fill();
  ctx.strokeStyle = '#141419'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(22, -11); ctx.moveTo(22, 0); ctx.lineTo(31, 4); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(ch.clock, 56, 2);
  ctx.restore();
}
// большой титр главы
function drawTitle(t) {
  const ch = CHAPTERS.find(c => t >= c.s && t < c.s + 2.2 && c.title); if (!ch) return;
  const lt = t - ch.s; const a = clamp(lt / 0.25) * clamp((2.2 - lt) / 0.35);
  const sc = 0.92 + easeInOut(clamp(lt / 0.5)) * 0.08;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H * 0.42); ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  outlined(ctx, ch.title.toUpperCase(), 0, 0, 104, '#ffd84a');
  if (ch.sub) { ctx.shadowColor = 'transparent'; outlined(ctx, ch.sub.toUpperCase(), 0, 100, 54, '#ffffff'); }
  ctx.restore();
}

function renderAt(t) {
  let i = SHOTS.findIndex(s => t >= s.s && t < s.e); if (i < 0) i = SHOTS.length - 1;
  const s = SHOTS[i]; const st = getScene(s.scene);
  const lt = t - s.s, k = lt / (s.e - s.s);
  s.fn(st, lt, k, t);
  rp.scene = st.scene; rp.camera = st.camera;
  st.camera.aspect = W / H; st.camera.updateProjectionMatrix();
  bloom.strength = st.bloom ?? 0.55; R.toneMappingExposure = st.exposure ?? 1.0;
  composer.render();
  return { s, lt, i };
}
function frame(f) {
  const t = f / FPS;
  const { s, lt, i } = renderAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.drawImage(glc, 0, 0);
  // переходы: fade из чёрного / в чёрное / вспышка
  const dur = s.e - s.s;
  if (s.fadeIn && lt < s.fadeIn) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - lt / s.fadeIn; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (s.fadeOut && lt > dur - s.fadeOut) { ctx.fillStyle = '#000'; ctx.globalAlpha = (lt - (dur - s.fadeOut)) / s.fadeOut; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (s.flashIn && lt < s.flashIn) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 1 - lt / s.flashIn; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  // грейд: виньетка + зерно
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,5,25,.38)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .06; ctx.fillStyle = ctx.createPattern(grains[f % 4], 'repeat'); ctx.translate((f * 37) % 256, (f * 91) % 256); ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
  drawTitle(t); drawClock(t); drawCaption(t);
}
window.frameJPEG = (f, q = 0.92) => { frame(f); return out.toDataURL('image/jpeg', q); };
window.frameAt = frame;
window.TOTAL_FRAMES = TOTAL_FRAMES; window.DUR = DUR;
window.SHOT_LIST = SHOTS.map(s => [s.s, s.e, s.scene]);
document.fonts.load('900 40px Montserrat').then(() => { frame(0); window.ready = true; });
