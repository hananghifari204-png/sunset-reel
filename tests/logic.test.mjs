// Sunset Reel logic tests — run: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import { LOCATIONS, SPECIES } from '../game/src/data.js';
import {
  biteDelay, biteWindow, buyUpgrade, castDistance, catchCoins, hookQuality,
  locationUnlocked, makeRng, questProgress, reelStep, rollSpecies, rollWeight,
} from '../game/src/logic.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };

check('cast: more power and better rod fly farther, 45 degrees is best', () => {
  assert.ok(castDistance(90, 45, 0) > castDistance(30, 45, 0));
  assert.ok(castDistance(90, 45, 4) > castDistance(90, 45, 0));
  assert.ok(castDistance(90, 45, 0) > castDistance(90, 20, 0));
  assert.ok(castDistance(0, 45, 0) >= 5);
});

check('bite timing: bait shortens wait and widens window', () => {
  const rng = makeRng(42);
  assert.ok(biteDelay(rng, 4) < 2.2);
  assert.ok(biteWindow(4) > biteWindow(0));
  assert.equal(hookQuality(0.1, 0), 'perfect');
  assert.equal(hookQuality(0.4, 0), 'good');
  assert.equal(hookQuality(0.8, 0), 'late');
  assert.equal(hookQuality(2, 0), 'missed');
});

check('species roll stays in-location and bait shifts rarity up', () => {
  const rng = makeRng(7);
  for (let i = 0; i < 500; i++) {
    assert.ok(rollSpecies(rng, 2, 0, 12).locations.includes(2));
  }
  const avgRarity = (bait, dist) => {
    const r = makeRng(99);
    let sum = 0;
    for (let i = 0; i < 4000; i++) sum += rollSpecies(r, 0, bait, dist).rarity;
    return sum / 4000;
  };
  assert.ok(avgRarity(4, 34) > avgRarity(0, 8) + 0.25);
  assert.ok(SPECIES.length >= 12);
  assert.ok(SPECIES.some((s) => s.rarity === 4));
});

check('weight and coins scale with size, perfect hook and combo', () => {
  const rng = makeRng(3);
  const koi = SPECIES.find((s) => s.id === 'emberkoi');
  for (let i = 0; i < 200; i++) {
    const w = rollWeight(rng, koi);
    assert.ok(w >= koi.weightKg[0] && w <= koi.weightKg[1]);
  }
  assert.ok(catchCoins(koi, 2.2, 'good', 0) > catchCoins(koi, 0.7, 'good', 0));
  assert.ok(catchCoins(koi, 1.5, 'perfect', 3) > catchCoins(koi, 1.5, 'good', 0));
});

check('reel fight: patient play lands the fish, greedy holding snaps', () => {
  const fish = SPECIES.find((s) => s.id === 'emberkoi');
  let s = { distance: 20, tension: 20, strugglePhase: 0 };
  let result = null;
  for (let i = 0; i < 60 * 90 && !result; i++) {
    ({ state: s, result } = reelStep(s, 1 / 60, s.tension < 62, fish, 2, 1));
  }
  assert.equal(result, 'caught');

  s = { distance: 30, tension: 20, strugglePhase: 0 };
  result = null;
  const big = SPECIES.find((sp) => sp.id === 'aurora');
  for (let i = 0; i < 60 * 30 && !result; i++) {
    ({ state: s, result } = reelStep(s, 1 / 60, true, big, 0, 0));
  }
  assert.equal(result, 'snapped');

  // Better line = slower tension rise.
  const a = reelStep({ distance: 20, tension: 0, strugglePhase: 1 }, 1, true, fish, 0, 0).state;
  const b = reelStep({ distance: 20, tension: 0, strugglePhase: 1 }, 1, true, fish, 0, 4).state;
  assert.ok(b.tension < a.tension);
});

check('upgrades: buy, refuse when broke, refuse at max', () => {
  const levels = { rod: 0, bait: 0, line: 0 };
  const bought = buyUpgrade(500, levels, 'rod');
  assert.equal(bought.ok, true);
  assert.equal(bought.level, 1);
  assert.ok(bought.coins < 500);
  assert.equal(buyUpgrade(10, levels, 'rod').ok, false);
  assert.equal(buyUpgrade(99999, { rod: 4 }, 'rod').reason, 'maxed');
});

check('locations unlock by catches; quests complete once', () => {
  assert.equal(locationUnlocked(LOCATIONS[0], 0), true);
  assert.equal(locationUnlocked(LOCATIONS[1], 7), false);
  assert.equal(locationUnlocked(LOCATIONS[1], 8), true);
  assert.equal(locationUnlocked(LOCATIONS[2], 20), true);
  const q = { kind: 'rare', goal: 1 };
  const rare = SPECIES.find((s) => s.rarity === 3);
  assert.equal(questProgress(q, 0, { coins: 10, species: rare, quality: 'good' }).completed, true);
  assert.equal(questProgress(q, 1, { coins: 10, species: rare, quality: 'good' }).completed, false);
});

console.log(`\n${passed}/7 logic tests passed`);
