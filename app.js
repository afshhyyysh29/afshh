(() => {
const CFG = {
  photo: 'assets/photos/25.jpg',
  width: 1000,        // art width in layout units
  font: 6.6,          // text size (smaller = more detail)
  line: 7,            // row spacing
  underlay: 0.2,     // faint photo behind the letters (0 = letters only)
  radius: 0.14,       // highlight circle, fraction of the shorter screen side
  intro: 4500         // opening zoom-out, ms (0 = off)
};
const COLORS = ['#f6da78', '#f48cc4', '#bfa8f5'];
const FAMILY = 'Liebe, "Noto Serif", serif';

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const tip = document.getElementById('tip');
const mk = () => document.createElement('canvas');
const mask = mk(), base = mk(), lit = mk();   // letters / grey portrait / colour highlight
const mx = mask.getContext('2d'), bx = base.getContext('2d'), lx = lit.getContext('2d');

let W, H, DPR, AW = CFG.width, AH, color, gray, words = [], rows = [];
let fit, view = {s: 1, x: 0, y: 0}, ptr = null, glow = 0, dirty = true, intro = null, tint = 0;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const ASSETS = [
  ...Array.from({length: 29}, (_, i) => ({label: String(i + 1), src: `assets/photos/${i + 1}.jpg`})),
  {label: 'cover', src: 'assets/cover.jpg'},
  {label: 'future', src: 'assets/future.jpg'}
];

function loadPhoto(src = CFG.photo) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(placeholder());
    im.src = src;
  });
}
function placeholder() {           // shown until photo.jpg exists
  const c = mk(); c.width = 900; c.height = 1200;
  const g = c.getContext('2d');
  g.fillStyle = '#111'; g.fillRect(0, 0, 900, 1200);
  const gr = g.createLinearGradient(150, 300, 750, 900);
  gr.addColorStop(0, '#ffd9c0'); gr.addColorStop(1, '#d8436b');
  g.fillStyle = gr; g.beginPath();
  g.moveTo(450, 900);
  g.bezierCurveTo(40, 620, 100, 300, 290, 300);
  g.bezierCurveTo(380, 300, 430, 360, 450, 420);
  g.bezierCurveTo(470, 360, 520, 300, 610, 300);
  g.bezierCurveTo(800, 300, 860, 620, 450, 900);
  g.fill();
  return c;
}
function prepare(im) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
  const k = Math.min(1, 1600 / Math.max(w, h));
  color = mk(); color.width = Math.round(w * k); color.height = Math.round(h * k);
  color.getContext('2d').drawImage(im, 0, 0, color.width, color.height);
  gray = mk(); gray.width = color.width; gray.height = color.height;
  const g = gray.getContext('2d'); g.drawImage(color, 0, 0);
  const d = g.getImageData(0, 0, gray.width, gray.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = (.299 * p[i] + .587 * p[i+1] + .114 * p[i+2]) / 255;
    p[i] = p[i+1] = p[i+2] = Math.min(255, 280 * Math.pow(l, .78));
  }
  g.putImageData(d, 0, 0);
  AH = AW * h / w;
}

function layout() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  mx.font = `700 100px ${FAMILY}`;
  const list = window.PHRASES.map(([lang, text]) => ({lang, text, w: mx.measureText(text).width * CFG.font / 100}));
  let bag = [];
  const next = () => {
    if (!bag.length) {
      bag = list.slice();
      for (let i = bag.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    return bag.pop();
  };
  words = []; rows = [];
  for (let y = CFG.line / 2; y < AH + CFG.line; y += CFG.line) {
    const row = [];
    let x = -rnd() * 40;
    while (x < AW) {
      const p = next();
      const o = {lang: p.lang, text: p.text, w: p.w, x, y, c: rnd() * 3 | 0};
      row.push(o); words.push(o);
      x += p.w + CFG.font * .42;
    }
    rows.push(row);
  }
}

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  W = innerWidth; H = innerHeight;
  for (const c of [cv, mask, base, lit]) { c.width = W * DPR; c.height = H * DPR; }
  const contain = Math.min(W / AW, H / AH), cover = Math.max(W / AW, H / AH);
  const s = cover / contain < 1.35 ? cover : contain;
  fit = {s, x: (W - AW * s) / 2, y: (H - AH * s) / 2};
  view = {...fit}; intro = null; tint = 0; dirty = true;
}

