// ---------- [S1] Basics 基础 ----------
// EN: shortcuts, state variables, camera object. 中文:常用变量、镜头对象 cam(x,y,z=缩放)
const $ = (id) => document.getElementById(id);
const canvas = $("sky"), ctx = canvas.getContext("2d");
const body = document.body;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let W = 0, H = 0, dpr = 1;
let t = 0;                                    // time in seconds
let state = "sky";
const pointer = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, seen: false };
const par = { x: 0, y: 0 };                   // parallax offset that follows the pointer
const cam = { x: 0.5, y: 0.5, z: 1 };         // camera over the sky (x, y in 0..1, z = zoom)

const user = { chart: null, star: null, place: null, name: "" };   // filled after the birthday form
const INVITE = { nx: 0.62, ny: 0.36 };        // the glowing star that waits for you

// small helpers
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
function rng(seed) { return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

// EN: tween() smoothly changes numbers over time and returns a Promise, so we can 'await' animations. 中文:让数字平滑变化,返回 Promise,可以 await 等动画结束
function tween(obj, props, ms, ease) {        // animate numbers on an object, returns a promise
  const from = {}; Object.keys(props).forEach((k) => { from[k] = obj[k]; });
  const d = reduceMotion ? 1 : ms;
  return new Promise((resolve) => {
    const t0 = performance.now();
    (function step(now) {
      const p = clamp((now - t0) / d, 0, 1), e = (ease || easeInOut)(p);
      Object.keys(props).forEach((k) => { obj[k] = from[k] + (props[k] - from[k]) * e; });
      p < 1 ? requestAnimationFrame(step) : resolve();
    })(t0);
  });
}

// ---------- [S2] The stars 星星 ----------
// EN: 800 stars with random depth; sprites = pre-drawn glow images (fast). 中文:800颗星,每颗有深度;sprite是预先画好的光晕图,提高性能
const STAR_TINTS = ["#ffffff", "#ffe8b0", "#cfe0ff", "#ffd0e0"];
const sprites = STAR_TINTS.map((c) => {      // one soft glow picture per colour, reused for every star
  const s = document.createElement("canvas"); s.width = s.height = 64;
  const g = s.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.12, c); gr.addColorStop(0.4, c + "55"); gr.addColorStop(1, c + "00");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return s;
});

const rand = rng(20261202);
const stars = [];
for (let i = 0; i < 800; i++) {
  stars.push({ nx: rand(), ny: rand(), depth: 0.3 + rand() * 0.7, size: 0.35 + Math.pow(rand(), 3) * 1.6,
               phase: rand() * 6.28, speed: 0.4 + rand() * 1.6, tint: Math.floor(rand() * 4) });
}

// A few special stars. Touch one and it tells you something.
const OMENS = [
  "Patience is also a kind of light.", "What you keep returning to is trying to tell you something.",
  "A small beginning is still a beginning.", "Rest is part of the pattern.",
  "Someone is thinking of you kindly.", "You are allowed to change your mind.",
  "The quiet answer is usually the true one.", "Not every ending is a loss."
];
const omenStars = OMENS.map((text, i) => ({ nx: 0.08 + rand() * 0.84, ny: 0.1 + rand() * 0.55, text, hot: false, burst: 0, phase: i }));

const particles = [];                         // little sparks
const ripples = [];                           // rings from clicks
const shooters = [];                          // shooting stars 流星: random every 6-12s 每6-12秒随机出现
let nextShooter = 3;

function spark(x, y, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = (0.3 + Math.random()) * (speed || 60);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, tint: Math.floor(Math.random() * 2) + 1 });
  }
}

// ---------- [S3] Projection 投影 ----------
// EN: depth makes near stars move more than far ones = parallax. 中文:深度越大移动越多 = 视差效果;改镜头只需改 cam
function proj(nx, ny, depth) {                // depth 1 = near and moves with the camera, smaller = farther away
  const k = 0.7 + 0.3 * depth;
  return { x: (nx - cam.x) * W * cam.z * k + W / 2 + par.x * depth, y: (ny - cam.y) * H * cam.z * k + H / 2 + par.y * depth };
}

// ---------- [S4] Moon today 今日月相 ----------
// EN: real moon phase from astro.js, redrawn every 60s (dynamic behaviour). 中文:用 astro.js 算真实月相,每60秒刷新(动态行为)
function updateMoon() {
  const jd = Astro.julianDay(Date.now());
  const ph = Astro.moonPhase(jd), where = Astro.signOf(Astro.moonLongitude(jd));
  $("moon-text").textContent = ph.name + " in " + where.sign.name;
  drawMoon($("moon-icon").getContext("2d"), 44, 44, 34, ph.elong);
  moonLit = ph.lit;
}
let moonLit = 0.5;

