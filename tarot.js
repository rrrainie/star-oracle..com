const GOLD = "#e3c27a", VIOLET = "#8d6bff", CREAM = "#fff3d6";

// ---------- small drawing helpers (all return SVG text) ----------
const f = (n) => Number(n).toFixed(1);
function starPoly(cx, cy, r1, r2, n, rot) {          // n-pointed star outline
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i + (rot || -Math.PI / 2), r = i % 2 ? r2 : r1;
    pts.push(f(cx + r * Math.cos(a)) + "," + f(cy + r * Math.sin(a)));
  }
  return '<polygon points="' + pts.join(" ") + '" fill="rgba(227,194,122,.18)" stroke="' + GOLD + '" stroke-width="1.4"/>';
}
function rays(cx, cy, r1, r2, n, w) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 / n) * i;
    s += '<line x1="' + f(cx + r1 * Math.cos(a)) + '" y1="' + f(cy + r1 * Math.sin(a)) + '" x2="' + f(cx + r2 * Math.cos(a)) +
         '" y2="' + f(cy + r2 * Math.sin(a)) + '" stroke="' + GOLD + '" stroke-width="' + (w || 1.4) + '" stroke-linecap="round"/>';
  }
  return s;
}
const circle = (cx, cy, r, fill) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (fill || "none") + '" stroke="' + GOLD + '" stroke-width="1.5"/>';
const line = (x1, y1, x2, y2, dash) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + GOLD + '" stroke-width="1.5" stroke-linecap="round"' + (dash ? ' stroke-dasharray="3 4"' : "") + "/>";
const path = (d, fill) => '<path d="' + d + '" fill="' + (fill || "none") + '" stroke="' + GOLD + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>';
const dot = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r || 2) + '" fill="' + CREAM + '"/>';
const tint = "rgba(141,107,255,.22)";
function ringDots(cx, cy, r, n, size) {
  let s = "";
  for (let i = 0; i < n; i++) { const a = (Math.PI * 2 / n) * i; s += dot(f(cx + r * Math.cos(a)), f(cy + r * Math.sin(a)), size || 1.8); }
  return s;
}
const lemniscate = (cx, cy, w) => path("M" + (cx - w) + " " + cy + " C" + (cx - w) + " " + (cy - w * .7) + " " + cx + " " + (cy - w * .7) + " " + cx + " " + cy +
  " C" + cx + " " + (cy + w * .7) + " " + (cx + w) + " " + (cy + w * .7) + " " + (cx + w) + " " + cy +
  " C" + (cx + w) + " " + (cy - w * .7) + " " + cx + " " + (cy - w * .7) + " " + cx + " " + cy +
  " C" + cx + " " + (cy + w * .7) + " " + (cx - w) + " " + (cy + w * .7) + " " + (cx - w) + " " + cy + "Z");