function clampView() {
  view.s = clamp(view.s, fit.s, fit.s * 14);
  const ax = (v, size, screen, home) => size <= screen ? (screen - size) / 2
    : view.s <= fit.s * 1.001 ? home : clamp(v, screen - size, 0);
  view.x = ax(view.x, AW * view.s, W, fit.x);
  view.y = ax(view.y, AH * view.s, H, fit.y);
}
function zoomAt(px, py, k) {
  const s = clamp(view.s * k, fit.s, fit.s * 14), r = s / view.s;
  view = {s, x: px - (px - view.x) * r, y: py - (py - view.y) * r};
  clampView(); dirty = true;
}

// Letters are redrawn as vectors for every view, so they stay sharp at any zoom.
function renderBase() {
  const s = view.s * DPR, ox = view.x * DPR, oy = view.y * DPR;
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, mask.width, mask.height);
  mx.setTransform(s, 0, 0, s, ox, oy);
  mx.font = `700 ${CFG.font}px ${FAMILY}`; mx.textBaseline = 'middle'; mx.fillStyle = '#fff';
  const x0 = -view.x / view.s, x1 = x0 + W / view.s, y0 = -view.y / view.s, y1 = y0 + H / view.s;
  const first = Math.max(0, Math.floor(y0 / CFG.line) - 1), last = Math.min(rows.length - 1, Math.ceil(y1 / CFG.line) + 1);
  const seen = [];
  for (let r = first; r <= last; r++)
    for (const w of rows[r]) if (w.x + w.w >= x0 && w.x <= x1) { mx.fillText(w.text, w.x, w.y); seen.push(w); }

  bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'source-over';
  bx.fillStyle = '#000'; bx.fillRect(0, 0, base.width, base.height);
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, lit.width, lit.height);
  lx.drawImage(mask, 0, 0);
  lx.globalCompositeOperation = 'source-in';
  lx.setTransform(s, 0, 0, s, ox, oy); lx.drawImage(gray, 0, 0, AW, AH);
  lx.globalCompositeOperation = 'source-over';
  bx.globalAlpha = CFG.underlay * (1 - tint);
  bx.setTransform(s, 0, 0, s, ox, oy); bx.drawImage(gray, 0, 0, AW, AH);
  bx.setTransform(1, 0, 0, 1, 0, 0);
  bx.globalAlpha = 1 - tint; bx.drawImage(lit, 0, 0);
  if (tint > 0) {                 // coloured lettering of the opening shot
    bx.globalAlpha = tint; bx.setTransform(s, 0, 0, s, ox, oy);
    bx.font = mx.font; bx.textBaseline = 'middle';
    COLORS.forEach((c, i) => { bx.fillStyle = c; for (const w of seen) if (w.c === i) bx.fillText(w.text, w.x, w.y); });
  }
  bx.globalAlpha = 1;
}

function renderLit(px, py, R) {
  const s = view.s * DPR, ox = view.x * DPR, oy = view.y * DPR;
  const cx = px * DPR, cy = py * DPR, r = R * DPR;
  const x = Math.floor(cx - r), y = Math.floor(cy - r), d = Math.ceil(r * 2) + 2;
  lx.save(); lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, lit.width, lit.height);
  lx.beginPath(); lx.rect(x, y, d, d); lx.clip();
  lx.drawImage(mask, 0, 0);
  lx.globalCompositeOperation = 'source-in';
  lx.setTransform(s, 0, 0, s, ox, oy); lx.drawImage(color, 0, 0, AW, AH);
  // warm wash of the real photo behind the letters
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'destination-over'; lx.globalAlpha = .5;
  lx.setTransform(s, 0, 0, s, ox, oy); lx.drawImage(color, 0, 0, AW, AH);
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalAlpha = 1; lx.globalCompositeOperation = 'destination-in';
  const g = lx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, '#000'); g.addColorStop(.55, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  lx.fillStyle = g; lx.fillRect(x, y, d, d);
  lx.restore();
}