function drawMoon(g, cx, cy, r, elong) {
  g.clearRect(0, 0, 88, 88);
  g.fillStyle = "#1b1636"; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fill();
  const waxing = elong <= 180, e = (waxing ? elong : 360 - elong) * Math.PI / 180;
  const sideSign = waxing ? 1 : -1;
  g.fillStyle = "#f4ead0"; g.beginPath();
  g.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !waxing);            // lit edge
  for (let a = Math.PI / 2; a >= -Math.PI / 2; a -= 0.1) {         // terminator, an ellipse
    g.lineTo(cx + sideSign * r * Math.cos(e) * Math.cos(a), cy + r * Math.sin(a));
  }
  g.closePath(); g.fill();
  g.strokeStyle = "rgba(227,194,122,.5)"; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
}

// ---------- [S5] Constellations 星座图 ----------
// EN: hand-made point/edge lists in unit coordinates; anchor = vertex placed on your star. 中文:手工设计的点和连线;anchor 是放在你的星星上的那个点
const CONSTELLATIONS = [
  { pts: [[-.8,.3],[-.2,0],[.3,-.15],[.75,-.05]], edges: [[0,1],[1,2],[2,3]], anchor: 1 },
  { pts: [[-.8,-.6],[-.35,-.1],[0,0],[.35,-.1],[.85,-.55],[.1,.5],[-.2,.45]], edges: [[0,1],[1,2],[2,3],[3,4],[2,5],[1,6],[6,5]], anchor: 2 },
  { pts: [[-.5,-.8],[-.55,-.1],[-.45,.7],[.3,-.85],[.25,-.1],[.4,.75]], edges: [[0,1],[1,2],[3,4],[4,5],[1,4]], anchor: 1 },
  { pts: [[0,0],[-.6,-.6],[.6,-.5],[-.1,.7]], edges: [[0,1],[0,2],[0,3]], anchor: 0 },
  { pts: [[-.8,.4],[-.5,.1],[-.2,-.1],[-.05,-.5],[.2,-.7],[.45,-.35],[.8,.1],[.35,.3]], edges: [[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[6,7],[7,5]], anchor: 2 },
  { pts: [[-.8,-.5],[-.4,-.2],[0,0],[.4,-.35],[.8,-.1],[.3,.4],[-.1,.7]], edges: [[0,1],[1,2],[2,3],[3,4],[2,5],[5,6]], anchor: 2 },
  { pts: [[0,-.6],[-.7,.1],[.7,.1],[-.5,.7],[.5,.7]], edges: [[0,1],[0,2],[1,3],[2,4],[1,2]], anchor: 0 },
  { pts: [[-.8,-.4],[-.5,-.2],[-.3,0],[-.1,.2],[.2,.35],[.5,.2],[.75,.45],[.6,.75]], edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]], anchor: 3 },
  { pts: [[-.5,.5],[-.2,.1],[.1,-.3],[.4,-.6],[.6,.1],[-.1,-.6],[.1,.5]], edges: [[0,1],[1,2],[2,3],[1,4],[2,5],[1,6]], anchor: 1 },
  { pts: [[-.8,-.3],[-.3,-.6],[.4,-.2],[.8,.3],[.2,.7],[-.4,.4]], edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]], anchor: 2 },
  { pts: [[-.8,-.2],[-.4,-.4],[0,-.1],[.4,-.3],[.8,0],[-.2,.5],[.3,.6]], edges: [[0,1],[1,2],[2,3],[3,4],[2,5],[3,6]], anchor: 2 },
  { pts: [[-.8,-.5],[-.5,-.1],[-.1,0],[.3,.1],[.7,.5],[.8,-.1],[.5,-.5]], edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]], anchor: 3 }
];

const ELEMENT_COLORS = {          // the colour of your star comes from the element of your Sun sign
  Fire: ["#ffd27a", "#ff7a2f"], Earth: ["#eaeaa0", "#6fbf6a"], Air: ["#e8f6ff", "#6fc3ff"], Water: ["#d9c8ff", "#6a62ff"]
};

// ---------- [S6] Ornate star 华丽星星 ----------
// EN: radial glow + 8 spikes + 2 rotating dotted rings. 中文:径向光晕 + 8条光芒 + 2圈旋转虚线环
function drawStar(cx, cy, R, colors, alpha, rotation) {
  const [core, glow] = colors;
  let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 6);
  g.addColorStop(0, core + "ee"); g.addColorStop(0.18, glow + "88"); g.addColorStop(1, glow + "00");
  ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 6, 0, 6.283); ctx.fill();

  for (let i = 0; i < 8; i++) {               // spikes: four long, four short
    const a = rotation + (Math.PI / 4) * i, len = R * (i % 2 ? 3.4 : 7);
    const x2 = cx + Math.cos(a) * len, y2 = cy + Math.sin(a) * len;
    const sg = ctx.createLinearGradient(cx, cy, x2, y2);
    sg.addColorStop(0, core + "ff"); sg.addColorStop(1, core + "00");
    ctx.strokeStyle = sg; ctx.lineWidth = Math.max(1, R * (i % 2 ? 0.12 : 0.2));
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(cx, cy, R * 0.55, 0, 6.283); ctx.fill();
  ctx.strokeStyle = core; ctx.lineWidth = 1;
  ctx.setLineDash([R * 0.3, R * 0.5]);        // two slowly turning dotted rings
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.7, rotation, rotation + 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 2.4, -rotation, -rotation + 6.283); ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