// ---------- the central picture of each card (drawn in a 200 x 340 frame) ----------
const ART = [
  /* 0 The Fool */ () => rays(100, 112, 26, 38, 12) + circle(100, 112, 21, tint) + path("M36 256 L100 208 L164 256 Z", "rgba(227,194,122,.12)") +
    line(100, 208, 100, 172, true) + circle(100, 164, 6, CREAM) + starPoly(60, 190, 8, 3.5, 4) + starPoly(142, 188, 8, 3.5, 4),
  /* I The Magician */ () => lemniscate(100, 100, 34) + line(100, 130, 100, 220) + circle(100, 126, 4, CREAM) +
    circle(56, 244, 9) + path("M80 236 h18 v16 h-18 Z") + path("M118 252 L127 236 L136 252 Z") + path("M150 244 l9 -9 l9 9 l-9 9 Z"),
  /* II The High Priestess */ () => '<rect x="42" y="84" width="22" height="168" fill="' + tint + '" stroke="' + GOLD + '" stroke-width="1.5"/>' +
    '<rect x="136" y="84" width="22" height="168" fill="rgba(255,243,214,.08)" stroke="' + GOLD + '" stroke-width="1.5"/>' +
    path("M100 118 A32 32 0 1 0 100 182 A22 32 0 1 1 100 118", "rgba(255,243,214,.25)") + circle(100, 150, 40) + line(76, 214, 124, 214) + line(84, 224, 116, 224),
  /* III The Empress */ () => circle(100, 128, 28, tint) + line(100, 156, 100, 218) + line(80, 188, 120, 188) + ringDots(100, 150, 66, 18) + starPoly(100, 96, 7, 3, 5),
  /* IV The Emperor */ () => '<rect x="62" y="104" width="76" height="76" fill="' + tint + '" stroke="' + GOLD + '" stroke-width="1.5"/>' +
    path("M100 104 L138 142 L100 180 L62 142 Z") + path("M62 104 C40 84 44 56 72 62") + path("M138 104 C160 84 156 56 128 62") + line(74, 214, 126, 214) + line(82, 226, 118, 226),
  /* V The Hierophant */ () => line(100, 84, 100, 226) + line(82, 106, 118, 106) + line(74, 132, 126, 132) + line(66, 158, 134, 158) +
    circle(58, 224, 7) + line(58, 217, 58, 188) + circle(142, 224, 7) + line(142, 217, 142, 188) + ringDots(100, 130, 50, 10, 1.4),
  /* VI The Lovers */ () => circle(80, 160, 32, tint) + circle(120, 160, 32, "rgba(255,243,214,.10)") + starPoly(100, 96, 14, 6, 8) +
    path("M52 84 C70 60 86 70 100 76 C114 70 130 60 148 84") + dot(100, 160, 3),
  /* VII The Chariot */ () => circle(100, 178, 38, tint) + rays(100, 178, 6, 38, 8) + circle(100, 178, 6, CREAM) +
    starPoly(60, 96, 6, 2.6, 4) + starPoly(80, 88, 6, 2.6, 4) + starPoly(100, 84, 6, 2.6, 4) + starPoly(120, 88, 6, 2.6, 4) + starPoly(140, 96, 6, 2.6, 4) +
    path("M44 128 A14 14 0 1 0 44 156 A9 14 0 1 1 44 128") + path("M156 128 A14 14 0 1 1 156 156 A9 14 0 1 0 156 128"),
  /* VIII Strength */ () => lemniscate(100, 98, 28) + rays(100, 176, 34, 52, 20) + circle(100, 176, 32, tint) + circle(100, 176, 18) + dot(93, 172, 2) + dot(107, 172, 2) + path("M92 186 Q100 192 108 186"),
  /* IX The Hermit */ () => line(142, 84, 142, 252) + path("M62 252 L100 168 L138 252 Z", "rgba(227,194,122,.10)") + circle(100, 156, 10) +
    path("M60 120 l12 -10 h16 l12 10 l-12 10 h-16 Z", tint) + starPoly(80, 120, 9, 4, 6) + rays(80, 120, 20, 30, 12, 1),
  /* X Wheel of Fortune */ () => circle(100, 152, 62) + circle(100, 152, 44, tint) + rays(100, 152, 8, 44, 8) + circle(100, 152, 8, CREAM) + rays(100, 152, 62, 70, 24, 1) +
    circle(48, 90, 5) + circle(152, 90, 5) + circle(48, 214, 5) + circle(152, 214, 5),
  /* XI Justice */ () => line(100, 82, 100, 248) + line(84, 216, 116, 216) + line(46, 118, 154, 118) + circle(100, 118, 5, CREAM) +
    line(46, 118, 36, 168) + line(46, 118, 60, 168) + path("M30 168 Q48 190 66 168 Z", tint) +
    line(154, 118, 140, 168) + line(154, 118, 164, 168) + path("M134 168 Q152 190 170 168 Z", tint),
  /* XII The Hanged Man */ () => line(46, 86, 154, 86) + line(46, 86, 46, 250) + line(154, 86, 154, 250) + line(100, 86, 100, 160) +
    circle(100, 180, 14, tint) + circle(100, 180, 26) + path("M100 120 L78 148 L100 160 L122 148 Z"),
  /* XIII Death */ () => line(40, 232, 160, 232) + path("M64 232 A36 36 0 0 1 136 232 Z", tint) + rays(100, 232, 42, 58, 9, 1.2) +
    path("M58 96 Q128 64 150 134") + line(70, 100, 104, 214) + circle(100, 150, 0.1),
  /* XIV Temperance */ () => path("M52 108 h34 l-7 34 h-20 Z", tint) + path("M114 168 h34 l-7 34 h-20 Z", tint) +
    path("M84 122 C106 142 100 158 124 168", "none") + '<rect x="72" y="206" width="56" height="46" fill="none" stroke="' + GOLD + '" stroke-width="1.5"/>' +
    path("M100 212 L124 246 L76 246 Z") + path("M60 96 C80 70 120 70 140 96"),
  /* XV The Devil */ () => circle(100, 150, 56) + starPoly(100, 150, 44, 17, 5, Math.PI / 2) + circle(100, 150, 4, CREAM) +
    circle(62, 226, 6) + circle(76, 232, 6) + circle(124, 232, 6) + circle(138, 226, 6),
  /* XVI The Tower */ () => '<rect x="78" y="116" width="44" height="124" fill="' + tint + '" stroke="' + GOLD + '" stroke-width="1.5"/>' +
    '<rect x="72" y="100" width="56" height="16" fill="none" stroke="' + GOLD + '" stroke-width="1.5"/>' + path("M152 80 L126 140 L142 140 L108 214") +
    dot(60, 190, 2.5) + dot(52, 214, 2) + dot(150, 224, 2.5) + dot(140, 246, 2),
  /* XVII The Star */ () => starPoly(100, 136, 46, 17, 8) + starPoly(46, 92, 9, 3.5, 4) + starPoly(154, 92, 9, 3.5, 4) + starPoly(38, 150, 8, 3, 4) +
    starPoly(162, 150, 8, 3, 4) + starPoly(56, 206, 8, 3, 4) + starPoly(144, 206, 8, 3, 4) +
    path("M34 244 q16 -12 32 0 t32 0 t32 0 t32 0"),
  /* XVIII The Moon */ () => circle(100, 126, 46) + path("M100 92 A34 34 0 1 0 100 160 A24 34 0 1 1 100 92", "rgba(255,243,214,.22)") +
    '<rect x="42" y="200" width="22" height="52" fill="' + tint + '" stroke="' + GOLD + '" stroke-width="1.5"/>' +
    '<rect x="136" y="200" width="22" height="52" fill="' + tint + '" stroke="' + GOLD + '" stroke-width="1.5"/>' +
    path("M100 252 C90 232 112 224 100 204") + line(84, 80, 80, 66, true) + line(116, 80, 120, 66, true),
  /* XIX The Sun */ () => rays(100, 148, 40, 66, 16, 1.6) + rays(100, 148, 36, 52, 16, 1) + circle(100, 148, 34, "rgba(255,243,214,.28)") + circle(100, 148, 24) +
    dot(92, 144, 2) + dot(108, 144, 2) + path("M90 156 Q100 164 110 156"),
  /* XX Judgement */ () => '<g transform="translate(-14,0)">' + path("M54 112 L152 84 L152 138 Z", tint) + rays(152, 111, 12, 34, 9, 1.1) + path("M46 112 q-10 4 -4 14") +
    path("M50 252 v-22 a14 14 0 0 1 28 0 v22 Z") + path("M86 252 v-22 a14 14 0 0 1 28 0 v22 Z") + path("M122 252 v-22 a14 14 0 0 1 28 0 v22 Z") + "</g>",
  /* XXI The World */ () => (function () {
    let leaves = "";
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 / 24) * i, x = 100 + 52 * Math.cos(a), y = 152 + 72 * Math.sin(a);
      leaves += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="8" ry="3.2" transform="rotate(' + f(a * 180 / Math.PI + 90) + " " + f(x) + " " + f(y) + ')" fill="rgba(227,194,122,.25)" stroke="' + GOLD + '" stroke-width="1"/>';
    }
    return leaves + path("M100 118 L118 152 L100 186 L82 152 Z", tint) + dot(100, 152, 3) +
      circle(40, 88, 5) + circle(160, 88, 5) + circle(40, 216, 5) + circle(160, 216, 5);
  })()
];

