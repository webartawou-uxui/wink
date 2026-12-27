// ------------------------------------------------------------ greeting: the dotted logo stands on a field of the same dots
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FIELD = (() => {
  // every dot of the logo lies on one isometric grid: column i, row j
  const on = new Map(), tone = { F: 255, B: 176, 5: 94 }; let t = 'F';
  for (const m of LOGO.dots.matchAll(/fill="#(\w)|cx="([\d.]+)" cy="([\d.]+)"/g)) if (m[1]) t = m[1]; else on.set(Math.round((m[2] - 90) / 10.857) + ',' + Math.round((m[3] - 10.78) / 6.27), tone[t]);
  // the two eyes: four columns by four rows each. A narrowed eye keeps one row open
  const eye = new Map();
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { eye.set(`${c - 5},${11 + c + 2 * r}`, [0, r]); eye.set(`${c + 2},${24 + c + 2 * r}`, [1, r]); }
  return { on, eye };
})();
const LID = [0, 2, 3, 1]; // how closed the eye is when this row shuts: top, bottom, then the next one; the third row stays open
let field = null, metFirst = true;
function heroField() {
  if (field) { cancelAnimationFrame(field.raf); clearTimeout(field.timer); field = null; }
  const cv = $('.hero canvas'); if (!cv) return;
  const box = cv.parentElement, W = box.clientWidth, H = box.clientHeight, px = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d');
  cv.width = W * px; cv.height = H * px; g.scale(px, px);
  const k = (H - 48) / 256, dx = 10.857 * k, dy = 6.27 * k, ox = W - 32 - 232 * k + 90 * k - 24.86 * k, oy = 24 + 10.78 * k + (256 - 247) * k / 2;
  // the field starts to the right of the words
  const words = Math.max(...[...box.querySelectorAll('[data-words]')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right; })) - box.getBoundingClientRect().left + 24;
  const dots = [];
  for (let i = -Math.ceil(ox / dx); ox + i * dx < W + 4; i++) for (let j = -Math.ceil(oy / dy); oy + j * dy < H + 4; j++) {
    if ((i + j) % 2) continue; const x = ox + i * dx, y = oy + j * dy, key = i + ',' + j, near = Math.min(1, Math.max(0, (x - words) / 160));
    const e = FIELD.eye.get(key), v = FIELD.on.get(key); if (near || v) dots.push({ x, y, near, e, v: v || (e ? 176 : 0), lit: v ? 1 : 0, s: v ? 1 : 0 });
  }
  const mid = [ox + 3.5 * dx, oy + 18 * dy], f = field = { raf: 0, timer: 0, mouse: null, waves: [], shut: [0, 1], from: [0, 1], at: 0 };
  if (metFirst && !calm.matches) { dots.forEach(d => { d.s = 0; }); f.waves.push({ x: mid[0], y: mid[1], t: performance.now(), first: 1 }); }
  metFirst = false;
  const paint = now => {
    let busy = false; g.clearRect(0, 0, W, H); f.waves = f.waves.filter(w => now - w.t < 1600);
    // both lids move in 240 ms, step by step
    const part = Math.min(1, (now - f.at) / 240), lid = f.shut.map((s, n) => f.from[n] + (s - f.from[n]) * part); if (part < 1) busy = true;
    for (const d of dots) {
      let goal = d.lit, glow = 0;
      if (d.e) goal = d.e[1] !== 2 && lid[d.e[0]] * 3 >= LID[d.e[1]] + (d.e[1] ? 0 : 1) - .01 ? 1 : 0;
      for (const w of f.waves) { const q = Math.hypot(d.x - w.x, d.y - w.y), front = (now - w.t) * .55; if (w.first && q > front) goal = 0; glow = Math.max(glow, (1 - Math.min(1, Math.abs(q - front) / 28)) * (1 - (now - w.t) / 1600)); busy = true; }
      if (f.mouse) glow = Math.max(glow, 1 - Math.hypot(d.x - f.mouse[0], d.y - f.mouse[1]) / 96);
      d.s += (goal - d.s) * .3; if (Math.abs(goal - d.s) > .01) busy = true; else d.s = goal;
      const small = 1.2 * d.near + 2.2 * k * glow * d.near, r = small + (5.7 * k * (1 + .12 * glow) - small) * d.s, c = Math.round(42 + 60 * glow + ((d.v || 0) - 42 - 60 * glow) * d.s);
      if (r > .2) { g.fillStyle = `rgb(${c} ${c} ${c})`; g.beginPath(); g.arc(d.x, d.y, r, 0, 7); g.fill(); }
    }
    f.raf = busy ? requestAnimationFrame(paint) : 0;
  };
  const wake = () => { if (!f.raf) f.raf = requestAnimationFrame(paint); };
  const look = (a, b) => { f.from = f.shut; f.shut = [a, b]; f.at = performance.now(); wake(); };
  // one eye opens, the other one winks, and back
  const wink = () => { if (field !== f || f.on) return; f.on = 1; look(0, 0); setTimeout(() => field === f && look(1, 0), 420); setTimeout(() => field === f && look(0, 0), 1300); setTimeout(() => { if (field === f) { look(0, 1); f.on = 0; } }, 1720); };
  const again = () => { f.timer = setTimeout(() => { if (!document.hidden) wink(); again(); }, 6000); };
  if (calm.matches) { dots.forEach(d => { d.s = d.lit; }); paint(performance.now()); return; }
  box.onpointermove = e => { if (e.pointerType === 'touch') return; const r = box.getBoundingClientRect(); f.mouse = [e.clientX - r.left, e.clientY - r.top]; wake(); };
  box.onpointerleave = () => { f.mouse = null; wake(); };
  box.onclick = e => { if (e.target.closest('button')) return; const r = box.getBoundingClientRect(); f.waves.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }); wink(); wake(); };
  wake(); again();
}
let fieldWait; addEventListener('resize', () => { clearTimeout(fieldWait); fieldWait = setTimeout(heroField, 80); });
document.fonts.ready.then(() => { if (field) { metFirst = true; heroField(); } });