let ringA = 0, ringRot = 0;
function drawZodiacRing(cx, cy, R, alpha) {
  if (alpha <= 0.01 || !user.chart) return;
  const c = user.chart, rot = ringRot;
  const colors = ELEMENT_COLORS[Astro.signOf(c.sun).sign.element];
  const ang = (lon) => (-90 + lon) * Math.PI / 180 + rot;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.strokeStyle = "rgba(227,194,122,.65)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.82, 0, 6.283); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = ang(i * 30);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
    const m = ang(i * 30 + 15);                                // sign symbol in the middle of its sector
    ctx.fillStyle = "#e3c27a"; ctx.font = Math.round(R * 0.1) + "px 'Segoe UI Symbol','Noto Sans Symbols','Apple Symbols',serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(SIGNS[i].glyph + "︎", cx + Math.cos(m) * R * 0.91, cy + Math.sin(m) * R * 0.91);
  }
  // where your Sun, Moon, Rising and Descendant really are
  const marks = [["Sun", c.sun, "#ffd27a"], ["Moon", c.moon, "#e8f0ff"], ["Rising", c.asc, "#ff9ac8"], ["Desc.", c.desc, "#9ad0ff"]];
  marks.forEach((m) => {
    if (m[1] === null) return;
    const a = ang(m[1]), x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    const gl = ctx.createRadialGradient(x, y, 0, x, y, R * 0.12);
    gl.addColorStop(0, m[2]); gl.addColorStop(1, m[2] + "00");
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, R * 0.12, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = m[2]; ctx.font = "11px ui-monospace, Menlo, monospace";
    ctx.fillText(m[0].toUpperCase(), cx + Math.cos(a) * R * 1.13, cy + Math.sin(a) * R * 1.13);
  });
  // the constellation of your Sun sign, with your star as one of its points
  const con = CONSTELLATIONS[Astro.signOf(c.sun).index], s = R * 0.55, an = con.pts[con.anchor];
  const P = (p) => [cx + (p[0] - an[0]) * s, cy + (p[1] - an[1]) * s];
  ctx.strokeStyle = colors[0] + "88"; ctx.lineWidth = 1;
  con.edges.forEach((e) => { const a = P(con.pts[e[0]]), b = P(con.pts[e[1]]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
  con.pts.forEach((p, i) => { if (i === con.anchor) return; const q = P(p); ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.arc(q[0], q[1], 2.6, 0, 6.283); ctx.fill(); });
  ctx.restore();
}

// ---------- [S7] Frame loop 每帧循环 ----------
// EN: runs ~60x/sec: parallax -> nebula -> stars (hover boost) -> constellation lines -> omens -> shooting stars -> your star -> sparks.
// 中文:每秒约60次:视差 > 星云 > 星星(悬停变亮) > 鼠标附近连线 > 签语星 > 流星 > 你的星 > 火花
let bgGradient = null;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bgGradient = ctx.createLinearGradient(0, 0, 0, H);
  bgGradient.addColorStop(0, "#0d0724"); bgGradient.addColorStop(0.6, "#07041a"); bgGradient.addColorStop(1, "#03020b");
}

let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += dt;
  ringRot += dt * 0.02;

  // parallax follows the pointer (weaker once you have zoomed in)
  const pStrength = state === "sky" || state === "portal" ? 36 : 10;
  par.x += ((W / 2 - pointer.x) / W * pStrength - par.x) * Math.min(1, dt * 4);
  par.y += ((H / 2 - pointer.y) / H * pStrength - par.y) * Math.min(1, dt * 4);

  // background and nebula (the moon's brightness today changes how bright the sky glows)
  ctx.fillStyle = bgGradient; ctx.fillRect(0, 0, W, H);
  const glowK = 0.5 + moonLit * 0.9;
  [[0.2, 0.3, "#5a2bd6", 0.16], [0.75, 0.55, "#1f6fd0", 0.1], [0.5, 0.85, "#a02a8a", 0.1]].forEach((b, i) => {
    const bx = (b[0] + Math.sin(t * 0.03 + i) * 0.05) * W - cam.x * 40, by = (b[1] + Math.cos(t * 0.025 + i) * 0.04) * H;
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, Math.max(W, H) * 0.5);
    g.addColorStop(0, b[2] + Math.round(b[3] * glowK * 255).toString(16).padStart(2, "0")); g.addColorStop(1, b[2] + "00");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });

  // stars: they brighten and connect near the pointer
  const near = [];
  const R = 140;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i], p = proj(s.nx, s.ny, s.depth);
    if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue;
    const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
    // EN: boost 0..1 = how close the star is to the pointer; bigger/brighter/warmer. 中文:boost 表示星星离鼠标多近,越近越大越亮越暖
    const boost = pointer.seen && state !== "reading" ? Math.max(0, 1 - d / R) : 0;
    const twinkle = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
    const size = (s.size * (1 + boost * 2.4)) * (3.2 + Math.min(2, cam.z * 0.25));
    ctx.globalAlpha = clamp((0.35 + 0.65 * twinkle) * (0.5 + s.depth * 0.5) + boost * 0.5, 0, 1);
    ctx.drawImage(sprites[boost > 0.3 ? 1 : s.tint], p.x - size, p.y - size, size * 2, size * 2);
    if (boost > 0.22 && near.length < 18) near.push({ x: p.x, y: p.y, b: boost });
  }
  ctx.globalAlpha = 1;

  // EN: connect nearby boosted stars = live constellation. 中文:把鼠标附近变亮的星连成线(实时星座)
  // constellation lines drawn live between the stars near the pointer
  ctx.lineWidth = 1;
  for (let i = 0; i < near.length; i++) {
    const a = near[i]; let linked = 0;
    for (let j = i + 1; j < near.length && linked < 2; j++) {
      const b = near[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 130) { ctx.strokeStyle = "rgba(255,232,176," + (Math.min(a.b, b.b) * 0.55).toFixed(2) + ")"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); linked++; }
    }
  }

  // special stars with omens
  let omenHit = null;
  omenStars.forEach((o) => {
    const p = proj(o.nx, o.ny, 0.9);
    const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
    const hot = d < 26 && (state === "sky" || state === "portal");
    if (hot && !o.hot) { o.burst = 1; spark(p.x, p.y, 22, 90); showOmen(o.text, p.x, p.y); chime(SCALE[Math.floor(Math.random() * 6)], 0.14); }
    o.hot = hot; o.burst = Math.max(0, o.burst - dt * 0.8);
    const pulse = 0.6 + 0.4 * Math.sin(t * 1.6 + o.phase);
    const r = 5 + pulse * 2 + o.burst * 10;
    ctx.globalAlpha = 0.85; ctx.drawImage(sprites[1], p.x - r * 2.4, p.y - r * 2.4, r * 4.8, r * 4.8);
    ctx.strokeStyle = "rgba(255,243,214,.8)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p.x - r * 1.8, p.y); ctx.lineTo(p.x + r * 1.8, p.y); ctx.moveTo(p.x, p.y - r * 1.8); ctx.lineTo(p.x, p.y + r * 1.8); ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // shooting stars
  nextShooter -= dt;
  if (nextShooter <= 0 && !reduceMotion) { nextShooter = 6 + Math.random() * 6; shooters.push({ x: W * (0.4 + Math.random() * 0.6), y: H * Math.random() * 0.4, life: 1 }); }
  for (let i = shooters.length - 1; i >= 0; i--) {
    const s = shooters[i]; s.x -= 620 * dt; s.y += 300 * dt; s.life -= dt * 0.9;
    if (s.life <= 0) { shooters.splice(i, 1); continue; }
    const g = ctx.createLinearGradient(s.x, s.y, s.x + 160, s.y - 78);
    g.addColorStop(0, "rgba(255,255,255," + s.life + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + 160, s.y - 78); ctx.stroke();
  }

  // your star (or the invitation)
  drawYourStar();

  // sparks and click ripples
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; p.life -= dt * 1.1;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.life; const r = 6 * p.life + 2; ctx.drawImage(sprites[p.tint], p.x - r, p.y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]; r.age += dt; if (r.age > 1.2) { ripples.splice(i, 1); continue; }
    ctx.strokeStyle = "rgba(227,194,122," + (1 - r.age / 1.2).toFixed(2) + ")"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.age * 90, 0, 6.283); ctx.stroke();
  }

  // soft light around the pointer
  if (pointer.seen && state !== "reading") {
    const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 110);
    g.addColorStop(0, "rgba(227,194,122,.16)"); g.addColorStop(1, "rgba(227,194,122,0)");
    ctx.fillStyle = g; ctx.fillRect(pointer.x - 110, pointer.y - 110, 220, 220);
  }

  updateDeck(dt);
  requestAnimationFrame(frame);
}