// ---------- card data ----------
// EN: card data (name, keywords, meanings, linked sign/planet). To use real images add  image:"images/major_0.jpg"  to a card. 中文:牌的数据;想换真图就给牌加 image 字段
const TAROT = [
  { roman: "0", name: "The Fool", sign: null, planet: "Uranus", keywords: ["beginnings", "trust", "the leap"],
    up: "A new road opens. You are allowed to begin before you feel ready, and to be a beginner again.",
    rev: "Hesitation or recklessness. Look before you leap, but do not let looking become a reason never to go.",
    advice: "Begin before you feel ready." },
  { roman: "I", name: "The Magician", sign: null, planet: "Mercury", keywords: ["will", "skill", "focus"],
    up: "Everything you need is already on the table. Attention and intention turn possibility into action.",
    rev: "Scattered energy, or talent used for show. Gather yourself around one thing.",
    advice: "Use what is already in your hands." },
  { roman: "II", name: "The High Priestess", sign: null, planet: "Moon", keywords: ["intuition", "mystery", "stillness"],
    up: "The answer is not loud. Be quiet enough to hear what you already know.",
    rev: "You are ignoring your inner voice, or hiding something from yourself.",
    advice: "Wait. The quiet part of you already knows." },
  { roman: "III", name: "The Empress", sign: null, planet: "Venus", keywords: ["abundance", "care", "growth"],
    up: "Things grow when they are loved. Tend to your body, your home and your creative work.",
    rev: "Neglect, or giving until nothing is left. Receive something today.",
    advice: "Feed what you want to grow." },
  { roman: "IV", name: "The Emperor", sign: "Aries", planet: "Aries", keywords: ["structure", "authority", "protection"],
    up: "Build the walls that let others feel safe. Order is a form of care.",
    rev: "Rigidity or control. A strong structure still needs doors.",
    advice: "Make a plan and keep your word." },
  { roman: "V", name: "The Hierophant", sign: "Taurus", planet: "Taurus", keywords: ["tradition", "teaching", "belonging"],
    up: "There is wisdom in what has been handed down. A teacher or a ritual can hold you.",
    rev: "Question the rules you never chose. Find your own way to the same truth.",
    advice: "Learn from those who walked here first." },
  { roman: "VI", name: "The Lovers", sign: "Gemini", planet: "Gemini", keywords: ["choice", "union", "values"],
    up: "A choice that shows who you are. Love here means choosing what is true over what is easy.",
    rev: "Mixed signals, or a choice put off. Honesty with yourself comes first.",
    advice: "Choose what matches your values." },
  { roman: "VII", name: "The Chariot", sign: "Cancer", planet: "Cancer", keywords: ["drive", "victory", "direction"],
    up: "Two forces pull you in different ways. Hold the reins and move forward with purpose.",
    rev: "You are being pulled off course. Decide where you are going before you go faster.",
    advice: "Pick a direction and commit to it." },
  { roman: "VIII", name: "Strength", sign: "Leo", planet: "Leo", keywords: ["courage", "patience", "tenderness"],
    up: "Real strength is gentle. You tame the lion by staying calm, not by fighting it.",
    rev: "Doubt, or anger that needs a softer outlet. You are stronger than you feel today.",
    advice: "Be gentle with what frightens you." },
  { roman: "IX", name: "The Hermit", sign: "Virgo", planet: "Virgo", keywords: ["solitude", "search", "inner light"],
    up: "Step back from the noise. You carry a small light, and it is enough for the next few steps.",
    rev: "Isolation that has gone on too long. Let someone see your lantern.",
    advice: "Take time alone, then come back and share it." },
  { roman: "X", name: "Wheel of Fortune", sign: null, planet: "Jupiter", keywords: ["cycles", "luck", "change"],
    up: "The wheel turns. What is low will rise, and what is high will pass. Move with it.",
    rev: "A delay, or a pattern repeating until you learn from it.",
    advice: "Change is coming. Stay light on your feet." },
  { roman: "XI", name: "Justice", sign: "Libra", planet: "Libra", keywords: ["truth", "balance", "consequence"],
    up: "Clear eyes, honest scales. What you have done returns to you, and fairness is possible.",
    rev: "Unfairness, or an unwillingness to look at your own part.",
    advice: "Tell the truth, including to yourself." },
  { roman: "XII", name: "The Hanged Man", sign: null, planet: "Neptune", keywords: ["pause", "surrender", "new view"],
    up: "Hang a while and see the world upside down. Letting go of control shows you something new.",
    rev: "Stalling for its own sake. Ask what you are afraid to give up.",
    advice: "Pause. Look at it from the other side." },
  { roman: "XIII", name: "Death", sign: "Scorpio", planet: "Scorpio", keywords: ["ending", "release", "rebirth"],
    up: "Something is complete. Let it end and make room. This card is about change, not loss.",
    rev: "Clinging to what has already gone. Endings are easier when you stop resisting them.",
    advice: "Let the finished thing finish." },
  { roman: "XIV", name: "Temperance", sign: "Sagittarius", planet: "Sagittarius", keywords: ["balance", "patience", "blending"],
    up: "Mix slowly. A middle path, with patience, makes something better than either extreme.",
    rev: "Excess or impatience. Return to the middle and measure again.",
    advice: "Go slowly and blend opposites." },
  { roman: "XV", name: "The Devil", sign: "Capricorn", planet: "Capricorn", keywords: ["attachment", "habit", "shadow"],
    up: "Look at what holds you. The chains are loose. You are staying by habit, not by force.",
    rev: "A chain is loosening. You are ready to step out of an old pattern.",
    advice: "Name what you are attached to." },
  { roman: "XVI", name: "The Tower", sign: null, planet: "Mars", keywords: ["upheaval", "truth", "clearing"],
    up: "A false structure falls, suddenly. It hurts, and it also frees you from something that could not last.",
    rev: "A disaster avoided, or a collapse you are delaying. Let the weak part go gently.",
    advice: "Let the false thing fall." },
  { roman: "XVII", name: "The Star", sign: "Aquarius", planet: "Aquarius", keywords: ["hope", "healing", "renewal"],
    up: "After the storm, the sky clears. Rest and hope. You are allowed to be soothed.",
    rev: "Hope feels far away. A small thing you love can be a star to steer by.",
    advice: "Rest. Hope is allowed." },
  { roman: "XVIII", name: "The Moon", sign: "Pisces", planet: "Pisces", keywords: ["dreams", "fear", "illusion"],
    up: "Things are not as clear as they seem. Move carefully and trust your instinct over your fear.",
    rev: "Fog is lifting. A fear you carried turns out to be smaller than its shadow.",
    advice: "Trust the dream, but check the path." },
  { roman: "XIX", name: "The Sun", sign: null, planet: "Sun", keywords: ["joy", "clarity", "vitality"],
    up: "Warmth and clear light. Simple happiness is allowed, and you do not have to earn it.",
    rev: "Joy is dimmed, not gone. Step outside and let the light find you.",
    advice: "Let yourself be happy and say so." },
  { roman: "XX", name: "Judgement", sign: null, planet: "Pluto", keywords: ["calling", "reckoning", "awakening"],
    up: "A call you cannot ignore. Forgive the past and answer who you are becoming.",
    rev: "Self-doubt silences the call. You are allowed to begin again.",
    advice: "Answer the call you keep hearing." },
  { roman: "XXI", name: "The World", sign: null, planet: "Saturn", keywords: ["completion", "wholeness", "arrival"],
    up: "A cycle completes. You have arrived, and you are more whole than when you began.",
    rev: "Almost there. One last step remains before the circle closes.",
    advice: "Celebrate. Then take the next door." }
];

