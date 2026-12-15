// main.js — wires the hunt to the page: two framed canvases, gold rings on
// every find, a pulsing hint, streak toasts, the scene atlas, saved
// progress, keyboard reticle play and the win / lose / pause overlays.

import { SCENES, W, H, paintScene } from './scenes.js';
import { Hunt, MODES, formatClock, dailySeed, hashString } from './engine.js';
import { AtelierAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const audio = new AtelierAudio();

// ---------- saved progress ----------
const SAVE_KEY = 'twinlight-atelier-v1';
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { unlocked: 1, stars: {}, best: {}, ...JSON.parse(raw) };
  } catch { /* private mode: play unsaved */ }
  return { unlocked: 1, stars: {}, best: {} };
}
const save = loadSave();
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* unsaved */ }
}

// ---------- game state ----------
let sceneIndex = 0;
let modeId = 'timed';
let hunt = null;
let baseCanvas = null;    // prerendered Original
let twinCanvas = null;    // prerendered Twin
let hintPulse = null;     // {diff, until}
let missMark = null;      // {x, y, panel, until}
let floaters = [];        // {x, y, panel, text, born}
let reticle = { x: W / 2, y: H / 2, panel: 'right', visible: false };
let lastTickSecond = -1;

function prerender(scene, activeIds) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  paintScene(c.getContext('2d'), scene, activeIds);
  return c;
}

function seedFor(scene, mode) {
  if (params.has('seed')) return Number(params.get('seed')) >>> 0;
  if (mode === 'daily') return dailySeed(new Date(), scene.id);
  return (Math.random() * 0xffffffff) >>> 0;
}

function startHunt(index, mode, seedOverride) {
  sceneIndex = Math.max(0, Math.min(index, SCENES.length - 1));
  modeId = mode;
  const scene = SCENES[sceneIndex];
  const seed = seedOverride !== undefined ? seedOverride >>> 0 : seedFor(scene, mode);
  hunt = new Hunt(scene, sceneIndex, mode, seed);
  baseCanvas = prerender(scene, []);
  twinCanvas = prerender(scene, hunt.dealt.map((d) => d.id));
  hintPulse = null;
  missMark = null;
  floaters = [];
  lastTickSecond = -1;
  hideOverlay();
  buildModeTabs();
  syncHud();
  setMessage(mode === 'zen'
    ? `Zen hunt: no clock, ${hunt.total} differences. Click either picture where they disagree.`
    : `Find ${hunt.total} differences before the clock runs out. Wrong taps cost ${hunt.mode.mistakeSeconds}s; H spends a hint.`);
  draw();
}

function setMessage(text) { $('message').textContent = text; }

let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1700);
}

// ---------- HUD ----------
function buildModeTabs() {
  const nav = $('modeTabs');
  nav.innerHTML = '';
  for (const mode of Object.values(MODES)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mode-tab' + (mode.id === modeId ? ' active' : '');
    btn.textContent = mode.name;
    btn.title = mode.blurb;
    btn.addEventListener('click', () => { audio.click(); startHunt(sceneIndex, mode.id); });
    nav.appendChild(btn);
  }
}

function syncHud() {
  const scene = SCENES[sceneIndex];
  $('sceneName').textContent = scene.name;
  $('sceneSub').textContent = `${scene.level} · ${hunt.mode.name}`;
  $('foundCount').textContent = hunt.foundCount;
  $('totalCount').textContent = hunt.total;
  $('remainText').textContent = hunt.remaining === 0
    ? 'none left — complete!'
    : `${hunt.remaining} still hiding`;
  $('score').textContent = hunt.score.toLocaleString('en-US');
  $('streakText').textContent = hunt.streak > 1
    ? `Streak ${hunt.streak} · ×${hunt.multiplier.toFixed(2).replace(/0$/, '')} points`
    : 'Streak ×1';
  $('mistakes').textContent = hunt.mistakes;
  $('penaltyText').textContent = hunt.timed ? `Wrong tap −${hunt.mode.mistakeSeconds}s` : 'No time penalty';
  $('hintsLeft').textContent = hunt.hintsLeft;
  $('hintBtn').disabled = hunt.hintsLeft <= 0 || hunt.state !== 'playing';
  $('seedText').textContent = `${hunt.mode.name} · seed ${hunt.seed}`;
  const clock = $('clock');
  if (hunt.timed) {
    clock.textContent = formatClock(hunt.timeLeft);
    clock.classList.toggle('low', hunt.timeLeft <= 20 && hunt.state === 'playing');
    $('timeFill').style.width = `${Math.max(0, Math.min(100, hunt.timeLeft / hunt.mode.seconds * 100))}%`;
  } else {
    clock.textContent = formatClock(hunt.elapsed);
    clock.classList.remove('low');
    $('timeFill').style.width = '100%';
  }
  const pips = $('pips');
  pips.innerHTML = '';
  hunt.dealt.forEach((diff) => {
    const pip = document.createElement('span');
    pip.className = 'pip' + (hunt.found.has(diff.id) ? ' found' : '');
    pip.textContent = '✓';
    pip.title = hunt.found.has(diff.id) ? diff.label : 'Still hiding';
    pips.appendChild(pip);
  });
}