function starScreen() {                       // where the invitation / your star is on screen
  const s = user.star || INVITE;
  return proj(s.nx, s.ny, 1);
}

function drawYourStar() {
  const p = starScreen();
  const zoomProg = clamp((cam.z - 1) / 4.5, 0, 1);
  const colors = user.chart ? ELEMENT_COLORS[Astro.signOf(user.chart.sun).sign.element] : ["#ffe3a0", "#e3a63a"];
  const pulse = 0.5 + 0.5 * Math.sin(t * 2);
  const R = 5 + zoomProg * 26 + pulse * (1 - zoomProg) * 2;
  drawStar(p.x, p.y, R, colors, 1, t * 0.15);
  if (state === "sky" || state === "portal") {
    ctx.fillStyle = "rgba(255,243,214," + (0.55 + pulse * 0.35).toFixed(2) + ")";
    ctx.font = "italic 15px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(user.chart ? "Your star" : "A star is waiting for you", p.x, p.y + R * 3 + 16);
    if (!user.chart) {                         // a ring that breathes
      ctx.strokeStyle = "rgba(255,227,160," + (0.5 - pulse * 0.4).toFixed(2) + ")"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, 18 + pulse * 22, 0, 6.283); ctx.stroke();
    }
  }
  // zodiac ring appears only in the chart state
  ringA += ((state === "chart" ? 1 : state === "deck" ? 0.3 : 0) - ringA) * 0.04;
  drawZodiacRing(p.x, p.y, Math.min(W, H) * (W < 760 ? 0.26 : 0.31) * smooth(zoomProg * 1.1), ringA * smooth((zoomProg - 0.5) * 2));
}