// ---------- card faces and backs ----------
// EN: returns SVG (or <img> if card.image exists). 中文:返回牌面SVG;如果有 image 就用图片
function cardFace(card, index) {
  if (card.image) return '<img class="card-image" src="' + card.image + '" alt="' + card.name + '">';
  const id = "g" + index;
  return '<svg viewBox="0 0 200 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + card.name + '">' +
    '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1240"/><stop offset="1" stop-color="#0b0820"/></linearGradient></defs>' +
    '<rect width="200" height="340" rx="12" fill="url(#' + id + ')"/>' +
    '<rect x="8" y="8" width="184" height="324" rx="8" fill="none" stroke="' + GOLD + '" stroke-width="2"/>' +
    '<rect x="15" y="15" width="170" height="310" rx="5" fill="none" stroke="' + GOLD + '" stroke-opacity=".5" stroke-width="1"/>' +
    '<text x="100" y="46" text-anchor="middle" font-family="Georgia,serif" font-size="20" letter-spacing="3" fill="' + GOLD + '">' + card.roman + "</text>" +
    '<g>' + ART[index]() + "</g>" +
    '<text x="100" y="298" text-anchor="middle" font-family="Georgia,serif" font-size="' + (card.name.length > 15 ? 12 : 15) + '" letter-spacing="' + (card.name.length > 15 ? 1 : 2) + '" fill="' + CREAM + '">' + card.name.toUpperCase() + "</text>" +
    '<text x="100" y="316" text-anchor="middle" font-family="Georgia,serif" font-size="8" letter-spacing="2" fill="' + GOLD + '" fill-opacity=".8">' + card.keywords.join(" · ").toUpperCase() + "</text></svg>";
}

// EN: the back design shared by all cards. 中文:所有牌共用的牌背
function cardBack() {
  let stars = "";
  for (let i = 0; i < 16; i++) { const a = (Math.PI * 2 / 16) * i; stars += dot(f(100 + 74 * Math.cos(a)), f(170 + 74 * Math.sin(a)), 1.6); }
  return '<svg viewBox="0 0 200 340" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs><radialGradient id="bk" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#2b1b66"/><stop offset="1" stop-color="#0b0820"/></radialGradient></defs>' +
    '<rect width="200" height="340" rx="12" fill="url(#bk)"/>' +
    '<rect x="8" y="8" width="184" height="324" rx="8" fill="none" stroke="' + GOLD + '" stroke-width="2"/>' +
    '<rect x="15" y="15" width="170" height="310" rx="5" fill="none" stroke="' + GOLD + '" stroke-opacity=".5"/>' +
    '<g transform="translate(0,0)">' + circle(100, 170, 58) + circle(100, 170, 44) + starPoly(100, 170, 50, 22, 12) + stars +
    path("M100 140 A30 30 0 1 0 100 200 A21 30 0 1 1 100 140", "rgba(255,243,214,.35)") + "</g></svg>";
}
