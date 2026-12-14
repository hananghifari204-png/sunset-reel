// Sunset Reel — game state machine and input (keyboard, mouse, touch).
// Loop: charge & cast -> wait for the bite -> hook on "!" -> reel fight -> catch card,
// with coins, upgrades, a species journal, quests and three unlockable waters.

import { LOCATIONS, QUESTS, SPECIES, WEATHERS } from './data.js';
import {
  biteDelay, biteWindow, buyUpgrade, castDistance, catchCoins, clamp, hookQuality,
  locationUnlocked, makeRng, questProgress, reelStep, rollSpecies, rollWeight,
} from './logic.js';
import { drawFrame, distanceToX, hudButtons, mapButtons, shopButtons, WATER_Y, W, H } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rng = makeRng(Number(params.get('seed') ?? 7) || 7);

function ambientFish(locationIdx, count = 7) {
  const pool = SPECIES.filter((s) => s.locations.includes(locationIdx));
  return Array.from({ length: count }, (_, i) => ({
    x: 460 + rng() * 760,
    y: 512 + rng() * 150,
    size: 56 + rng() * 66,
    dir: rng() > 0.5 ? 1 : -1,
    speed: 14 + rng() * 26,
    phase: rng() * 9,
    species: pool[i % pool.length],
  }));
}

const state = {
  screen: 'title',
  panel: 'none',
  paused: false,
  muted: false,
  locationIdx: 0,
  weatherIdx: 2, // golden hour
  coins: 60,
  score: 0,
  dayEarned: 0,
  totalCatches: 0,
  combo: 0,
  questIdx: 0,
  questProgress: 0,
  levels: { rod: 0, bait: 0, line: 0 },
  journal: {},
  phase: 'ready', // ready | casting | waiting | bite | reeling | caught
  charging: false,
  power: 0,
  powerDir: 1,
  angle: 45,
  castDist: 0,
  bobber: { x: 0, y: 0, visible: false },
  castAnim: null,
  waitT: 0,
  biteIn: 0,
  biteT: 0,
  hooked: null,
  hookQuality: 'good',
  reel: { distance: 0, tension: 0, strugglePhase: 0 },
  fishJump: 0,
  jumpCooldown: 2,
  approachFish: null,
  catchCard: null,
  message: '',
  messageT: 0,
  ambientFish: ambientFish(0),
  ripples: [],
  particles: [],
  holding: false,
  reelTickT: 0,
};

function say(message, seconds = 2.6) {
  state.message = message;
  state.messageT = seconds;
  statusEl.textContent = message;
}

function splash(x, count = 22) {
  state.ripples.push({ x, age: 0 });
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (rng() - 0.5) * 26,
      y: WATER_Y + 4,
      vx: (rng() - 0.5) * 190,
      vy: -(90 + rng() * 230),
      r: 2 + rng() * 3.4,
      age: 0,
    });
  }
}

function toReady() {
  state.phase = 'ready';
  state.charging = false;
  state.power = 0;
  state.bobber.visible = false;
  state.hooked = null;
  state.approachFish = null;
  state.catchCard = null;
}

function startCast() {
  state.castDist = castDistance(state.power, state.angle, state.levels.rod);
  const targetX = distanceToX(state.castDist);
  state.castAnim = {
    t: 0,
    dur: 0.72,
    fromX: 560, fromY: 236,
    toX: targetX, toY: WATER_Y + 6,
  };
  state.bobber = { x: 560, y: 236, visible: true };
  state.phase = 'casting';
  state.charging = false;
  sfx.cast();
  say(`Cast ${state.castDist} m!`, 1.4);
}

function landBobber() {
  state.phase = 'waiting';
  state.bobber.y = WATER_Y + 6;
  splash(state.bobber.x, 26);
  sfx.splash();
  const weather = WEATHERS[state.weatherIdx];
  state.biteIn = biteDelay(rng, state.levels.bait, weather.biteRate);
  state.waitT = 0;
  const species = rollSpecies(rng, state.locationIdx, state.levels.bait, state.castDist);
  state.approachFish = {
    species,
    x: state.bobber.x + (rng() > 0.5 ? 260 : -240),
    y: 540 + rng() * 70,
  };
}