// ---------- [S8] Omens 签语 ----------
let omenTimer = null;
function showOmen(text, x, y) {
  const el = $("omen");
  el.textContent = text; el.style.left = clamp(x, 140, W - 140) + "px"; el.style.top = y + "px"; el.classList.add("on");
  clearTimeout(omenTimer); omenTimer = setTimeout(() => el.classList.remove("on"), 3200);
}

// ---------- [S9] Pointer 鼠标 ----------
window.addEventListener("pointermove", (e) => {
  const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true;
  if (Math.hypot(dx, dy) > 14 && Math.random() < 0.5 && (state === "sky" || state === "portal")) spark(e.clientX, e.clientY, 1, 24);   // a trail of dust
});
window.addEventListener("pointerdown", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true; });

canvas.addEventListener("click", (e) => {      // click on the sky
  if (state !== "sky") return;
  const p = starScreen();
  if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 44) {
    user.chart ? zoomToChart(false) : go("portal");
  } else {
    ripples.push({ x: e.clientX, y: e.clientY, age: 0 }); spark(e.clientX, e.clientY, 10, 70);
  }
});

// ---------- [S10] States 状态机 ----------
// EN: body[data-state] drives CSS panels; go(next) is the only place state changes. 中文:body 的 data-state 控制CSS显示哪个面板;go() 是切换状态的唯一入口
const HINTS = {
  sky: "Move through the sky. Something is waiting.",
  portal: "",
  zoom: "Finding your star…",
  chart: "This is the sky you were born under.",
  deck: "Drag across the cards. Click the one that rises.",
  reading: ""
};

function go(next) {
  state = next;
  body.dataset.state = next;
  $("hint").textContent = HINTS[next];
  const nav = $("nav-btn");
  nav.style.visibility = next === "sky" || next === "chart" || next === "deck" ? "visible" : "hidden";
  nav.textContent = next === "deck" ? "Back" : "Draw a card";
  if (next === "sky") { tween(cam, { x: 0.5, y: 0.5, z: 1 }, 1800); }
  if (next === "portal") { tween(cam, { x: INVITE.nx, y: INVITE.ny, z: 1.8 }, 1600); setTimeout(() => $("birth-date").focus({ preventScroll: true }), 900); }
  if (next === "deck") { shuffleDeck(); }
  if (next === "chart") { revealChart(); }
}

$("nav-btn").addEventListener("click", () => {
  if (state === "deck") { user.chart ? goChart() : go("sky"); }
  else go("deck");
});
$("portal-close").addEventListener("click", () => go("sky"));
$("chart-draw").addEventListener("click", () => go("deck"));
$("chart-sky").addEventListener("click", () => go("sky"));
$("r-sky").addEventListener("click", () => { hideDrawn(); go("sky"); });
$("r-again").addEventListener("click", () => { hideDrawn(); if (drawCount >= 3) { resetDeckSession(); } go("deck"); });
window.addEventListener("keydown", (e) => { if (e.key === "Escape" && (state === "portal")) go("sky"); });

function goChart() { state = "chart"; go("chart"); }

async function zoomToChart(fromForm) {         // fly the camera to your star, then show the chart
  go("zoom");
  const s = user.star;
  await tween(cam, { x: s.nx, y: s.ny, z: 5.5 }, fromForm ? 2600 : 2000);
  go("chart");
}

// ---------- [S11] Birth form + API 生日表单与API ----------
// EN: fetch() Open-Meteo Geocoding (debounce 300ms, AbortController, offline fallback). 中文:输入城市 > fetch 调用API拿经纬度和时区;防抖300ms;失败则用内置城市
const FALLBACK_CITIES = [
  { name: "Toronto, Ontario, Canada", lat: 43.65, lon: -79.38, tz: "America/Toronto" },
  { name: "Vancouver, British Columbia, Canada", lat: 49.28, lon: -123.12, tz: "America/Vancouver" },
  { name: "New York, United States", lat: 40.71, lon: -74.01, tz: "America/New_York" },
  { name: "Los Angeles, United States", lat: 34.05, lon: -118.24, tz: "America/Los_Angeles" },
  { name: "London, United Kingdom", lat: 51.51, lon: -0.13, tz: "Europe/London" },
  { name: "Paris, France", lat: 48.86, lon: 2.35, tz: "Europe/Paris" },
  { name: "Beijing, China", lat: 39.91, lon: 116.4, tz: "Asia/Shanghai" },
  { name: "Shanghai, China", lat: 31.23, lon: 121.47, tz: "Asia/Shanghai" },
  { name: "Hong Kong, China", lat: 22.32, lon: 114.17, tz: "Asia/Hong_Kong" },
  { name: "Tokyo, Japan", lat: 35.68, lon: 139.69, tz: "Asia/Tokyo" },
  { name: "Seoul, South Korea", lat: 37.57, lon: 126.98, tz: "Asia/Seoul" },
  { name: "Sydney, Australia", lat: -33.87, lon: 151.21, tz: "Australia/Sydney" }
];

