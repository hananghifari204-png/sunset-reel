// Sunset Reel — pure game logic (no DOM), unit-tested from Node in tests/logic.test.mjs.
// Casting, bite timing, the reel/tension fight, species rolls, coins and upgrades live here.

import { SPECIES, UPGRADES } from './data.js';

/** Deterministic RNG (mulberry32) so screenshot states and tests are stable. */
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Cast distance in metres from charge power (0..100), aim angle and rod level. */
export function castDistance(power, angleDeg, rodLevel) {
  const p = clamp(power, 0, 100) / 100;
  const angleBonus = 1 - Math.abs(angleDeg - 45) / 90; // 45° flies farthest
  return Math.round((6 + p * 26 * angleBonus + rodLevel * 3) * 10) / 10;
}

/** Seconds until a bite: better bait and weather shorten the wait. */
export function biteDelay(rng, baitLevel, weatherRate = 1) {
  const base = 1.4 + rng() * 2.8;
  return Math.max(0.7, base / ((1 + baitLevel * 0.22) * weatherRate));
}

/** How long the "!" bite window stays open, in seconds. */
export function biteWindow(baitLevel) {
  return 0.85 + baitLevel * 0.12;
}

/** Hook quality from reaction time inside the bite window. */
export function hookQuality(reactionSec, baitLevel) {
  if (reactionSec < 0 || reactionSec > biteWindow(baitLevel)) return 'missed';
  if (reactionSec <= 0.28) return 'perfect';
  if (reactionSec <= 0.55) return 'good';
  return 'late';
}

const RARITY_WEIGHT = [100, 46, 18, 6, 1.6];

/**
 * Roll which species takes the bait. Farther casts and better bait shift weight
 * toward rarer fish; only species living in the location can be rolled.
 */
export function rollSpecies(rng, locationIdx, baitLevel, distanceM) {
  const pool = SPECIES.filter((s) => s.locations.includes(locationIdx));
  const farBonus = clamp((distanceM - 14) / 22, 0, 1); // 0 near dock, 1 at max cast
  let total = 0;
  const weights = pool.map((s) => {
    const w = RARITY_WEIGHT[s.rarity] * (1 + s.rarity * (baitLevel * 0.35 + farBonus * 0.9));
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.weightKg;
  // Skew toward the low end so trophy weights stay exciting.
  return Math.round((lo + (hi - lo) * Math.pow(rng(), 1.6)) * 10) / 10;
}

/** Coins for a catch: base value scaled by weight, perfect-hook combo and rarity. */
export function catchCoins(species, weightKg, quality, combo) {
  const [lo, hi] = species.weightKg;
  const sizeFrac = hi > lo ? clamp((weightKg - lo) / (hi - lo), 0, 1) : 0;
  let coins = species.coins * (0.7 + sizeFrac * 1.1);
  if (quality === 'perfect') coins *= 1.5;
  coins *= 1 + Math.min(combo, 8) * 0.05;
  return Math.max(1, Math.round(coins));
}

/**
 * One step of the reel fight.
 * state: { distance (m to dock), tension (0..100), strugglePhase }
 * holding = player is reeling. Returns a new state plus 'caught' | 'snapped' | null.
 */
export function reelStep(state, dt, holding, fish, rodLevel, lineLevel) {
  const phase = state.strugglePhase + dt * (1.6 + fish.strength * 1.8);
  // Fish surges in bursts; reeling into a surge spikes tension.
  const surge = Math.max(0, Math.sin(phase)) ** 2;
  let { distance, tension } = state;
  if (holding) {
    const reelSpeed = (2.6 + rodLevel * 0.55) * (1 - fish.strength * 0.35);
    distance -= reelSpeed * dt * (1 - surge * 0.55);
    tension += dt * (16 + fish.strength * 34 + surge * 42) / (1 + lineLevel * 0.35);
  } else {
    distance += dt * fish.strength * 1.1 * (0.4 + surge); // fish takes line back
    tension -= dt * 38;
  }
  tension = clamp(tension, 0, 100);
  distance = Math.max(0, distance);
  const next = { distance, tension, strugglePhase: phase };
  if (tension >= 100) return { state: next, result: 'snapped' };
  if (distance <= 0) return { state: next, result: 'caught' };
  return { state: next, result: null };
}

export function upgradeCost(trackId, currentLevel) {
  const track = UPGRADES.find((u) => u.id === trackId);
  if (!track || currentLevel >= track.levels.length - 1) return null;
  return track.costs[currentLevel + 1];
}

/** Buy the next level of a track. Returns { ok, coins, level, reason }. */
export function buyUpgrade(coins, levels, trackId) {
  const cost = upgradeCost(trackId, levels[trackId]);
  if (cost === null) return { ok: false, coins, level: levels[trackId], reason: 'maxed' };
  if (coins < cost) return { ok: false, coins, level: levels[trackId], reason: 'too-expensive' };
  return { ok: true, coins: coins - cost, level: levels[trackId] + 1, reason: 'bought' };
}

export function locationUnlocked(location, totalCatches) {
  return totalCatches >= location.unlockCatches;
}

/** Advance a quest; returns progress and whether it just completed. */
export function questProgress(quest, progress, event) {
  let add = 0;
  if (quest.kind === 'catch') add = 1;
  else if (quest.kind === 'earn') add = event.coins;
  else if (quest.kind === 'rare') add = event.species.rarity >= 2 ? 1 : 0;
  else if (quest.kind === 'perfect') add = event.quality === 'perfect' ? 1 : 0;
  const next = progress + add;
  return { progress: next, completed: progress < quest.goal && next >= quest.goal };
}