function wordAt(px, py) {
  const x = (px - view.x) / view.s, y = (py - view.y) / view.s;
  if (x < 0 || x > AW || y < 0 || y > AH) return null;
  const row = rows[Math.floor(y / CFG.line)];
  return row && row.find(w => x >= w.x && x <= w.x + w.w + CFG.font * .42);
}

function frame(t) {
  if (intro) {
    if (intro.t0 === null) intro.t0 = t;
    const p = clamp((t - intro.t0) / CFG.intro, 0, 1);
    const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const s = intro.s * Math.pow(fit.s / intro.s, e);
    const k = (1 / s - 1 / intro.s) / (1 / fit.s - 1 / intro.s);   // steady focal point
    const cx = AW / 2, cy = AH * .42;
    const fx = cx + ((W / 2 - fit.x) / fit.s - cx) * k, fy = cy + ((H / 2 - fit.y) / fit.s - cy) * k;
    view = {s, x: W / 2 - fx * s, y: H / 2 - fy * s};
    tint = 1 - clamp((e - .4) / .45, 0, 1);
    dirty = true;
    if (p === 1) { intro = null; view = {...fit}; tint = 0; }
  }
  const target = ptr && !intro ? 1 : 0;
  glow += (target - glow) * .18;
  if (dirty) { renderBase(); dirty = false; }
  ctx.globalAlpha = 1; ctx.drawImage(base, 0, 0);
  const at = ptr || frame.last;
  if (at && glow > .01) {
    renderLit(at.x, at.y, Math.max(48, Math.min(W, H) * CFG.radius));
    ctx.globalAlpha = glow; ctx.drawImage(lit, 0, 0);
  }
  if (ptr) frame.last = ptr;
  const w = target && wordAt(ptr.x, ptr.y);
  if (w) {
    tip.firstChild.textContent = w.lang; tip.lastChild.textContent = w.text;
    const tw = tip.offsetWidth, th = tip.offsetHeight, touch = ptr.type === 'touch';
    let x = touch ? ptr.x - tw / 2 : ptr.x + 18, y = touch ? ptr.y - Math.max(48, Math.min(W, H) * CFG.radius) - th : ptr.y + 18;
    if (x + tw > W - 6) x = touch ? W - tw - 6 : ptr.x - tw - 14;
    if (y + th > H - 6) y = ptr.y - th - 14;
    if (y < 6) y = ptr.y + 60;
    tip.style.transform = `translate(${Math.max(6, x)}px,${y}px)`;
  }
  tip.style.opacity = w ? 1 : 0;
  requestAnimationFrame(frame);
}

/* input: mouse hover = highlight, wheel = zoom, drag = move
          touch: one finger = highlight, two = zoom/move, double tap = zoom */
const down = new Map();
let pinch = null, lastTap = 0;
const pos = e => ({x: e.clientX, y: e.clientY, type: e.pointerType});
const skip = () => { if (intro) { intro = null; view = {...fit}; tint = 0; dirty = true; return true; } return false; };

cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  skip();
  down.set(e.pointerId, pos(e));
  ptr = down.size > 1 ? null : pos(e);
  if (down.size === 1) {
    const now = performance.now();
    if (e.pointerType === 'touch' && now - lastTap < 280) {
      if (view.s > fit.s * 1.5) { view = {...fit}; dirty = true; } else zoomAt(e.clientX, e.clientY, 4);
    }
    lastTap = now;
  }
});
cv.addEventListener('pointermove', e => {
  const prev = down.get(e.pointerId), now = pos(e);
  if (down.size === 2 && prev) {
    down.set(e.pointerId, now);
    const [a, b] = [...down.values()];
    const m = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y)};
    if (pinch) { view.x += m.x - pinch.x; view.y += m.y - pinch.y; zoomAt(m.x, m.y, m.d / (pinch.d || 1)); }
    pinch = m; return;
  }
  if (prev) {
    down.set(e.pointerId, now);
    if (e.pointerType === 'mouse') { view.x += now.x - prev.x; view.y += now.y - prev.y; clampView(); dirty = true; }
  }
  ptr = now;
});
const up = e => { down.delete(e.pointerId); pinch = null; if (e.pointerType !== 'mouse') ptr = null; };
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', e => { if (!down.size) ptr = null; });
cv.addEventListener('wheel', e => {
  e.preventDefault(); skip(); ptr = {x: e.clientX, y: e.clientY, type: 'mouse'};
  zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0015)));
}, {passive: false});
cv.addEventListener('dblclick', e => { if (view.s > fit.s * 1.01) { view = {...fit}; dirty = true; } else zoomAt(e.clientX, e.clientY, 4); });
cv.addEventListener('contextmenu', e => e.preventDefault());

let currentSrc = CFG.photo, loadSeq = 0;
const pickerBtn = document.getElementById('pickerBtn');
const pickerLabel = document.getElementById('pickerLabel');
const pickerPanel = document.getElementById('pickerPanel');
const pkGrid = document.getElementById('pkGrid');
const pkCount = document.getElementById('pkCount');

function setPickerOpen(open) {
  pickerPanel.hidden = !open;
  pickerBtn.setAttribute('aria-expanded', String(open));
  if (open) { ptr = null; tip.style.opacity = 0; }
}

function syncPickerUI() {
  const activeItem = ASSETS.find(a => a.src === currentSrc);
  pickerLabel.textContent = activeItem ? activeItem.label : 'photo';
  pkGrid.querySelectorAll('.pk-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.src === currentSrc);
  });
}

async function applyPhoto(src, withIntro = false) {
  const seq = ++loadSeq;
  currentSrc = src;
  syncPickerUI();
  const im = await loadPhoto(src);
  if (seq !== loadSeq) return;
  prepare(im); layout(); resize();
  frame.last = null; ptr = null; glow = 0; tip.style.opacity = 0;
  if (withIntro && CFG.intro && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    intro = {s: Math.max(fit.s, Math.min(W, H * .6) * .15 / CFG.font), t0: null}; tint = 1;
  }
}

function buildPicker() {
  pkCount.textContent = `${ASSETS.length} photos`;
  ASSETS.forEach(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pk-item';
    btn.dataset.src = item.src;
    btn.title = item.label;
    btn.setAttribute('aria-label', `Select photo ${item.label}`);
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.label;
    img.loading = 'lazy';
    img.decoding = 'async';
    const label = document.createElement('span');
    label.textContent = item.label;
    btn.append(img, label);
    btn.onclick = () => {
      setPickerOpen(false);
      if (item.src !== currentSrc) applyPhoto(item.src, false);
    };
    pkGrid.append(btn);
  });
  pickerBtn.onclick = e => {
    e.stopPropagation();
    setPickerOpen(pickerPanel.hidden);
  };
  document.addEventListener('pointerdown', e => {
    if (!pickerPanel.hidden && !pickerPanel.contains(e.target) && !pickerBtn.contains(e.target)) {
      setPickerOpen(false);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !pickerPanel.hidden) setPickerOpen(false);
  });
  syncPickerUI();
}

(async () => {
  const all = window.PHRASES.map(p => p[1]).join('');
  const fonts = Promise.all([...document.fonts].map(f => f.load().catch(() => {})));
  await Promise.all([fonts, document.fonts.load('700 20px Liebe', all).catch(() => {})]);
  buildPicker();
  await applyPhoto(CFG.photo, true);
  addEventListener('resize', resize);
  requestAnimationFrame(frame);
})();
})();