let cityTimer = null, cityAbort = null, chosenPlace = null;
const cityInput = $("birth-city"), cityList = $("city-list");

async function searchCities(query) {            // Open-Meteo Geocoding API: city name -> latitude, longitude, time zone
  if (cityAbort) cityAbort.abort();
  cityAbort = new AbortController();
  const url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(query) + "&count=5&language=en&format=json";
  const res = await fetch(url, { signal: cityAbort.signal });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const json = await res.json();
  return (json.results || []).map((r) => ({
    name: [r.name, r.admin1, r.country].filter(Boolean).join(", "), lat: r.latitude, lon: r.longitude, tz: r.timezone
  }));
}

function showCities(list) {
  cityList.innerHTML = "";
  list.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = c.name;
    li.addEventListener("pointerdown", (e) => { e.preventDefault(); chosenPlace = c; cityInput.value = c.name; cityList.innerHTML = ""; $("form-note").textContent = ""; });
    cityList.appendChild(li);
  });
}

cityInput.addEventListener("input", () => {
  chosenPlace = null;
  clearTimeout(cityTimer);
  const q = cityInput.value.trim();
  if (q.length < 2) { cityList.innerHTML = ""; return; }
  cityTimer = setTimeout(async () => {
    try {
      const found = await searchCities(q);
      showCities(found);
      $("form-note").textContent = found.length ? "" : "No city found. You can leave it empty.";
    } catch (err) {
      if (err.name === "AbortError") return;
      console.warn("Geocoding unavailable:", err);
      const local = FALLBACK_CITIES.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
      showCities(local);
      $("form-note").textContent = "City search is offline. Showing a short built-in list.";
    }
  }, 300);
});
cityInput.addEventListener("blur", () => setTimeout(() => { cityList.innerHTML = ""; }, 150));
$("no-time").addEventListener("change", (e) => { $("birth-time").disabled = e.target.checked; });

$("birth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const date = $("birth-date").value;
  if (!date) return;
  const [y, mo, d] = date.split("-").map(Number);
  const timeKnown = !$("no-time").checked && !!$("birth-time").value;
  const [h, mi] = timeKnown ? $("birth-time").value.split(":").map(Number) : [12, 0];

  let place = chosenPlace;
  if (!place && cityInput.value.trim().length >= 2) {      // typed a city but did not pick one: use the first match
    try { place = (await searchCities(cityInput.value.trim()))[0] || null; } catch (err) {
      place = FALLBACK_CITIES.find((c) => c.name.toLowerCase().includes(cityInput.value.trim().toLowerCase())) || null;
    }
  }
  user.place = place;
  user.chart = Astro.chart({ y, mo, d, h, mi, timeKnown, place: place ? { lat: place.lat, lon: place.lon, tz: place.tz } : null });

  // Your star sits where your Sun (left to right) and your Moon (top to bottom) meet.
  // EN: star position = Sun longitude (x) + Moon longitude (y), so every birthday lands somewhere different. 中文:星星位置由太阳经度(横)和月亮经度(纵)决定,所以每个生日位置都不同
  const target = { nx: 0.1 + 0.8 * (user.chart.sun / 360), ny: 0.2 + 0.4 * (user.chart.moon / 360) };
  user.star = { nx: INVITE.nx, ny: INVITE.ny };
  go("zoom");
  await tween(cam, { x: 0.5, y: 0.5, z: 1 }, 700);
  await tween(user.star, target, 1500);                    // the waiting star glides to its true place
  zoomToChart(true);
});

// ---------- [S12] Chart panel 星盘面板 ----------
function revealChart() {
  const c = user.chart, list = $("chart-list");
  list.innerHTML = "";
  const rows = [["Sun", c.sun], ["Moon", c.moon], ["Rising", c.asc], ["Descendant", c.desc]];
  rows.forEach((r) => {
    const li = document.createElement("li");
    if (r[1] === null) {
      li.className = "dim";
      li.innerHTML = '<span class="glyph">?</span><div><div class="label">' + r[0] + '</div><div class="sign">Needs time and place</div></div>';
    } else {
      const s = Astro.signOf(r[1]);
      li.innerHTML = '<span class="glyph">' + s.sign.glyph + '︎</span><div><div class="label">' + r[0] + '</div><div class="sign">' +
        s.sign.name + " " + s.degree + '°</div><div class="words">' + s.sign.words + "</div></div>";
    }
    list.appendChild(li);
  });
  Array.from(list.children).forEach((li, i) => setTimeout(() => li.classList.add("in"), 500 + i * 450));
  let note = "Moon on your birthday: " + c.phase.name + ".";
  if (!c.timeKnown) note += " Without a birth time, Moon is placed at noon and may be off by a sign. Rising needs a time.";
  else if (!c.hasPlace) note += " Add a birth city to reveal your Rising and Descendant.";
  $("chart-note").textContent = note;
}