function startBite() {
  state.phase = 'bite';
  state.biteT = 0;
  splash(state.bobber.x, 14);
  sfx.bite();
}

function hookFish() {
  const quality = hookQuality(state.biteT, state.levels.bait);
  if (quality === 'missed') {
    say('Too slow — it got away! 🐟💨');
    sfx.escape();
    toReady();
    return;
  }
  state.hookQuality = quality;
  state.hooked = state.approachFish.species;
  state.phase = 'reeling';
  state.reel = { distance: state.castDist, tension: quality === 'perfect' ? 12 : 26, strugglePhase: rng() * 6 };
  state.bobber.y = WATER_Y + 6;
  splash(state.bobber.x, 30);
  sfx.hook();
  say(quality === 'perfect' ? '✨ PERFECT HOOK!' : 'Hooked! Reel it in! 🎣', 1.8);
}

function landCatch() {
  const species = state.hooked;
  const weightKg = rollWeight(rng, species);
  if (state.hookQuality === 'perfect') state.combo += 1;
  else state.combo = 0;
  const coins = catchCoins(species, weightKg, state.hookQuality, state.combo);
  const isNew = !state.journal[species.id];
  const entry = state.journal[species.id] ?? { count: 0, best: 0 };
  entry.count += 1;
  entry.best = Math.max(entry.best, weightKg);
  state.journal[species.id] = entry;
  state.coins += coins;
  state.dayEarned += coins;
  state.score += coins + species.rarity * 25;
  state.totalCatches += 1;
  state.catchCard = { species, weightKg, coins, quality: state.hookQuality, isNew };
  state.phase = 'caught';
  state.bobber.visible = false;
  splash(430, 34);
  sfx.fanfare(species.rarity >= 2);
  sfx.coin();
  say(`Caught ${species.name}! +${coins} 🪙`, 3);

  const quest = QUESTS[state.questIdx % QUESTS.length];
  const result = questProgress(quest, state.questProgress, { coins, species, quality: state.hookQuality });
  state.questProgress = result.progress;
  if (result.completed) {
    state.coins += quest.reward;
    state.dayEarned += quest.reward;
    say(`🎯 Quest complete! +${quest.reward} 🪙`, 3.4);
    state.questIdx += 1;
    state.questProgress = 0;
  }
  // Weather drifts as the day goes on.
  if (state.totalCatches % 4 === 0) state.weatherIdx = Math.floor(rng() * WEATHERS.length);
}

function press() {
  if (state.screen === 'title') {
    state.screen = 'play';
    say('Hold to charge your cast! 🎣');
    return;
  }
  if (state.paused || state.panel !== 'none') return;
  if (state.phase === 'ready' && !state.charging) {
    state.charging = true;
    state.power = 0;
    state.powerDir = 1;
  } else if (state.phase === 'waiting') {
    say('Too soon — you scared it off! 😱');
    sfx.escape();
    toReady();
  } else if (state.phase === 'bite') {
    hookFish();
  } else if (state.phase === 'caught') {
    toReady();
  }
}

function release() {
  if (state.screen !== 'play' || state.paused || state.panel !== 'none') return;
  if (state.phase === 'ready' && state.charging) startCast();
}

function togglePanel(panel) {
  state.panel = state.panel === panel ? 'none' : panel;
  sfx.plip();
}

