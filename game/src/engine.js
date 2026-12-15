// engine.js — the rules of the hunt, pure and testable. No DOM, no canvas:
// a seeded deal of differences, hit-testing, scoring, streaks, hints and
// the win/lose verdict all live here so they can be exercised headlessly.

export const MODES = {
  timed: {
    id: 'timed', name: 'Timed', seconds: 180, hints: 3, mistakeSeconds: 5,
    blurb: 'Three minutes on the clock. Wrong taps cost five seconds; hints cost score.',
  },
  zen: {
    id: 'zen', name: 'Zen', seconds: 0, hints: 5, mistakeSeconds: 0,
    blurb: 'No clock, no penalty. Study the paintings as long as they deserve.',
  },
  daily: {
    id: 'daily', name: 'Daily', seconds: 210, hints: 3, mistakeSeconds: 5,
    blurb: 'One seeded deal per day — the same differences for every hunter today.',
  },
  hardcore: {
    id: 'hardcore', name: 'Hardcore', seconds: 95, hints: 1, mistakeSeconds: 10,
    blurb: 'Ninety-five seconds, a single hint, and mistakes that really sting.',
  },
};

// How many differences a scene deals, by its place in the atlas and mode.
// Later scenes hide more; hardcore always deals the full set.
export function dealCount(sceneIndex, modeId, poolSize) {
  if (modeId === 'hardcore') return poolSize;
  const ladder = [6, 6, 7, 7, 8, 8];
  return Math.min(poolSize, ladder[Math.min(sceneIndex, ladder.length - 1)]);
}

// Small deterministic PRNG (mulberry32): same seed, same deal, every run.
export function rngFromSeed(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Deal `count` differences from the pool, seeded. Returns diff objects in
// pool order so markers and pips stay stable.
export function dealDifferences(scene, count, seed) {
  const rand = rngFromSeed(seed);
  const order = scene.diffs.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const chosen = new Set(order.slice(0, Math.min(count, scene.diffs.length)));
  return scene.diffs.filter((_, i) => chosen.has(i));
}

export function dailySeed(date, sceneId) {
  const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  return hashString(`twinlight-daily:${day}:${sceneId}`);
}

export class Hunt {
  constructor(scene, sceneIndex, modeId, seed) {
    this.scene = scene;
    this.mode = MODES[modeId] || MODES.timed;
    this.seed = seed >>> 0;
    this.dealt = dealDifferences(scene, dealCount(sceneIndex, modeId, scene.diffs.length), this.seed);
    this.found = new Set();
    this.hinted = new Set();
    this.hintsLeft = this.mode.hints;
    this.mistakes = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.score = 0;
    this.elapsed = 0;                       // seconds of play
    this.timeLeft = this.mode.seconds;      // 0 in zen = no clock
    this.state = 'playing';                 // playing | won | lost | paused
    this.lastMiss = null;                   // {x, y, at} for the red X
  }

  get total() { return this.dealt.length; }
  get foundCount() { return this.found.size; }
  get remaining() { return this.total - this.found.size; }
  get multiplier() { return 1 + Math.min(this.streak, 8) * 0.25; }
  get timed() { return this.mode.seconds > 0; }

  // Nearest unfound difference whose ring contains the point, if any.
  diffAt(x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const diff of this.dealt) {
      if (this.found.has(diff.id)) continue;
      const dist = Math.hypot(x - diff.x, y - diff.y);
      if (dist <= diff.r && dist < bestDist) { best = diff; bestDist = dist; }
    }
    return best;
  }

  // A tap on either panel. Returns an event describing what happened.
  tap(x, y) {
    if (this.state !== 'playing') return { kind: 'ignored' };
    const diff = this.diffAt(x, y);
    if (!diff) {
      this.mistakes += 1;
      this.streak = 0;
      this.score = Math.max(0, this.score - 40);
      if (this.timed) this.timeLeft = Math.max(0, this.timeLeft - this.mode.mistakeSeconds);
      this.lastMiss = { x, y };
      if (this.timed && this.timeLeft <= 0) this.state = 'lost';
      return { kind: 'miss', mistakes: this.mistakes, penalty: this.mode.mistakeSeconds };
    }
    this.found.add(diff.id);
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const points = Math.round(120 * this.multiplier) + (this.hinted.has(diff.id) ? 0 : 30);
    this.score += points;
    if (this.remaining === 0) {
      this.state = 'won';
      if (this.timed) this.score += Math.round(this.timeLeft) * 4; // time bonus
    }
    return { kind: 'found', diff, points, remaining: this.remaining, won: this.state === 'won' };
  }

  // Spend a hint: reveal one unfound difference (the one hiding longest in
  // deal order). Costs score; returns the diff or null.
  hint() {
    if (this.state !== 'playing' || this.hintsLeft <= 0) return null;
    const diff = this.dealt.find((d) => !this.found.has(d.id));
    if (!diff) return null;
    this.hintsLeft -= 1;
    this.hinted.add(diff.id);
    this.score = Math.max(0, this.score - 90);
    return diff;
  }

  tick(seconds) {
    if (this.state !== 'playing') return;
    this.elapsed += seconds;
    if (this.timed) {
      this.timeLeft = Math.max(0, this.timeLeft - seconds);
      if (this.timeLeft <= 0 && this.remaining > 0) this.state = 'lost';
    }
  }

  pause() { if (this.state === 'playing') this.state = 'paused'; }
  resume() { if (this.state === 'paused') this.state = 'playing'; }

  // 1–3 stars for a win: clean, quick, unaided hunts earn more.
  stars() {
    if (this.state !== 'won') return 0;
    let stars = 1;
    if (this.mistakes <= 2) stars += 1;
    const usedHint = this.hinted.size > 0;
    const fast = !this.timed || this.timeLeft > this.mode.seconds * 0.35;
    if (!usedHint && fast) stars += 1;
    return Math.min(3, stars);
  }

  summary() {
    return {
      scene: this.scene.id, mode: this.mode.id, seed: this.seed,
      found: this.foundCount, total: this.total, remaining: this.remaining,
      mistakes: this.mistakes, bestStreak: this.bestStreak,
      score: this.score, stars: this.stars(), state: this.state,
      secondsUsed: Math.round(this.elapsed),
    };
  }
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