// ---------- [S13] The deck 牌堆 ----------
// EN: each frame, lift = gaussian(distance from pointer to card) -> nearest card rises and glows. 中文:每帧按鼠标到牌的距离算高斯值 lift,最近的牌升起发光(拖动选牌的核心)
const DECK_N = 22;
let deckOrder = [], drawCount = 0, selected = -1, drawing = false;
const cardEls = [];
const deckEl = $("deck");
const backSVG = cardBack();
for (let i = 0; i < DECK_N; i++) {
  const el = document.createElement("div");
  el.className = "card"; el.innerHTML = backSVG;
  el.state = { lift: 0, x: 0, y: 0, rot: 0 };
  deckEl.appendChild(el); cardEls.push(el);
}

function shuffleDeck() {
  if (deckOrder.length !== DECK_N) resetDeckSession();
}
function resetDeckSession() {
  deckOrder = Array.from({ length: DECK_N }, (_, i) => i);
  for (let i = DECK_N - 1; i > 0; i--) {         // Fisher-Yates shuffle, using the browser's secure random numbers
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [deckOrder[i], deckOrder[j]] = [deckOrder[j], deckOrder[i]];
  }
  drawCount = 0;
  cardEls.forEach((c) => c.classList.remove("used"));
}

let activeAmount = 0;
function updateDeck(dt) {
  const cw = clamp(W * 0.085, 62, 118), ch = cw * 1.7;
  const spacing = Math.min(cw * 0.62, (W * 0.92 - cw) / (DECK_N - 1)), mid = (DECK_N - 1) / 2;
  const inDeck = state === "deck" && pointer.y > H * 0.52 && !drawing;
  activeAmount += ((inDeck ? 1 : 0) - activeAmount) * Math.min(1, dt * 6);

  let best = -1, bestLift = 0.35;
  cardEls.forEach((el, i) => {
    const norm = (i - mid) / mid;
    const cx = W / 2 + (i - mid) * spacing;
    const d = Math.abs(pointer.x - cx) / spacing;
    // EN: gaussian falloff = smooth lift. 中文:高斯衰减 = 平滑升起
    const target = inDeck && !el.classList.contains("used") ? Math.exp(-d * d / 2.4) : 0;
    el.state.lift += (target - el.state.lift) * Math.min(1, dt * 10);
    const lift = el.state.lift;
    if (lift > bestLift) { best = i; bestLift = lift; }

    const y = ch * 0.64 + norm * norm * ch * 0.07 - lift * ch * 0.5;       // most of the card hides below the screen
    const rot = norm * 13 * (1 - lift * 0.8);
    el.state.x = cx - W / 2; el.state.y = y; el.state.rot = rot;
    el.style.width = cw + "px"; el.style.height = ch + "px"; el.style.marginLeft = -cw / 2 + "px";
    el.style.transform = "translate(" + (cx - W / 2).toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + rot.toFixed(1) + "deg) scale(" + (1 + lift * 0.14).toFixed(3) + ")";
    el.style.zIndex = lift > 0.05 ? 50 + Math.round(lift * 40) : i;
  });
  if (best !== selected) {
    if (selected >= 0) cardEls[selected].classList.remove("selected");
    if (best >= 0) cardEls[best].classList.add("selected");
    selected = best;
    if (best >= 0) chime(SCALE[best % 6] * 0.5, 0.05);   // soft tick when a card rises 选中牌时轻响
  }
}

function nearestCard(x) {                        // for taps: no hover needed
  let best = -1, bd = 1e9;
  cardEls.forEach((el, i) => { if (el.classList.contains("used")) return; const d = Math.abs(el.state.x + W / 2 - x); if (d < bd) { bd = d; best = i; } });
  return best;
}

deckEl.addEventListener("click", (e) => {
  if (state !== "deck" || drawing) return;
  if (e.clientY < H * 0.52) return;
  const i = selected >= 0 ? selected : nearestCard(e.clientX);
  if (i >= 0) drawCard(i);
});