function handleClick(x, y) {
  if (state.screen === 'title') { press(); return; }
  for (const btn of hudButtons()) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      togglePanel(btn.id);
      return;
    }
  }
  if (state.panel === 'shop') {
    for (const btn of shopButtons(state)) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        const result = buyUpgrade(state.coins, state.levels, btn.trackId);
        if (result.ok) {
          state.coins = result.coins;
          state.levels[btn.trackId] = result.level;
          sfx.buy();
          say('Upgrade bought! ✨', 1.8);
        } else {
          sfx.denied();
          say(result.reason === 'maxed' ? 'Already max level ★' : 'Not enough coins 🪙', 1.8);
        }
        return;
      }
    }
    return;
  }
  if (state.panel === 'map') {
    for (const btn of mapButtons()) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        const loc = LOCATIONS[btn.index];
        if (locationUnlocked(loc, state.totalCatches)) {
          state.locationIdx = btn.index;
          state.ambientFish = ambientFish(btn.index);
          state.panel = 'none';
          toReady();
          sfx.splash();
          say(`📍 ${loc.name}`, 2.2);
        } else {
          sfx.denied();
          say(`🔒 Catch ${loc.unlockCatches} fish to unlock ${loc.name}`, 2.2);
        }
        return;
      }
    }
    return;
  }
  if (state.panel === 'journal') return;
  press();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const { x, y } = canvasPos(event);
  const onButton = hudButtons().some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (onButton || state.panel !== 'none' || state.screen === 'title') {
    handleClick(x, y);
  } else {
    state.holding = true;
    press();
  }
});
window.addEventListener('pointerup', () => {
  if (state.holding) release();
  state.holding = false;
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    state.holding = true;
    if (state.panel === 'none') press();
  } else if (key === 'arrowleft') state.angle = clamp(state.angle - 5, 20, 70);
  else if (key === 'arrowright') state.angle = clamp(state.angle + 5, 20, 70);
  else if (key === 's') togglePanel('shop');
  else if (key === 'j') togglePanel('journal');
  else if (key === 'l') togglePanel('map');
  else if (key === 'm') { state.muted = !isMuted(); setMuted(state.muted); }
  else if (key === 'p' || key === 'escape') state.paused = !state.paused;
  else if (key === 'r' && state.screen === 'play') { toReady(); say('Line reeled in. Cast again!'); }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') {
    if (state.holding) release();
    state.holding = false;
  }
});

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// ------------------------------------------------- deterministic screenshot states
// ?shot=hero|gameplay|rare|shop freezes a rich, stable scene for the dossier screenshots.
function setupShot(name) {
  state.screen = 'play';
  state.coins = 1240;
  state.score = 3860;
  state.dayEarned = 2180;
  state.totalCatches = 23;
  state.combo = 3;
  state.questIdx = 2;
  state.questProgress = 0;
  state.levels = { rod: 2, bait: 2, line: 1 };
  state.journal = {
    sunperch: { count: 5, best: 0.8 }, reedminnow: { count: 4, best: 0.4 },
    muddycarp: { count: 3, best: 2.1 }, duskbream: { count: 3, best: 1.6 },
    emberkoi: { count: 2, best: 1.9 }, mosstrout: { count: 2, best: 1.4 },
    glasspike: { count: 2, best: 3.1 }, ambersturgeon: { count: 1, best: 6.4 },
    solargoldfish: { count: 1, best: 3.2 },
  };
  if (name === 'hero') {
    // Cover: golden fish leaping on a taut line at sunset, tension meter up.
    state.locationIdx = 0;
    state.phase = 'reeling';
    state.hooked = SPECIES.find((s) => s.id === 'solargoldfish');
    state.castDist = 24;
    state.bobber = { x: distanceToX(17), y: WATER_Y + 6, visible: true };
    state.reel = { distance: 17.4, tension: 62, strugglePhase: 1.2 };
    state.fishJump = 0.55;
    state.ambientFish = ambientFish(0, 8);
    say('✨ PERFECT HOOK!', 99);
  } else if (name === 'gameplay') {
    // Emerald River: bobber down, "!" bite window, curious trout closing in.
    state.locationIdx = 1;
    state.weatherIdx = 1;
    state.phase = 'bite';
    state.castDist = 19;
    state.bobber = { x: distanceToX(19), y: WATER_Y + 6, visible: true };
    state.approachFish = { species: SPECIES.find((s) => s.id === 'mosstrout'), x: distanceToX(19) - 120, y: 528 };
    state.ambientFish = ambientFish(1, 8);
  } else if (name === 'rare') {
    // Starlight Sea: legendary catch card over the moonlit water.
    state.locationIdx = 2;
    state.phase = 'caught';
    const species = SPECIES.find((s) => s.id === 'aurora');
    state.catchCard = { species, weightKg: 14.6, coins: 1485, quality: 'perfect', isNew: true };
    state.journal.aurora = { count: 1, best: 14.6 };
    state.ambientFish = ambientFish(2, 8);
  } else if (name === 'shop') {
    // Tackle shop: upgrade tracks, pips, prices and the day's earnings.
    state.locationIdx = 0;
    state.panel = 'shop';
    state.coins = 1240;
    state.ambientFish = ambientFish(0, 6);
  }
}
if (shot) setupShot(shot);

