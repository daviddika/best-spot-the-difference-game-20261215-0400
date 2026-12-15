// scenes.js — six hand-painted rooms. Every scene is drawn twice from the
// same painter: once plain (the Original) and once with a chosen set of
// difference ids switched on (the Twin). A difference is therefore never a
// pasted sprite; it is one branch inside the painting itself, so the two
// panels match everywhere except exactly where a branch says otherwise.

export const W = 560;
export const H = 420;

// ---------- tiny canvas vocabulary ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fillRR(c, x, y, w, h, r, color) { c.fillStyle = color; rr(c, x, y, w, h, r); c.fill(); }
function rect(c, x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
function circ(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
function ell(c, x, y, rx, ry, color, rot = 0) {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill();
}
function line(c, x1, y1, x2, y2, color, width = 3) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function poly(c, pts, color) {
  c.fillStyle = color; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
function text(c, str, x, y, size, color, align = 'center', font = 'Georgia, serif') {
  c.fillStyle = color; c.font = `bold ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y);
}
// Deterministic scatter so stars, stones and speckles land identically on
// both panels — only the named differences may move.
function scatter(seed, n, fn) {
  let s = seed >>> 0;
  const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < n; i++) fn(next(), next(), i);
}
function tree(c, x, y, s, dark, light) {
  rect(c, x - 4 * s, y, 8 * s, 34 * s, '#5b3a24');
  poly(c, [[x - 30 * s, y + 6 * s], [x + 30 * s, y + 6 * s], [x, y - 58 * s]], dark);
  poly(c, [[x - 23 * s, y - 22 * s], [x + 23 * s, y - 22 * s], [x, y - 78 * s]], light);
  poly(c, [[x - 15 * s, y - 46 * s], [x + 15 * s, y - 46 * s], [x, y - 94 * s]], dark);
}
function cloud(c, x, y, s, color) {
  ell(c, x, y, 34 * s, 15 * s, color);
  ell(c, x - 24 * s, y + 5 * s, 24 * s, 11 * s, color);
  ell(c, x + 26 * s, y + 5 * s, 26 * s, 12 * s, color);
  ell(c, x + 2 * s, y - 10 * s, 22 * s, 13 * s, color);
}
function bird(c, x, y, s, color) {
  ell(c, x, y, 13 * s, 9 * s, color, -0.25);
  circ(c, x + 11 * s, y - 7 * s, 7 * s, color);
  poly(c, [[x + 17 * s, y - 8 * s], [x + 26 * s, y - 5 * s], [x + 17 * s, y - 3 * s]], '#f4a950');
  circ(c, x + 13 * s, y - 9 * s, 1.8 * s, '#1d1938');
  poly(c, [[x - 11 * s, y - 2 * s], [x - 24 * s, y - 9 * s], [x - 20 * s, y + 3 * s]], color);
  ell(c, x - 1 * s, y - 1 * s, 8 * s, 5 * s, 'rgba(255,255,255,.35)', -0.4);
}
function cat(c, x, y, s, fur, belly) {
  ell(c, x, y, 30 * s, 17 * s, fur);                       // curled body
  circ(c, x - 24 * s, y - 10 * s, 14 * s, fur);            // head
  poly(c, [[x - 36 * s, y - 18 * s], [x - 33 * s, y - 32 * s], [x - 24 * s, y - 21 * s]], fur);
  poly(c, [[x - 20 * s, y - 22 * s], [x - 13 * s, y - 33 * s], [x - 10 * s, y - 19 * s]], fur);
  ell(c, x + 4 * s, y + 4 * s, 18 * s, 10 * s, belly);
  c.strokeStyle = fur; c.lineWidth = 7 * s; c.lineCap = 'round';
  c.beginPath(); c.arc(x + 26 * s, y - 2 * s, 16 * s, -0.6, 1.9); c.stroke();
  line(c, x - 30 * s, y - 9 * s, x - 24 * s, y - 9 * s, '#33302a', 2 * s); // closed eye
  circ(c, x - 37 * s, y - 4 * s, 2.4 * s, '#e58aa5');
}
function flower(c, x, y, s, petal, core = '#ffd166') {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(c, x + Math.cos(a) * 8 * s, y + Math.sin(a) * 8 * s, 7 * s, 5 * s, petal, a);
  }
  circ(c, x, y, 5 * s, core);
}
function lampGlow(c, x, y, r) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, 'rgba(255,224,138,.75)');
  g.addColorStop(1, 'rgba(255,224,138,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}

// ---------- 1 · Cozy Kitchen ----------
function paintKitchen(c, d) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#f7e3c3'], [0.62, '#f2cf9f'], [1, '#d9a86c']]));
  scatter(11, 26, (a, b) => circ(c, a * W, b * 250, 2, 'rgba(180,120,60,.16)'));
  // checked floor
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++)
    rect(c, i * 70, 336 + j * 28, 70, 28, (i + j) % 2 ? '#b9744f' : '#e8c39a');
  rect(c, 0, 330, W, 8, '#8a5a38');
  // window with morning sky
  fillRR(c, 52, 44, 196, 176, 10, '#7c4a2d');
  c.save();
  rr(c, 64, 56, 172, 152, 6); c.clip();
  rect(c, 64, 56, 172, 152, grad(c, 0, 56, 0, 208, [[0, '#aee3f5'], [1, '#fdf3cf']]));
  circ(c, 104, 92, 21, '#ffd166'); circ(c, 104, 92, 30, 'rgba(255,209,102,.28)');
  cloud(c, 176, 84, 0.72, 'rgba(255,255,255,.92)');
  ell(c, 96, 214, 82, 30, '#8fce7a'); ell(c, 210, 218, 70, 26, '#74bd63');
  tree(c, 208, 198, 0.52, '#3e7d4e', '#57a05f');
  if (!d.has('bird')) bird(c, 108, 162, 1.05, '#4a90c4');       // DIFF: bird gone
  c.restore();
  rect(c, 144, 56, 8, 152, '#7c4a2d'); rect(c, 64, 126, 172, 8, '#7c4a2d');
  poly(c, [[52, 44], [92, 44], [76, 150], [52, 168]], '#d96f5a');   // curtains
  poly(c, [[248, 44], [208, 44], [224, 150], [248, 168]], '#d96f5a');
  scatter(7, 9, (a, b) => circ(c, 60 + a * 26, 60 + b * 96, 3, 'rgba(255,255,255,.5)'));
  // wall picture: sun or moon
  fillRR(c, 286, 52, 92, 74, 6, '#6b4429'); rect(c, 294, 60, 76, 58, '#2c3e63');
  if (d.has('picture')) { circ(c, 332, 89, 17, '#f3eedd'); circ(c, 341, 83, 15, '#2c3e63'); }
  else { circ(c, 332, 89, 16, '#ffd166'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(c, 332 + Math.cos(a) * 21, 89 + Math.sin(a) * 21, 332 + Math.cos(a) * 27, 89 + Math.sin(a) * 27, '#f4a950', 3); } }
  // clock
  circ(c, 472, 82, 42, '#6b4429'); circ(c, 472, 82, 35, '#fff8ea');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; circ(c, 472 + Math.sin(a) * 29, 82 - Math.cos(a) * 29, i % 3 ? 1.8 : 3, '#6b4429'); }
  const hands = d.has('clock') ? [4.6, 7] : [10.15, 2];        // DIFF: time changed
  for (const [h, len] of [[hands[0], 19], [hands[1], 27]]) {
    const a = (h / 12) * Math.PI * 2;
    line(c, 472, 82, 472 + Math.sin(a) * len, 82 - Math.cos(a) * len, '#33302a', 4);
  }
  circ(c, 472, 82, 4, '#d96f5a');
  // shelf with jars
  rect(c, 282, 158, 238, 9, '#7c4a2d');
  const jarCols = ['#d96f5a', '#7bd3c9', '#f4a950', '#a8c686', '#e58aa5'];
  jarCols.forEach((col, i) => {
    const x = 300 + i * 44;
    fillRR(c, x, 122, 30, 36, 6, col); rect(c, x + 3, 114, 24, 9, '#5b3a24');
    ell(c, x + 10, 134, 4, 10, 'rgba(255,255,255,.45)');
  });
  // hanging pans
  line(c, 410, 176, 410, 196, '#5b3a24', 3); circ(c, 410, 216, 21, '#8d99ae'); circ(c, 410, 216, 15, '#6c7a8d');
  line(c, 462, 176, 462, 192, '#5b3a24', 3); circ(c, 462, 208, 17, '#c97b4a'); circ(c, 462, 208, 11, '#a85f33');
  // towel: three stripes or one
  fillRR(c, 506, 182, 38, 74, 5, '#fdf6e3');
  const stripes = d.has('towel') ? 1 : 3;                      // DIFF: stripes
  for (let i = 0; i < stripes; i++) rect(c, 506, 196 + i * 20, 38, 7, '#4a90c4');
  // counter + cabinets
  rect(c, 30, 268, 500, 16, '#8a5a38'); rect(c, 30, 284, 500, 52, '#5f7f5a');
  for (let i = 0; i < 5; i++) {
    fillRR(c, 44 + i * 98, 292, 82, 36, 6, '#6d9167');
    circ(c, 85 + i * 98, 310, 4, '#ffd166');
  }
  // kettle + steam
  ell(c, 108, 250, 30, 20, '#9fb4c7'); fillRR(c, 88, 226, 40, 14, 6, '#7e97ad');
  poly(c, [[132, 240], [154, 228], [136, 254]], '#7e97ad');
  c.strokeStyle = '#5b3a24'; c.lineWidth = 5;
  c.beginPath(); c.arc(108, 238, 24, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(152, 222); c.bezierCurveTo(146, 212, 158, 208, 154, 198); c.stroke();
  // fruit bowl: extra orange appears
  ell(c, 206, 262, 46, 15, '#b5542f'); ell(c, 206, 256, 46, 12, '#d96f5a');
  circ(c, 182, 244, 14, '#e23e3e'); circ(c, 208, 238, 14, '#f4a950'); circ(c, 232, 245, 13, '#a8c686');
  if (d.has('orange')) circ(c, 206, 222, 13, '#f08c2e');       // DIFF: extra orange
  line(c, 182, 232, 186, 222, '#5b3a24', 3); ell(c, 192, 224, 7, 4, '#57a05f', -0.5);
  // mug: red or teal
  const mug = d.has('mug') ? '#2e8f86' : '#d64545';            // DIFF: mug colour
  fillRR(c, 292, 232, 38, 36, 7, mug);
  c.strokeStyle = mug; c.lineWidth = 6;
  c.beginPath(); c.arc(336, 250, 11, -1.2, 1.2); c.stroke();
  ell(c, 311, 234, 17, 5, '#6b4429');
  flower(c, 311, 252, 0.75, 'rgba(255,255,255,.85)');
  // toaster + bread
  fillRR(c, 366, 236, 56, 32, 9, '#c7d3de'); rect(c, 376, 230, 36, 7, '#5b3a24');
  fillRR(c, 380, 208, 28, 26, 10, '#eec27f'); circ(c, 446, 250, 5, '#d64545');
  // plant: bloom or none
  poly(c, [[466, 268], [506, 268], [498, 232], [474, 232]], '#c97b4a');
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42;
    ell(c, 486 + Math.cos(a) * 24, 228 + Math.sin(a) * 24, 16, 7, i % 2 ? '#57a05f' : '#3e7d4e', a);
  }
  if (!d.has('bloom')) flower(c, 486, 196, 1.15, '#e58aa5');   // DIFF: bloom gone
  // rug + sleeping cat: orange or grey
  ell(c, 300, 386, 190, 27, '#a84e5e'); ell(c, 300, 386, 158, 20, '#c96a7a'); ell(c, 300, 386, 118, 14, '#a84e5e');
  cat(c, 408, 376, 1.15, d.has('cat') ? '#9aa3ad' : '#ef9b4d', '#fff3df'); // DIFF: cat colour
  // chair + cushion, tucked to the left so the kettle stays in view
  rect(c, 44, 300, 12, 84, '#6b4429'); rect(c, 104, 300, 12, 84, '#6b4429');
  fillRR(c, 34, 282, 92, 22, 9, '#4a90c4'); rect(c, 44, 238, 12, 48, '#6b4429'); rect(c, 104, 238, 12, 48, '#6b4429');
  rect(c, 44, 246, 72, 10, '#7c4a2d');
}

// ---------- 2 · Harbor at Dusk ----------
function paintHarbor(c, d) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 270, [[0, '#2c2a5e'], [0.55, '#7a4a7e'], [1, '#f2996b']]));
  scatter(23, 60, (a, b) => circ(c, a * W, b * 150, 1.6, 'rgba(255,255,255,.8)'));
  circ(c, 452, 74, 26, '#f7ead1'); circ(c, 452, 74, 40, 'rgba(247,234,209,.18)');
  if (d.has('moonbite')) circ(c, 466, 64, 22, '#3a3568');     // DIFF: crescent moon
  cloud(c, 130, 66, 1, 'rgba(70,54,110,.85)');
  cloud(c, 330, 104, 0.8, 'rgba(120,74,116,.8)');
  // distant headland + lighthouse
  poly(c, [[0, 252], [150, 196], [252, 252]], '#3d3468');
  const lhX = 118;
  poly(c, [[lhX - 17, 214], [lhX + 17, 214], [lhX + 11, 118], [lhX - 11, 118]], '#f3eedd');
  const bands = d.has('lighthouse') ? ['#2e8f86', '#f3eedd', '#2e8f86'] : ['#d64545', '#f3eedd', '#d64545'];
  bands.forEach((col, i) => { if (col !== '#f3eedd') poly(c, [[lhX - 15 + i * 2, 196 - i * 28], [lhX + 15 - i * 2, 196 - i * 28], [lhX + 13 - i * 2, 176 - i * 28], [lhX - 13 + i * 2, 176 - i * 28]], col); });
  fillRR(c, lhX - 14, 100, 28, 20, 4, '#33302a');
  circ(c, lhX, 110, 7, '#ffe08a'); lampGlow(c, lhX, 110, 52);
  poly(c, [[lhX + 8, 104], [lhX + 150, 78], [lhX + 150, 128], [lhX + 8, 118]], 'rgba(255,224,138,.16)');
  poly(c, [[lhX - 16, 100], [lhX + 16, 100], [lhX, 82]], '#33302a');
  // sea
  rect(c, 0, 252, W, 168, grad(c, 0, 252, 0, H, [[0, '#e8836b'], [0.25, '#5e5a9e'], [1, '#232252']]));
  scatter(31, 46, (a, b) => line(c, a * W, 262 + b * 140, a * W + 22 + b * 26, 262 + b * 140, 'rgba(255,214,170,.5)', 2.5));
  scatter(37, 30, (a, b) => line(c, 410 + a * 90, 258 + b * 150, 428 + a * 90, 258 + b * 150, 'rgba(247,234,209,.65)', 3));
  // big boat
  const bx = 330, by = 292;
  line(c, bx, by - 118, bx, by, '#4a3220', 6);
  const sail = d.has('sail') ? '#7bd3c9' : '#f7ead1';          // DIFF: sail colour
  poly(c, [[bx + 6, by - 112], [bx + 6, by - 8], [bx + 76, by - 8]], sail);
  poly(c, [[bx - 6, by - 100], [bx - 6, by - 8], [bx - 58, by - 8]], '#e8dcc0');
  if (d.has('flag')) poly(c, [[bx, by - 118], [bx + 30, by - 110], [bx, by - 100]], '#ffd166');
  else poly(c, [[bx, by - 118], [bx + 30, by - 110], [bx, by - 100]], '#d64545'); // DIFF: flag colour
  poly(c, [[bx - 84, by], [bx + 92, by], [bx + 62, by + 34], [bx - 52, by + 34]], '#7c4a2d');
  rect(c, bx - 84, by - 8, 176, 10, '#96603a');
  for (let i = 0; i < 4; i++) circ(c, bx - 40 + i * 30, by + 16, 6, '#ffe08a');
  ell(c, bx + 4, by + 44, 92, 9, 'rgba(20,18,54,.45)');
  // small boat
  poly(c, [[150, 338], [228, 338], [208, 360], [168, 360]], '#2e6f6a');
  line(c, 190, 338, 190, 292, '#4a3220', 4);
  poly(c, [[194, 296], [194, 334], [222, 334]], '#f4a950');
  // gulls: one extra
  const gulls = d.has('gull') ? 4 : 3;                         // DIFF: extra gull
  [[210, 84], [258, 58], [306, 92], [356, 64]].slice(0, gulls).forEach(([x, y]) => {
    c.strokeStyle = '#f3eedd'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.arc(x - 9, y, 9, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
    c.beginPath(); c.arc(x + 9, y, 9, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
  });
  // buoy: striped or plain, lit or dark
  poly(c, [[486, 356], [516, 356], [506, 322], [496, 322]], d.has('buoy') ? '#f4a950' : '#d64545');
  rect(c, 491, 338, 20, 7, '#f3eedd');
  circ(c, 501, 316, 6, d.has('buoy') ? '#5b3a24' : '#ffe08a');
  if (!d.has('buoy')) lampGlow(c, 501, 316, 30);               // DIFF: buoy colour+light
  ell(c, 501, 362, 30, 6, 'rgba(20,18,54,.5)');
  // pier + crates + lantern
  rect(c, 0, 372, 210, 14, '#5b3a24');
  for (let i = 0; i < 5; i++) rect(c, 14 + i * 44, 386, 10, 34, '#4a3220');
  fillRR(c, 26, 334, 42, 38, 4, '#96603a'); line(c, 26, 334, 68, 372, '#7c4a2d', 4); line(c, 68, 334, 26, 372, '#7c4a2d', 4);
  fillRR(c, 74, 344, 34, 28, 4, '#b07a45');
  line(c, 150, 372, 150, 316, '#33302a', 5);
  fillRR(c, 138, 292, 24, 26, 5, '#33302a');
  circ(c, 150, 305, 8, d.has('lantern') ? '#4a4a55' : '#ffe08a'); // DIFF: lantern out
  if (!d.has('lantern')) lampGlow(c, 150, 305, 44);
  // rope coil on pier: two loops or three
  const loops = d.has('rope') ? 3 : 2;                         // DIFF: rope loops
  for (let i = 0; i < loops; i++) {
    c.strokeStyle = '#c9a86a'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(196, 364 - i * 7, 20 - i * 4, 7, 0, 0, Math.PI * 2); c.stroke();
  }
}

// ---------- 3 · Forest Camp ----------
function paintCamp(c, d) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#16264a'], [0.5, '#274b63'], [1, '#2e5d4b']]));
  scatter(41, 80, (a, b) => circ(c, a * W, b * 190, 1.5, 'rgba(255,255,255,.85)'));
  circ(c, 82, 64, 27, '#f7ead1'); circ(c, 82, 64, 42, 'rgba(247,234,209,.16)');
  if (d.has('moon')) circ(c, 68, 56, 24, '#1b2c52');           // DIFF: crescent
  // far treeline
  for (let i = 0; i < 9; i++) tree(c, 26 + i * 64, 238, 1.05, '#1d3d33', '#26503f');
  rect(c, 0, 268, W, 152, grad(c, 0, 268, 0, H, [[0, '#2e5d4b'], [1, '#1d3d33']]));
  ell(c, 280, 392, 270, 42, '#35684f');
  scatter(43, 40, (a, b) => line(c, a * W, 300 + b * 105, a * W + 4, 292 + b * 105, 'rgba(140,220,160,.5)', 2));
  // side pines
  tree(c, 44, 330, 1.7, '#17382c', '#1f4a38');
  tree(c, 522, 336, 1.85, '#17382c', '#1f4a38');
  tree(c, 478, 300, 1.25, '#1d4536', '#26503f');
  // owl on branch: present or gone
  line(c, 470, 168, 540, 150, '#4a3220', 7);
  if (!d.has('owl')) {                                         // DIFF: owl gone
    ell(c, 508, 138, 17, 21, '#96603a'); circ(c, 508, 120, 14, '#b07a45');
    circ(c, 502, 119, 6, '#fff8ea'); circ(c, 514, 119, 6, '#fff8ea');
    circ(c, 502, 119, 3, '#1d1938'); circ(c, 514, 119, 3, '#1d1938');
    poly(c, [[504, 126], [512, 126], [508, 132]], '#f4a950');
    ell(c, 508, 146, 10, 12, '#e8dcc0');
  }
  // tent: orange or teal trim
  const trim = d.has('tent') ? '#2e8f86' : '#ef8354';          // DIFF: tent colour
  poly(c, [[96, 356], [196, 226], [296, 356]], '#e8b04b');
  poly(c, [[196, 226], [296, 356], [196, 356]], '#d99a35');
  poly(c, [[196, 268], [238, 356], [154, 356]], '#5b3a24');
  poly(c, [[196, 268], [238, 356], [196, 356]], trim);
  line(c, 96, 356, 196, 226, trim, 7); line(c, 296, 356, 196, 226, trim, 7);
  line(c, 196, 226, 196, 200, '#4a3220', 4);
  poly(c, [[196, 200], [228, 208], [196, 218]], trim);
  line(c, 96, 356, 64, 378, '#c9c2a8', 2.5); line(c, 296, 356, 328, 378, '#c9c2a8', 2.5);
  // backpack
  fillRR(c, 316, 318, 40, 48, 13, '#7a4a7e'); fillRR(c, 326, 338, 20, 20, 6, '#96689e');
  fillRR(c, 324, 306, 24, 16, 7, '#5e3866');
  // campfire: big flame or small
  ell(c, 428, 380, 58, 14, '#3a2c20');
  for (let i = 0; i < 7; i++) ell(c, 382 + i * 16, 376 + (i % 2) * 7, 11, 8, '#7d8590');
  line(c, 398, 372, 452, 358, '#5b3a24', 9); line(c, 452, 372, 398, 358, '#6b4429', 9);
  const fh = d.has('fire') ? 0.55 : 1;                         // DIFF: flame height
  lampGlow(c, 425, 348, 78 * fh + 22);
  poly(c, [[398, 366], [425, 366 - 66 * fh], [452, 366]], '#ef6f3c');
  poly(c, [[410, 366], [425, 366 - 46 * fh], [440, 366]], '#f4a950');
  poly(c, [[417, 366], [425, 366 - 28 * fh], [433, 366]], '#ffe08a');
  scatter(47, 12, (a, b) => circ(c, 408 + a * 36, 340 - b * 66 * fh, 2.2, 'rgba(255,190,90,.9)'));
  // log bench + mug
  fillRR(c, 330, 384, 120, 20, 10, '#6b4429'); circ(c, 338, 394, 9, '#c9a86a'); circ(c, 442, 394, 9, '#c9a86a');
  fillRR(c, 356, 362, 20, 20, 4, '#d64545');
  // lantern on stump: lit or dark
  fillRR(c, 96, 378, 44, 30, 5, '#6b4429'); ell(c, 118, 378, 22, 7, '#c9a86a');
  fillRR(c, 104, 338, 28, 36, 6, '#33302a');
  circ(c, 118, 356, 10, d.has('lantern') ? '#4a4a55' : '#ffe08a'); // DIFF: lantern out
  if (!d.has('lantern')) lampGlow(c, 118, 356, 52);
  // mushrooms: three or five
  const shrooms = d.has('shrooms') ? 5 : 3;                    // DIFF: mushroom count
  [[238, 398], [262, 406], [216, 408], [286, 400], [196, 400]].slice(0, shrooms).forEach(([x, y]) => {
    rect(c, x - 4, y - 12, 8, 12, '#f3eedd');
    c.fillStyle = '#d64545'; c.beginPath(); c.arc(x, y - 12, 13, Math.PI, 0); c.fill();
    circ(c, x - 5, y - 17, 2.6, '#fff'); circ(c, x + 5, y - 20, 2.2, '#fff');
  });
  // fireflies: many or none
  if (!d.has('fireflies')) scatter(53, 16, (a, b) => { circ(c, 60 + a * 440, 220 + b * 140, 3, 'rgba(255,240,150,.95)'); circ(c, 60 + a * 440, 220 + b * 140, 7, 'rgba(255,240,150,.22)'); }); // DIFF: fireflies gone
  flower(c, 160, 404, 0.8, '#e58aa5'); flower(c, 492, 402, 0.8, '#a8c8ec');
}

// ---------- 4 · City Street ----------
function paintCity(c, d) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 300, [[0, '#8ec9e8'], [1, '#fdeecb']]));
  circ(c, 504, 58, 25, '#ffd166'); circ(c, 504, 58, 38, 'rgba(255,209,102,.25)');
  cloud(c, 110, 58, 0.95, 'rgba(255,255,255,.95)');
  cloud(c, 330, 44, 0.7, 'rgba(255,255,255,.9)');
  // buildings
  const blocks = [
    [0, 108, 118, 222, '#e8a598'], [118, 76, 104, 254, '#a8c8ec'],
    [222, 128, 96, 202, '#f2cf9f'], [318, 64, 110, 266, '#b5d3ae'], [428, 116, 132, 214, '#e5b8d4'],
  ];
  blocks.forEach(([x, y, w, h, col], bi) => {
    rect(c, x, y, w, h, col); rect(c, x, y, w, 10, 'rgba(0,0,0,.14)');
    for (let r = 0; r < Math.floor((h - 40) / 44); r++)
      for (let colI = 0; colI < Math.floor((w - 18) / 34); colI++) {
        const wx = x + 14 + colI * 34, wy = y + 24 + r * 44;
        const lit = (r * 3 + colI + bi) % 4 === 0;
        fillRR(c, wx, wy, 22, 30, 3, lit ? '#ffe9a8' : '#4a6b8a');
        line(c, wx + 11, wy, wx + 11, wy + 30, 'rgba(255,255,255,.55)', 2);
      }
  });
  // clock tower window on tall block: hands change
  circ(c, 373, 104, 21, '#fff8ea'); c.strokeStyle = '#5b3a24'; c.lineWidth = 4;
  c.beginPath(); c.arc(373, 104, 21, 0, Math.PI * 2); c.stroke();
  const th = d.has('towerclock') ? [7.5, 6] : [12, 3];         // DIFF: tower time
  line(c, 373, 104, 373 + Math.sin(th[0] / 12 * Math.PI * 2) * 11, 104 - Math.cos(th[0] / 12 * Math.PI * 2) * 11, '#33302a', 3.5);
  line(c, 373, 104, 373 + Math.sin(th[1] / 12 * Math.PI * 2) * 16, 104 - Math.cos(th[1] / 12 * Math.PI * 2) * 16, '#33302a', 3);
  // cat in a window: present or gone
  if (!d.has('windowcat')) cat(c, 176, 196, 0.62, '#4a4a55', '#d8d2ba'); // DIFF: window cat
  // shopfront + awning stripes
  rect(c, 222, 252, 206, 78, '#7c4a2d');
  rect(c, 238, 282, 112, 48, '#bfe6f2'); line(c, 294, 282, 294, 330, '#7c4a2d', 5);
  fillRR(c, 366, 276, 48, 54, 5, '#4a6b8a'); circ(c, 404, 304, 3.5, '#ffd166');
  const awn = d.has('awning') ? '#2e8f86' : '#d64545';         // DIFF: awning colour
  for (let i = 0; i < 7; i++) poly(c, [[222 + i * 30, 252], [252 + i * 30, 252], [246 + i * 30, 276], [216 + i * 30, 276]], i % 2 ? '#fdf6e3' : awn);
  text(c, d.has('sign') ? 'TEA & TOYS' : 'TEA & TALES', 325, 240, 17, '#5b3a24'); // DIFF: sign words
  // poster: star or heart
  fillRR(c, 140, 252, 52, 70, 4, '#fdf6e3'); rect(c, 146, 258, 40, 40, '#2c3e63');
  if (d.has('poster')) {                                       // DIFF: poster art
    ell(c, 159, 274, 8, 8, '#e58aa5'); ell(c, 173, 274, 8, 8, '#e58aa5');
    poly(c, [[152, 278], [180, 278], [166, 294]], '#e58aa5');
  } else {
    c.fillStyle = '#ffd166'; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 8 : 17;
      const px = 166 + Math.cos(a) * r, py = 278 + Math.sin(a) * r;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
  }
  rect(c, 150, 306, 32, 5, '#9a9478'); rect(c, 154, 315, 24, 5, '#c9c2a8');
  // street
  rect(c, 0, 330, W, 90, '#5a5f6e'); rect(c, 0, 330, W, 12, '#9aa3ad');
  for (let i = 0; i < 6; i++) rect(c, 18 + i * 96, 372, 52, 7, '#f7ead1');
  // traffic light: green or red
  line(c, 66, 330, 66, 208, '#33302a', 7);
  fillRR(c, 48, 140, 36, 76, 9, '#26262e');
  const go = !d.has('light');                                  // DIFF: traffic light
  circ(c, 66, 158, 11, go ? '#5e2a2a' : '#ff5252');
  circ(c, 66, 180, 11, '#6e5a26');
  circ(c, 66, 202, 11, go ? '#4ade80' : '#245c3a');
  if (go) lampGlow(c, 66, 202, 26); else lampGlow(c, 66, 158, 26);
  // bicycle: basket flowers or none
  c.strokeStyle = '#33302a'; c.lineWidth = 4;
  c.beginPath(); c.arc(452, 368, 27, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(528, 368, 27, 0, Math.PI * 2); c.stroke();
  line(c, 452, 368, 486, 326, '#d64545', 5); line(c, 486, 326, 528, 368, '#d64545', 5);
  line(c, 452, 368, 494, 368, '#d64545', 5); line(c, 494, 368, 486, 326, '#d64545', 5);
  line(c, 478, 322, 494, 322, '#33302a', 6); line(c, 528, 368, 520, 322, '#33302a', 4);
  poly(c, [[500, 330], [538, 330], [532, 352], [506, 352]], '#b07a45');
  if (!d.has('basket')) {                                      // DIFF: basket flowers
    flower(c, 510, 326, 0.8, '#e58aa5'); flower(c, 524, 322, 0.8, '#ffd166'); flower(c, 517, 332, 0.7, '#a8c8ec');
  }
  // pigeons: two or three
  const pigeons = d.has('pigeon') ? 3 : 2;                     // DIFF: extra pigeon
  [[150, 356], [196, 366], [240, 354]].slice(0, pigeons).forEach(([x, y]) => bird(c, x, y, 0.85, '#8d99ae'));
  // street tree + lamp
  tree(c, 96, 330, 1.05, '#3e7d4e', '#57a05f');
  line(c, 262, 330, 262, 262, '#33302a', 5); circ(c, 262, 254, 10, '#ffe9a8');
}

// ---------- 5 · Orbital Station ----------
function paintStation(c, d) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#0b1030'], [0.7, '#1b2452'], [1, '#2c2a5e']]));
  scatter(61, 130, (a, b) => circ(c, a * W, b * H, a > 0.92 ? 2.4 : 1.4, 'rgba(255,255,255,.9)'));
  // planet with ring: ring or none
  circ(c, 452, 96, 44, grad(c, 420, 60, 490, 140, [[0, '#f2b8c6'], [1, '#b5658f']]));
  ell(c, 436, 82, 20, 9, 'rgba(255,255,255,.35)', -0.4);
  ell(c, 466, 112, 16, 7, 'rgba(120,50,90,.35)', -0.3);
  if (!d.has('ring')) {                                        // DIFF: planet ring
    c.strokeStyle = 'rgba(255,224,138,.9)'; c.lineWidth = 7;
    c.beginPath(); c.ellipse(452, 100, 74, 19, -0.22, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(452, 100, 86, 23, -0.22, 0, Math.PI * 2); c.stroke();
  }
  circ(c, 84, 70, 17, '#d8d2ba'); circ(c, 78, 64, 4, '#b9b294'); circ(c, 90, 76, 3, '#b9b294');
  // Earth through the big window is below; station deck
  rect(c, 0, 344, W, 76, grad(c, 0, 344, 0, H, [[0, '#3d4a6e'], [1, '#232c4a']]));
  for (let i = 0; i < 8; i++) rect(c, i * 72 + 8, 356, 56, 5, 'rgba(255,255,255,.16)');
  // main module
  fillRR(c, 120, 150, 320, 196, 34, grad(c, 120, 150, 120, 346, [[0, '#e8ecf4'], [1, '#aeb9cc']]));
  rect(c, 120, 316, 320, 12, '#ef8354');
  for (let i = 0; i < 6; i++) circ(c, 146 + i * 54, 336, 4, '#5a6b8a');
  // round window with Earth: continent shape changes
  circ(c, 216, 238, 58, '#5a6b8a'); circ(c, 216, 238, 50, '#1b3a6e');
  ell(c, 196, 222, 30, 20, '#3a86c8', -0.4);
  if (d.has('continent')) {                                    // DIFF: continent
    ell(c, 232, 252, 24, 15, '#57a05f', 0.5); ell(c, 204, 262, 15, 10, '#57a05f', -0.3);
  } else {
    ell(c, 200, 246, 26, 16, '#57a05f', 0.3); ell(c, 238, 224, 14, 10, '#a8c686', -0.4);
  }
  cloud(c, 216, 214, 0.55, 'rgba(255,255,255,.85)');
  cloud(c, 232, 264, 0.45, 'rgba(255,255,255,.7)');
  ell(c, 196, 212, 22, 10, 'rgba(255,255,255,.4)', -0.6);
  // small windows: one lit amber or dark
  [318, 362, 406].forEach((x, i) => {
    circ(c, x, 196, 17, '#5a6b8a');
    const dark = d.has('porthole') && i === 1;                 // DIFF: dark porthole
    circ(c, x, 196, 13, dark ? '#232c4a' : '#ffe9a8');
    if (!dark) ell(c, x - 4, 190, 6, 4, 'rgba(255,255,255,.7)', -0.6);
  });
  // door + control panel lights
  fillRR(c, 330, 240, 64, 106, 12, '#8d99ae'); fillRR(c, 340, 252, 44, 40, 8, '#bfe6f2');
  circ(c, 384, 306, 5, '#ffd166');
  fillRR(c, 136, 308, 56, 30, 6, '#33302a');
  ['#4ade80', '#ffd166', '#ff7b72'].forEach((col, i) => circ(c, 150 + i * 17, 323, 5, col));
  // solar wings: panel count changes
  const panels = d.has('solar') ? 3 : 4;                       // DIFF: solar panels
  line(c, 120, 210, 34, 210, '#8d99ae', 7);
  for (let i = 0; i < panels; i++) {
    fillRR(c, 8 + i * 4, 168 + i * 0, 0, 0, 0, '#000');       // (spacing anchor)
    const px = 96 - i * 24;
    fillRR(c, px - 20, 176, 20, 68, 4, '#2c4a8a');
    line(c, px - 20, 198, px, 198, 'rgba(255,255,255,.4)', 2);
    line(c, px - 20, 220, px, 220, 'rgba(255,255,255,.4)', 2);
  }
  line(c, 440, 210, 526, 210, '#8d99ae', 7);
  for (let i = 0; i < 4; i++) {
    const px = 452 + i * 24;
    fillRR(c, px, 176, 20, 68, 4, '#2c4a8a');
    line(c, px, 198, px + 20, 198, 'rgba(255,255,255,.4)', 2);
    line(c, px, 220, px + 20, 220, 'rgba(255,255,255,.4)', 2);
  }
  // dish: angle changes
  line(c, 280, 150, 280, 116, '#8d99ae', 7);
  c.save(); c.translate(280, 108); c.rotate(d.has('dish') ? 0.65 : -0.5); // DIFF: dish angle
  c.fillStyle = '#e8ecf4'; c.beginPath(); c.ellipse(0, 0, 38, 15, 0, 0, Math.PI); c.fill();
  line(c, 0, 0, 0, -20, '#5a6b8a', 4); circ(c, 0, -22, 5, '#ef8354');
  c.restore();
  // astronaut with flag: flag colour
  const ax = 476, ay = 300;
  circ(c, ax, ay - 52, 19, '#f3eedd'); circ(c, ax, ay - 52, 14, '#2c3e63');
  ell(c, ax - 5, ay - 58, 6, 4, 'rgba(255,255,255,.8)', -0.6);
  fillRR(c, ax - 17, ay - 34, 34, 44, 12, '#f3eedd');
  rect(c, ax - 12, ay - 26, 24, 16, '#bfe6f2');
  circ(c, ax - 5, ay - 18, 3.5, '#d64545'); circ(c, ax + 5, ay - 18, 3.5, '#2e8f86');
  line(c, ax - 16, ay - 24, ax - 34, ay - 2, '#f3eedd', 11);
  line(c, ax + 16, ay - 24, ax + 30, ay - 44, '#f3eedd', 11);
  line(c, ax - 8, ay + 10, ax - 12, ay + 40, '#f3eedd', 12);
  line(c, ax + 8, ay + 10, ax + 14, ay + 40, '#f3eedd', 12);
  line(c, ax + 30, ay - 44, ax + 30, ay - 92, '#c9c2a8', 4);
  poly(c, [[ax + 30, ay - 92], [ax + 66, ay - 84], [ax + 30, ay - 74]],
    d.has('astroflag') ? '#2e8f86' : '#ef8354');               // DIFF: flag colour
  // robot buddy: eye colour
  fillRR(c, 52, 288, 52, 44, 12, '#c7d3de');
  circ(c, 68, 306, 7, d.has('roboteye') ? '#ff7b72' : '#2e8f86'); // DIFF: robot eyes
  circ(c, 88, 306, 7, d.has('roboteye') ? '#ff7b72' : '#2e8f86');
  line(c, 68, 322, 88, 322, '#5a6b8a', 4);
  line(c, 78, 288, 78, 268, '#8d99ae', 4); circ(c, 78, 264, 6, '#ffd166');
  fillRR(c, 62, 332, 32, 12, 6, '#8d99ae');
  // plant dome: sprout or bloom
  c.fillStyle = 'rgba(191,230,242,.35)';
  c.beginPath(); c.arc(150, 344, 34, Math.PI, 0); c.fill();
  poly(c, [[128, 344], [172, 344], [164, 322], [136, 322]], '#c97b4a');
  line(c, 150, 322, 150, 300, '#3e7d4e', 5);
  ell(c, 138, 306, 12, 6, '#57a05f', -0.6); ell(c, 162, 306, 12, 6, '#57a05f', 0.6);
  if (d.has('sprout')) flower(c, 150, 294, 0.9, '#e58aa5');    // DIFF: dome bloom
}

// ---------- 6 · Moon Garden ----------
function paintGarden(c, d) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#1d2a52'], [0.55, '#33506e'], [1, '#2e5d4b']]));
  scatter(71, 70, (a, b) => circ(c, a * W, b * 170, 1.5, 'rgba(255,255,255,.85)'));
  circ(c, 486, 62, 25, '#f7ead1'); circ(c, 486, 62, 40, 'rgba(247,234,209,.16)');
  if (d.has('moon')) circ(c, 500, 52, 21, '#22315c');          // DIFF: crescent
  // hedge + arch
  rect(c, 0, 176, W, 74, '#26503f');
  scatter(73, 90, (a, b) => circ(c, a * W, 182 + b * 62, 9, b > 0.5 ? '#2e5d4b' : '#1f4a38'));
  c.strokeStyle = '#7c4a2d'; c.lineWidth = 10;
  c.beginPath(); c.arc(280, 252, 86, Math.PI, 0); c.stroke();
  line(c, 194, 252, 194, 330, '#7c4a2d', 10); line(c, 366, 252, 366, 330, '#7c4a2d', 10);
  scatter(79, 26, (a, b) => {
    const ang = Math.PI + a * Math.PI;
    flower(c, 280 + Math.cos(ang) * 86, 252 + Math.sin(ang) * 86, 0.62, b > 0.5 ? '#e58aa5' : '#f2b8c6');
  });
  ell(c, 280, 252, 70, 62, '#3a5f7e');                          // glimpse through arch
  ell(c, 280, 286, 70, 30, '#2e5d4b');
  tree(c, 280, 282, 0.8, '#1d4536', '#26503f');
  // lawn + path
  rect(c, 0, 250, W, 170, grad(c, 0, 250, 0, H, [[0, '#35684f'], [1, '#22473a']]));
  poly(c, [[248, 420], [268, 330], [292, 330], [316, 420]], '#c9b18a');
  scatter(83, 8, (a, b) => ell(c, 262 + a * 42, 344 + b * 66, 13, 6, '#b39a72'));
  scatter(89, 46, (a, b) => line(c, a * W, 286 + b * 122, a * W + 4, 278 + b * 122, 'rgba(150,230,170,.45)', 2));
  // fountain: arc of water or still
  ell(c, 108, 356, 66, 20, '#7d8590'); ell(c, 108, 348, 60, 17, '#4a90c4');
  ell(c, 92, 344, 20, 6, 'rgba(255,255,255,.55)');
  rect(c, 100, 296, 16, 52, '#9aa3ad'); ell(c, 108, 298, 30, 10, '#7d8590');
  circ(c, 108, 282, 10, '#c7d3de');
  if (!d.has('fountain')) {                                    // DIFF: fountain stops
    c.strokeStyle = 'rgba(168,216,240,.9)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(108, 276); c.quadraticCurveTo(66, 252, 58, 340); c.stroke();
    c.beginPath(); c.moveTo(108, 276); c.quadraticCurveTo(150, 252, 158, 340); c.stroke();
    c.beginPath(); c.moveTo(108, 272); c.quadraticCurveTo(108, 240, 108, 292); c.stroke();
    scatter(97, 14, (a, b) => circ(c, 56 + a * 104, 300 + b * 44, 2.4, 'rgba(200,235,250,.9)'));
  }
  // frog on the rim: present or gone
  if (!d.has('frog')) {                                        // DIFF: frog gone
    ell(c, 152, 338, 15, 10, '#57a05f');
    circ(c, 144, 328, 6, '#57a05f'); circ(c, 158, 328, 6, '#57a05f');
    circ(c, 144, 327, 2.6, '#1d1938'); circ(c, 158, 327, 2.6, '#1d1938');
    ell(c, 151, 342, 9, 5, '#d9ecc8');
  }
  // sunflowers: three or two
  const suns = d.has('sunflower') ? 2 : 3;                     // DIFF: sunflower count
  [[452, 300], [492, 282], [528, 306]].slice(0, suns).forEach(([x, y]) => {
    line(c, x, y + 14, x, 392, '#3e7d4e', 6);
    ell(c, x - 14, y + 48, 15, 7, '#57a05f', -0.6); ell(c, x + 14, y + 66, 15, 7, '#57a05f', 0.6);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      ell(c, x + Math.cos(a) * 19, y + Math.sin(a) * 19, 12, 6, '#f4b942', a);
    }
    circ(c, x, y, 15, '#6b4429');
    scatter(x, 10, (a, b) => circ(c, x - 9 + a * 18, y - 9 + b * 18, 1.8, '#4a3220'));
  });
  // gnome: hat colour
  const gx = 402, gy = 368;
  poly(c, [[gx - 20, gy - 34], [gx + 20, gy - 34], [gx + 4, gy - 92]],
    d.has('gnome') ? '#2e8f86' : '#d64545');                   // DIFF: gnome hat
  circ(c, gx, gy - 28, 15, '#f2c49b');
  ell(c, gx, gy - 6, 17, 20, '#f3eedd');                       // beard
  circ(c, gx, gy - 24, 5, '#e8a87c');
  fillRR(c, gx - 18, gy + 8, 36, 30, 10, '#4a6b8a');
  ell(c, gx - 14, gy + 42, 12, 6, '#33302a'); ell(c, gx + 14, gy + 42, 12, 6, '#33302a');
  // watering can: colour
  const can = d.has('can') ? '#e58aa5' : '#2e8f86';            // DIFF: can colour
  fillRR(c, 196, 368, 44, 34, 8, can);
  poly(c, [[196, 378], [168, 362], [174, 352], [200, 366]], can);
  circ(c, 170, 358, 8, can);
  c.strokeStyle = can; c.lineWidth = 6;
  c.beginPath(); c.arc(218, 368, 17, Math.PI, 0); c.stroke();
  // lanterns on posts: one dark
  [[52, 300], [508, 372]].forEach(([x, y], i) => {
    line(c, x, y + 44, x, y, '#33302a', 5);
    fillRR(c, x - 12, y - 26, 24, 28, 5, '#33302a');
    const dark = d.has('lantern') && i === 0;                  // DIFF: lantern out
    circ(c, x, y - 12, 8, dark ? '#4a4a55' : '#ffe08a');
    if (!dark) lampGlow(c, x, y - 12, 42);
  });
  // butterfly: present or gone
  if (!d.has('butterfly')) {                                   // DIFF: butterfly gone
    const bx2 = 150, by2 = 150;
    ell(c, bx2 - 14, by2 - 8, 15, 10, '#b565d8', -0.6);
    ell(c, bx2 + 14, by2 - 8, 15, 10, '#b565d8', 0.6);
    ell(c, bx2 - 11, by2 + 9, 11, 8, '#e58aa5', 0.5);
    ell(c, bx2 + 11, by2 + 9, 11, 8, '#e58aa5', -0.5);
    ell(c, bx2, by2, 4, 14, '#33302a');
    line(c, bx2, by2 - 12, bx2 - 10, by2 - 24, '#33302a', 2.5);
    line(c, bx2, by2 - 12, bx2 + 10, by2 - 24, '#33302a', 2.5);
  }
  // flower beds
  scatter(101, 22, (a, b) => flower(c, 24 + a * 150, 392 + b * 22, 0.72, ['#e58aa5', '#ffd166', '#a8c8ec'][Math.floor(b * 3) % 3]));
  scatter(103, 18, (a, b) => flower(c, 356 + a * 180, 396 + b * 20, 0.72, ['#f2b8c6', '#ffd166', '#c9a8ec'][Math.floor(a * 3) % 3]));
  // cat asleep on path
  cat(c, 330, 392, 0.85, '#4a4a55', '#d8d2ba');
}

// ---------- scene catalogue ----------
// x/y/r: where a click counts, in panel coordinates. label: shown on find.
export const SCENES = [
  {
    id: 'kitchen', name: 'Cozy Kitchen', level: 'Level 1 · Gentle',
    blurb: 'Morning light, a sleeping cat, and breakfast quietly rearranging itself.',
    paint: paintKitchen,
    diffs: [
      { id: 'bird', x: 108, y: 162, r: 34, label: 'The window bird flew off' },
      { id: 'clock', x: 472, y: 82, r: 44, label: 'The clock tells a different time' },
      { id: 'mug', x: 311, y: 250, r: 34, label: 'The mug changed colour' },
      { id: 'picture', x: 332, y: 89, r: 42, label: 'Sun became moon in the picture' },
      { id: 'towel', x: 525, y: 218, r: 36, label: 'The towel lost its stripes' },
      { id: 'orange', x: 206, y: 232, r: 36, label: 'An extra orange joined the bowl' },
      { id: 'bloom', x: 486, y: 206, r: 36, label: 'The plant bloom vanished' },
      { id: 'cat', x: 408, y: 374, r: 46, label: 'The cat changed its coat' },
    ],
  },
  {
    id: 'harbor', name: 'Harbor at Dusk', level: 'Level 2 · Breezy',
    blurb: 'Lighthouse beams, gulls and one boat that cannot keep its story straight.',
    paint: paintHarbor,
    diffs: [
      { id: 'lighthouse', x: 118, y: 162, r: 48, label: 'The lighthouse was repainted' },
      { id: 'sail', x: 368, y: 238, r: 48, label: 'The great sail changed colour' },
      { id: 'flag', x: 345, y: 184, r: 32, label: 'The pennant changed colour' },
      { id: 'gull', x: 306, y: 78, r: 52, label: 'An extra gull arrived' },
      { id: 'moonbite', x: 452, y: 74, r: 40, label: 'The moon took a bite' },
      { id: 'buoy', x: 501, y: 338, r: 38, label: 'The buoy changed colour and went dark' },
      { id: 'lantern', x: 150, y: 305, r: 34, label: 'The pier lantern went out' },
      { id: 'rope', x: 196, y: 358, r: 34, label: 'The rope gained a loop' },
    ],
  },
  {
    id: 'camp', name: 'Forest Camp', level: 'Level 3 · Tricky',
    blurb: 'Fireflies, an owl, and a campfire that breathes when nobody watches.',
    paint: paintCamp,
    diffs: [
      { id: 'owl', x: 508, y: 134, r: 40, label: 'The owl slipped away' },
      { id: 'tent', x: 196, y: 292, r: 54, label: 'The tent trim changed colour' },
      { id: 'fire', x: 425, y: 338, r: 46, label: 'The campfire shrank' },
      { id: 'moon', x: 82, y: 64, r: 40, label: 'The moon became a crescent' },
      { id: 'lantern', x: 118, y: 356, r: 36, label: 'The stump lantern went out' },
      { id: 'shrooms', x: 242, y: 398, r: 44, label: 'More mushrooms sprouted' },
      { id: 'fireflies', x: 280, y: 272, r: 60, label: 'Every firefly vanished' },
    ],
  },
  {
    id: 'city', name: 'City Street', level: 'Level 4 · Busy',
    blurb: 'Shop signs, pigeons and traffic that cannot make up its mind.',
    paint: paintCity,
    diffs: [
      { id: 'light', x: 66, y: 180, r: 42, label: 'The traffic light flipped' },
      { id: 'awning', x: 325, y: 262, r: 52, label: 'The awning changed colour' },
      { id: 'sign', x: 325, y: 240, r: 44, label: 'The shop sign changed its words' },
      { id: 'windowcat', x: 176, y: 192, r: 38, label: 'The window cat left its sill' },
      { id: 'poster', x: 166, y: 282, r: 40, label: 'The poster art changed' },
      { id: 'basket', x: 518, y: 336, r: 36, label: 'The bicycle basket lost its flowers' },
      { id: 'pigeon', x: 196, y: 358, r: 52, label: 'An extra pigeon joined the flock' },
      { id: 'towerclock', x: 373, y: 104, r: 34, label: 'The tower clock moved' },
    ],
  },
  {
    id: 'station', name: 'Orbital Station', level: 'Level 5 · Weightless',
    blurb: 'Earth in the porthole, a ringed planet, and a robot with moods.',
    paint: paintStation,
    diffs: [
      { id: 'ring', x: 452, y: 98, r: 58, label: 'The planet lost its ring' },
      { id: 'continent', x: 216, y: 238, r: 56, label: 'Earth rearranged its continents' },
      { id: 'porthole', x: 362, y: 196, r: 32, label: 'A porthole went dark' },
      { id: 'solar', x: 52, y: 210, r: 48, label: 'A solar panel folded away' },
      { id: 'dish', x: 280, y: 104, r: 44, label: 'The dish swung to a new angle' },
      { id: 'astroflag', x: 524, y: 218, r: 40, label: 'The astronaut flag changed colour' },
      { id: 'roboteye', x: 78, y: 308, r: 40, label: 'The robot eyes changed colour' },
      { id: 'sprout', x: 150, y: 306, r: 38, label: 'The dome plant bloomed' },
    ],
  },
  {
    id: 'garden', name: 'Moon Garden', level: 'Level 6 · Masterful',
    blurb: 'A fountain, a gnome, sunflowers — and a garden that edits itself.',
    paint: paintGarden,
    diffs: [
      { id: 'fountain', x: 108, y: 300, r: 54, label: 'The fountain stopped flowing' },
      { id: 'frog', x: 151, y: 336, r: 34, label: 'The frog hopped away' },
      { id: 'sunflower', x: 492, y: 300, r: 56, label: 'A sunflower went missing' },
      { id: 'gnome', x: 402, y: 318, r: 44, label: 'The gnome changed his hat' },
      { id: 'can', x: 210, y: 378, r: 42, label: 'The watering can changed colour' },
      { id: 'lantern', x: 52, y: 288, r: 36, label: 'A garden lantern went out' },
      { id: 'butterfly', x: 150, y: 150, r: 40, label: 'The butterfly fluttered off' },
      { id: 'moon', x: 486, y: 62, r: 40, label: 'The moon became a crescent' },
    ],
  },
];

export function paintScene(ctx, scene, activeDiffIds) {
  ctx.clearRect(0, 0, W, H);
  scene.paint(ctx, new Set(activeDiffIds));
}