// ---------- [S14] Draw a card 抽牌 ----------
// EN: FLIP animation (element.animate) card -> centre, CSS blur on canvas, 3D flip via .flipped class. 中文:FLIP动画飞到中央;背景模糊靠CSS;翻面靠 .flipped 类(rotateY)
const SPREAD = ["The past", "The present", "The future"];
async function drawCard(slot) {
  drawing = true;
  const el = cardEls[slot], rect = el.getBoundingClientRect();
  const cardIndex = deckOrder[slot], card = TAROT[cardIndex];
  // EN: ~30% reversed. 中文:约30%概率逆位
  const reversed = crypto.getRandomValues(new Uint32Array(1))[0] % 10 < 3;     // about 3 in 10 are reversed
  drawCount++;
  el.classList.add("used");

  $("drawn-front").innerHTML = cardFace(card, cardIndex);
  $("drawn-front").classList.toggle("reversed", reversed);
  $("drawn-back").innerHTML = backSVG;
  fillReading(card, reversed);

  const wrap = $("drawn-wrap");
  wrap.classList.remove("flipped"); wrap.classList.add("show");
  body.dataset.state = "reading"; state = "reading"; $("hint").textContent = "";
  $("nav-btn").style.visibility = "hidden";

  const target = wrap.getBoundingClientRect();
  const dx = rect.left + rect.width / 2 - (target.left + target.width / 2), dy = rect.top + rect.height / 2 - (target.top + target.height / 2);
  // EN: FLIP = measure start, jump to end, animate from start. 中文:FLIP:量出起点位置,再从起点动画到终点
  const fly = wrap.animate([
    { transform: "translateY(-50%) translate(" + dx + "px," + dy + "px) scale(" + rect.width / target.width + ") rotate(" + el.state.rot + "deg)" },
    { transform: "translateY(-50%) translate(0,0) scale(1) rotate(0deg)" }
  ], { duration: reduceMotion ? 1 : 1000, easing: "cubic-bezier(.2,.8,.2,1)" });
  await fly.finished.catch(() => {});
  chime(523.25, 0.12); chime(783.99, 0.08);
  wrap.classList.add("flipped");                 // flip over to show the face
  drawing = false;
}

function hideDrawn() { $("drawn-wrap").classList.remove("show", "flipped"); }

function fillReading(card, reversed) {
  $("r-spread").textContent = "Card " + drawCount + " of 3 · " + SPREAD[(drawCount - 1) % 3];
  $("r-name").textContent = card.name;
  $("r-orient").textContent = reversed ? "Reversed" : "Upright";
  $("r-keys").textContent = card.keywords.join(" · ");
  $("r-meaning").textContent = reversed ? card.rev : card.up;

  // a line that connects the card to your chart
  let personal = "";
  if (user.chart) {
    const c = user.chart, sun = Astro.signOf(c.sun).sign, moon = Astro.signOf(c.moon).sign;
    const rising = c.asc !== null ? Astro.signOf(c.asc).sign : null;
    if (card.sign === sun.name) personal = "This card belongs to your Sun sign, " + sun.name + ". It is speaking to you directly.";
    else if (card.sign === moon.name) personal = "This card belongs to your Moon sign, " + moon.name + ". It speaks to what you feel before you can say it.";
    else if (rising && card.sign === rising.name) personal = "This card belongs to your Rising sign, " + rising.name + ". It describes how others meet you.";
    else personal = "For a " + sun.name + " Sun and a " + moon.name + " Moon: " + card.advice;
  } else {
    personal = card.advice;
  }
  $("r-personal").textContent = personal;
  $("r-again").textContent = drawCount >= 3 ? "Begin a new reading" : "Draw another";
}


// ---------- [S16] Sound 声音 ----------
// EN: all sound is generated with the Web Audio API (no audio files, no copyright). Off by default because browsers block autoplay; the button turns it on.
// 中文:所有声音都用 Web Audio 实时合成(没有音频文件,无版权问题)。默认关闭(浏览器禁止自动播放),点按钮开启。
let AC = null, master = null, soundOn = false;
function startSound() {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  if (!master) {
    master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
    const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(master);
    // EN: a slow drone: 4 detuned sine oscillators (A minor chord), each wobbling in volume. 中文:慢速铺底音:4个微微失谐的正弦波(A小调和弦),音量缓慢起伏
    [110, 164.81, 220, 261.63].forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
      o.type = "sine"; o.frequency.value = f; o.detune.value = (i - 1.5) * 4;
      g.gain.value = 0.05; lfo.frequency.value = 0.05 + i * 0.03; lg.gain.value = 0.03;
      lfo.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(lp); o.start(); lfo.start();
    });
  }
  AC.resume();
  master.gain.cancelScheduledValues(AC.currentTime); master.gain.linearRampToValueAtTime(0.9, AC.currentTime + 2);
}
function chime(freq, vol) {                      // EN: short bell for hover/omen/draw. 中文:短铃声(签语星、选牌、抽牌时)
  if (!soundOn || !AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), now = AC.currentTime;
  o.type = "sine"; o.frequency.value = freq;
  g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(vol || 0.12, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
  o.connect(g); g.connect(master); o.start(now); o.stop(now + 1.9);
}
const SCALE = [440, 523.25, 587.33, 659.25, 783.99, 880];   // A minor pentatonic 小调五声音阶
$("sound-btn").addEventListener("click", () => {
  soundOn = !soundOn;
  if (soundOn) startSound(); else if (master) master.gain.linearRampToValueAtTime(0, AC.currentTime + 1);
  $("sound-btn").textContent = "Sound: " + (soundOn ? "on" : "off");
  $("sound-btn").setAttribute("aria-pressed", soundOn);
});

// ---------- [S15] Start 启动 ----------
window.addEventListener("resize", resize);
resize();
updateMoon();
setInterval(updateMoon, 60000);               // the moon moves, so the sky is never quite the same
go("sky");
requestAnimationFrame(frame);