let last = performance.now();
let elapsed = shot ? 2.4 : 0;

function update(dt) {
  if (state.messageT > 0) state.messageT -= dt;
  for (const f of state.ambientFish) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 420) f.dir = 1;
  }
  state.ripples = state.ripples.filter((r) => (r.age += dt) < 1.4);
  state.particles = state.particles.filter((p) => {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
    return p.age < 0.9 && p.y < WATER_Y + 30;
  });
  if (state.paused || state.screen !== 'play' || state.panel !== 'none' || shot) return;

  if (state.phase === 'ready' && state.charging) {
    state.power += state.powerDir * dt * 95;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting') {
    const a = state.castAnim;
    a.t += dt;
    const k = Math.min(1, a.t / a.dur);
    state.bobber.x = a.fromX + (a.toX - a.fromX) * k;
    state.bobber.y = a.fromY + (a.toY - a.fromY) * k - Math.sin(k * Math.PI) * 150;
    if (k >= 1) landBobber();
  } else if (state.phase === 'waiting') {
    state.waitT += dt;
    const a = state.approachFish;
    if (a) {
      const dx = state.bobber.x - a.x;
      a.x += clamp(dx, -1, 1) * Math.min(Math.abs(dx), dt * 90);
      a.y += (WATER_Y + 66 - a.y) * dt * 0.8;
      if (state.waitT > 0.9 && rng() < dt * 0.5) splash(state.bobber.x + (rng() - 0.5) * 60, 5);
    }
    if (state.waitT >= state.biteIn) startBite();
  } else if (state.phase === 'bite') {
    state.biteT += dt;
    if (state.biteT > biteWindow(state.levels.bait)) {
      say('It stole the bait! 🪱💨');
      sfx.escape();
      state.combo = 0;
      toReady();
    }
  } else if (state.phase === 'reeling') {
    const { state: next, result } = reelStep(
      state.reel, dt, state.holding, state.hooked, state.levels.rod, state.levels.line,
    );
    state.reel = next;
    state.bobber.x = distanceToX(next.distance);
    state.jumpCooldown -= dt;
    if (state.fishJump > 0) state.fishJump = Math.max(0, state.fishJump - dt * 1.5);
    else if (state.jumpCooldown <= 0 && next.distance < 20) {
      state.fishJump = 1;
      state.jumpCooldown = 1.6 + rng() * 1.8;
      splash(state.bobber.x, 18);
      sfx.splash();
    }
    if (state.holding) {
      state.reelTickT -= dt;
      if (state.reelTickT <= 0) { sfx.reelTick(); state.reelTickT = 0.09; }
    }
    if (result === 'snapped') {
      say('💥 Line snapped! Upgrade your line in the shop.');
      sfx.snap();
      state.combo = 0;
      toReady();
    } else if (result === 'caught') {
      landCatch();
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) elapsed += dt;
  update(shot ? 0 : dt);
  drawFrame(ctx, state, elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
