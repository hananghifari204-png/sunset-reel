[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hananghifari204-png/sunset-reel/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hananghifari204-png/sunset-reel/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# 🌅 Sunset Reel — Golden Hour Fishing

A complete, original fishing game that plays **offline in a desktop browser** from its own
static files — no network, no build step, no image or audio assets. Every scene is drawn in
code on a canvas (sunset lake, pine river, moonlit sea) and every sound is generated live
with WebAudio.

![Sunset Reel hero shot](screenshots/1-hero.jpg)

## The loop

1. **Charge & cast** — hold SPACE (or press-and-hold mouse/touch) to fill the power meter,
   release to throw. ←/→ adjusts your aim angle; farther casts reach rarer fish.
2. **Wait for the bite** — a curious fish circles your bobber. Press too early and you scare
   it off. When the red **!** pops, press instantly: a reaction under 0.28 s is a
   *perfect hook* (+50% coins, builds your 🔥 combo).
3. **Fight the reel** — hold to reel the fish in, but watch the **line tension** meter:
   fish surge in bursts, and reeling into a surge can snap your line. Ease off, let the
   tension fall, then wind again. Big fish leap clear of the water on the way in.
4. **Count the catch** — every fish lands on a catch card with species, rarity stars,
   weight and coins, and is logged in your **catch journal** with its best weight.

## What's inside

- **15 original species** across 5 rarities (Common → ★★★★★ LEGENDARY), from the humble
  Reed Minnow to the Solar Goldfish, the Old King of Reeds and the Aurora Leviathan —
  each with its own colours, weight range, coin value and fighting strength.
- **3 unlockable waters** — Sunset Lake, Emerald River (8 catches) and Starlight Sea
  (20 catches) — each with its own palette, scenery and species pool.
- **Tackle shop** — 3 upgrade tracks × 5 levels (rod, bait, line) with real effects:
  longer casts and faster reeling, quicker bites and rarer fish, slower tension rise.
  The shop also shows what the day was worth so far.
- **Quests** — rotating targets (catch counts, coin earnings, rare fish, perfect hooks)
  that pay bonus coins.
- **Living water** — drifting clouds, birds, a bobbing rowboat, a lighthouse beam, reeds,
  lily pads, ambient fish under the surface, splashes, ripples and changing weather that
  affects bite rates.
- **Controls** — keyboard (SPACE, ←/→, S shop, J journal, L map, M mute, P pause, R reset
  line), mouse and touch; responsive 16:9 stage.
- **Generated sound** — cast whoosh, splashes, bite alarm, reel clicks, line snap and
  catch fanfares, all synthesized; M mutes.

## Screenshots

| | |
|---|---|
| `screenshots/1-hero.jpg` | Cover: a Solar Goldfish leaping on a taut line at sunset, tension meter up |
| `screenshots/2-gameplay.jpg` | Emerald River: bobber down, "!" bite window, trout closing in |
| `screenshots/3-rare-catch.jpg` | Starlight Sea: ★★★★★ Aurora Leviathan catch card, journal + day earnings |
| `screenshots/4-shop.jpg` | Tackle shop: upgrade tracks, levels, prices and day earnings |

Deterministic screenshot states are built in: open `game/index.html?shot=hero`,
`?shot=gameplay`, `?shot=rare` or `?shot=shop` (see `shots.json`).

## Run / test

```sh
# Play: serve game/ statically (or open game/index.html) in Chrome — fully offline.
python3 -m http.server -d game 8080   # then http://localhost:8080

# Logic tests (cast, bite timing, reel fight, species rolls, upgrades, quests):
node tests/logic.test.mjs

# Hand-in program (Node 22): copies game/ + screenshots/ and writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — hand-in program (Node 22, standard library only)
- `vendor/makefun-game.ts` — make.fun kit library, copied unchanged
- `game/index.html` — the page; `game/src/` holds the game as ES modules:
  `data.js` (species/locations/upgrades/quests), `logic.js` (pure, unit-tested rules),
  `render.js` (all canvas drawing), `audio.js` (generated WebAudio), `main.js`
  (state machine + input)
- `screenshots/` — 4 renders, 1280×720; the first by name is the cover
- `tests/logic.test.mjs` — automated logic tests
- `LICENSE` — MIT