// ---------- drawing the panels ----------
function drawPanel(canvas, image, panel, now) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, W, H);
  c.drawImage(image, 0, 0);
  // gold rings on found differences, mirrored on both panels
  for (const diff of hunt.dealt) {
    if (!hunt.found.has(diff.id)) continue;
    const r = Math.min(diff.r, 46);
    c.strokeStyle = 'rgba(51,36,10,.85)';
    c.lineWidth = 7;
    c.beginPath(); c.arc(diff.x, diff.y, r, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#ffd166';
    c.lineWidth = 4;
    c.beginPath(); c.arc(diff.x, diff.y, r, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ffd166';
    c.beginPath(); c.arc(diff.x + r * 0.72, diff.y - r * 0.72, 11, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#33240a';
    c.font = 'bold 13px system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('✓', diff.x + r * 0.72, diff.y - r * 0.71);
  }
  // hint pulse
  if (hintPulse && now < hintPulse.until && !hunt.found.has(hintPulse.diff.id)) {
    const t = (now % 900) / 900;
    const r = 18 + t * 40;
    c.strokeStyle = `rgba(123,211,201,${1 - t})`;
    c.lineWidth = 4;
    c.beginPath(); c.arc(hintPulse.diff.x, hintPulse.diff.y, r, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#7bd3c9';
    c.lineWidth = 3;
    c.setLineDash([6, 6]);
    c.beginPath(); c.arc(hintPulse.diff.x, hintPulse.diff.y, 30, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
  }
  // red X on a miss
  if (missMark && missMark.panel === panel && now < missMark.until) {
    const { x, y } = missMark;
    c.strokeStyle = 'rgba(255,82,82,.95)';
    c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 14, y - 14); c.lineTo(x + 14, y + 14);
    c.moveTo(x + 14, y - 14); c.lineTo(x - 14, y + 14);
    c.stroke();
  }
  // floating score text
  floaters = floaters.filter((f) => now - f.born < 1300);
  for (const f of floaters) {
    if (f.panel !== panel) continue;
    const age = (now - f.born) / 1300;
    c.globalAlpha = 1 - age;
    c.font = 'bold 24px Georgia, serif';
    c.textAlign = 'center';
    c.fillStyle = '#33240a';
    c.fillText(f.text, f.x + 2, f.y - age * 46 + 2);
    c.fillStyle = '#ffe08a';
    c.fillText(f.text, f.x, f.y - age * 46);
    c.globalAlpha = 1;
  }
  // keyboard reticle
  if (reticle.visible && reticle.panel === panel) {
    c.strokeStyle = '#fff';
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(reticle.x, reticle.y, 17, 0, Math.PI * 2); c.stroke();
    c.beginPath();
    c.moveTo(reticle.x - 26, reticle.y); c.lineTo(reticle.x - 9, reticle.y);
    c.moveTo(reticle.x + 9, reticle.y); c.lineTo(reticle.x + 26, reticle.y);
    c.moveTo(reticle.x, reticle.y - 26); c.lineTo(reticle.x, reticle.y - 9);
    c.moveTo(reticle.x, reticle.y + 9); c.lineTo(reticle.x, reticle.y + 26);
    c.stroke();
  }
  if (hunt.state === 'paused') {
    c.fillStyle = 'rgba(16,14,31,.55)';
    c.fillRect(0, 0, W, H);
  }
}

function draw(now = performance.now()) {
  if (!hunt) return;
  drawPanel($('canvasLeft'), baseCanvas, 'left', now);
  drawPanel($('canvasRight'), twinCanvas, 'right', now);
}

function animate(now) {
  draw(now);
  requestAnimationFrame(animate);
}

// ---------- play ----------
function handleTap(x, y, panel) {
  if (!hunt || hunt.state !== 'playing') return;
  const event = hunt.tap(x, y);
  if (event.kind === 'found') {
    audio.found(hunt.streak);
    floaters.push({ x: event.diff.x, y: event.diff.y - 30, panel, text: `+${event.points}`, born: performance.now() });
    toast(event.won ? 'Every difference found!' : `${event.diff.label} · ${event.remaining} to go`);
    setMessage(event.won ? 'Scene complete.' : `Found: ${event.diff.label}. ${event.remaining} still hiding.`);
    if (event.won) onWin();
  } else if (event.kind === 'miss') {
    audio.miss();
    missMark = { x, y, panel, until: performance.now() + 650 };
    toast(hunt.timed ? `Not there · −${event.penalty}s` : 'Not there — keep looking');
    setMessage('That spot matches. The streak resets; the paintings keep their secrets.');
    if (hunt.state === 'lost') onLose();
  }
  syncHud();
  draw();
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

for (const [id, panel] of [['canvasLeft', 'left'], ['canvasRight', 'right']]) {
  const canvas = $(id);
  canvas.addEventListener('pointerdown', (event) => {
    audio.ensure();
    const p = canvasPoint(canvas, event);
    reticle = { ...p, panel, visible: false };
    handleTap(p.x, p.y, panel);
  });
  canvas.addEventListener('focus', () => { reticle.panel = panel; reticle.visible = true; draw(); });
}

function useHint() {
  const diff = hunt.hint();
  if (!diff) { toast(hunt.hintsLeft <= 0 ? 'No hints left' : 'Nothing left to hint'); return; }
  audio.hint();
  hintPulse = { diff, until: performance.now() + 4200 };
  toast('Hint: watch the teal ring · −90');
  setMessage('A hint rings one hiding place on both pictures for a few seconds.');
  syncHud();
  draw();
}

function togglePause() {
  if (hunt.state === 'playing') {
    hunt.pause();
    showOverlay('Paused', 'The paintings wait', 'Take a breath. The clock is stopped and the differences are not going anywhere.', 'Resume', () => { hunt.resume(); hideOverlay(); syncHud(); });
  } else if (hunt.state === 'paused') {
    hunt.resume();
    hideOverlay();
  }
  $('pauseBtn').textContent = hunt.state === 'paused' ? 'Resume' : 'Pause';
  syncHud();
  draw();
}

function onWin() {
  audio.win();
  const stars = hunt.stars();
  const scene = SCENES[sceneIndex];
  save.stars[scene.id] = Math.max(save.stars[scene.id] || 0, stars);
  save.best[scene.id] = Math.max(save.best[scene.id] || 0, hunt.score);
  save.unlocked = Math.max(save.unlocked, Math.min(SCENES.length, sceneIndex + 2));
  persist();
  const next = sceneIndex + 1 < SCENES.length;
  showOverlay(
    `${scene.name} · ${hunt.mode.name}`,
    'Every lie found',
    next ? 'The twin picture confesses. The next scene is unlocked in the atlas.' : 'That was the last scene — the whole atelier is yours.',
    next ? 'Next scene' : 'Play again',
    () => startHunt(next ? sceneIndex + 1 : sceneIndex, modeId),
    stars,
  );
}

function onLose() {
  audio.lose();
  showOverlay(
    `${SCENES[sceneIndex].name} · ${hunt.mode.name}`,
    'Time ran out',
    `${hunt.remaining} difference${hunt.remaining === 1 ? '' : 's'} stayed hidden. The same deal is reshuffled — or drop to Zen and study it slowly.`,
    'Try again',
    () => startHunt(sceneIndex, modeId),
    0,
  );
}

let overlayAction = null;
function showOverlay(kicker, title, body, primaryLabel, action, stars = -1) {
  $('overlayKicker').textContent = kicker;
  $('overlayTitle').textContent = title;
  $('overlayBody').textContent = body;
  $('overlayPrimary').textContent = primaryLabel;
  overlayAction = action;
  $('overlayStars').innerHTML = stars >= 0
    ? [1, 2, 3].map((i) => `<span class="${i <= stars ? '' : 'off'}">★</span>`).join('')
    : '';
  const stats = [
    [hunt.score.toLocaleString('en-US'), 'Score'],
    [`${hunt.foundCount}/${hunt.total}`, 'Found'],
    [hunt.mistakes, 'Mistakes'],
    [hunt.bestStreak, 'Best streak'],
    [formatClock(hunt.elapsed), 'Time used'],
  ];
  $('overlayStats').innerHTML = stats
    .map(([v, label]) => `<div class="stat-chip"><b>${v}</b><span>${label}</span></div>`).join('');
  $('overlay').classList.remove('hidden');
  $('overlayPrimary').focus();
}
function hideOverlay() { $('overlay').classList.add('hidden'); }

$('overlayPrimary').addEventListener('click', () => { audio.click(); if (overlayAction) overlayAction(); });
$('overlaySecondary').addEventListener('click', () => { audio.click(); startHunt(sceneIndex, modeId); });
$('overlayAtlas').addEventListener('click', () => { audio.click(); hideOverlay(); openAtlas(); });
$('hintBtn').addEventListener('click', useHint);
$('restartBtn').addEventListener('click', () => { audio.click(); startHunt(sceneIndex, modeId); });
$('pauseBtn').addEventListener('click', togglePause);
$('zoomBtn').addEventListener('click', () => {
  const stage = $('stage');
  const zoomed = stage.classList.toggle('zoomed');
  $('zoomBtn').setAttribute('aria-pressed', String(zoomed));
  toast(zoomed ? 'Zoomed in — scroll to compare' : 'Zoom off');
});
$('soundBtn').addEventListener('click', () => {
  audio.enabled = !audio.enabled;
  $('soundBtn').textContent = audio.enabled ? 'Sound on' : 'Sound off';
  $('soundBtn').setAttribute('aria-pressed', String(audio.enabled));
  if (audio.enabled) audio.click();
});
$('helpBtn').addEventListener('click', () => $('help').classList.remove('hidden'));
$('helpClose').addEventListener('click', () => { $('help').classList.add('hidden'); audio.click(); });

// ---------- atlas ----------
function openAtlas() {
  const grid = $('atlasGrid');
  grid.innerHTML = '';
  SCENES.forEach((scene, i) => {
    const locked = i >= save.unlocked;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'scene-tile' + (locked ? ' locked' : '') + (i === sceneIndex ? ' current' : '');
    const thumb = document.createElement('canvas');
    thumb.width = W; thumb.height = H;
    paintScene(thumb.getContext('2d'), scene, []);
    const stars = save.stars[scene.id] || 0;
    const body = document.createElement('div');
    body.className = 'tile-body';
    body.innerHTML = `<h3>${scene.name}</h3><p>${scene.blurb}</p>
      <div class="tile-meta"><span>${scene.level}</span>
      <span>${locked ? 'Locked — finish the scene before' : '★'.repeat(stars) + '☆'.repeat(3 - stars) + (save.best[scene.id] ? ` · best ${save.best[scene.id].toLocaleString('en-US')}` : '')}</span></div>`;
    tile.append(thumb, body);
    tile.addEventListener('click', () => {
      if (locked) { toast('Finish the previous scene to unlock this one'); return; }
      audio.click();
      $('atlas').classList.add('hidden');
      startHunt(i, modeId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    grid.appendChild(tile);
  });
  $('modeCards').innerHTML = Object.values(MODES)
    .map((m) => `<div class="mode-card"><h3>${m.name}</h3><p>${m.blurb}</p></div>`).join('');
  $('atlas').classList.remove('hidden');
  $('atlas').scrollIntoView({ behavior: 'smooth' });
}
$('atlasClose').addEventListener('click', () => $('atlas').classList.add('hidden'));

// scene picker lives in the atlas; the scene card opens it too
document.querySelector('.scene-card').addEventListener('click', openAtlas);
document.querySelector('.scene-card').style.cursor = 'pointer';
document.querySelector('.scene-card').title = 'Open the scene atlas';

// ---------- keyboard ----------
document.addEventListener('keydown', (event) => {
  if (!$('help').classList.contains('hidden')) {
    if (event.key === 'Escape' || event.key === 'Enter') $('help').classList.add('hidden');
    return;
  }
  const step = event.shiftKey ? 26 : 12;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[event.key]) {
    event.preventDefault();
    reticle.visible = true;
    reticle.x = Math.max(0, Math.min(W, reticle.x + moves[event.key][0]));
    reticle.y = Math.max(0, Math.min(H, reticle.y + moves[event.key][1]));
    draw();
  } else if (event.key === 'Enter' && reticle.visible) {
    handleTap(reticle.x, reticle.y, reticle.panel);
  } else if (event.key === 'Tab') {
    reticle.panel = reticle.panel === 'right' ? 'left' : 'right';
  } else if (/^[hH]$/.test(event.key)) useHint();
  else if (/^[pP]$/.test(event.key)) togglePause();
  else if (/^[rR]$/.test(event.key)) startHunt(sceneIndex, modeId);
  else if (/^[zZ]$/.test(event.key)) $('zoomBtn').click();
  else if (/^[aA]$/.test(event.key)) openAtlas();
});

// ---------- clock ----------
setInterval(() => {
  if (!hunt || hunt.state !== 'playing') return;
  hunt.tick(0.25);
  if (hunt.timed && hunt.timeLeft <= 10 && hunt.timeLeft > 0) {
    const sec = Math.ceil(hunt.timeLeft);
    if (sec !== lastTickSecond) { lastTickSecond = sec; audio.tick(); }
  }
  if (hunt.state === 'lost') onLose();
  syncHud();
}, 250);

// ---------- boot, including staged screenshot poses ----------
function stageShot(shot) {
  const poses = {
    cover: { scene: 0, mode: 'timed', seed: 20261215, prefind: ['bird', 'picture', 'cat'], score: 640, timeLeft: 118, streak: 3 },
    harbor: { scene: 1, mode: 'timed', seed: 777, prefind: ['sail', 'moonbite', 'lantern'], score: 610, timeLeft: 96, streak: 3 },
    station: { scene: 4, mode: 'hardcore', seed: 4242, prefind: ['ring', 'astroflag', 'roboteye'], score: 905, timeLeft: 41, streak: 3 },
    garden: { scene: 5, mode: 'zen', seed: 99, prefind: ['butterfly', 'fountain', 'gnome', 'can'], score: 1120, elapsed: 154, streak: 4 },
    camp: { scene: 2, mode: 'daily', seed: 31337, prefind: ['owl', 'fire', 'lantern'], score: 720, timeLeft: 132, streak: 3 },
    city: { scene: 3, mode: 'timed', seed: 5150, prefind: ['light', 'poster', 'basket'], score: 680, timeLeft: 104, streak: 3 },
  };
  const pose = poses[shot];
  if (!pose) return false;
  save.unlocked = SCENES.length;
  startHunt(pose.scene, pose.mode, pose.seed);
  hunt.dealt.filter((diff) => pose.prefind.includes(diff.id)).forEach((diff) => hunt.found.add(diff.id));
  hunt.score = pose.score;
  hunt.streak = pose.streak;
  hunt.bestStreak = pose.streak;
  if (pose.timeLeft !== undefined) hunt.timeLeft = pose.timeLeft;
  if (pose.elapsed !== undefined) hunt.elapsed = pose.elapsed;
  setMessage(`Found ${hunt.foundCount} of ${hunt.total} — ${hunt.remaining} still hiding. Click either picture where they disagree.`);
  syncHud();
  draw();
  return true;
}

const shot = params.get('shot');
if (shot === 'atlas') {
  save.unlocked = 4;
  save.stars = { kitchen: 3, harbor: 2, camp: 1 };
  save.best = { kitchen: 1840, harbor: 1320, camp: 760 };
  startHunt(0, 'timed', 20261215);
  openAtlas();
} else if (!stageShot(shot)) {
  const startScene = Math.min(save.unlocked - 1, SCENES.length - 1);
  startHunt(Math.max(0, startScene), 'timed');
}
requestAnimationFrame(animate);
