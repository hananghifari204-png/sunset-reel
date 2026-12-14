// Sunset Reel — original content data: species, locations, upgrades, quests.
// Every name, colour and number here is invented for this game; no external assets.

export const RARITIES = [
  { id: 'common',    label: 'Common',    color: '#b8c7d9', stars: 1 },
  { id: 'uncommon',  label: 'Uncommon',  color: '#7fe0a8', stars: 2 },
  { id: 'rare',      label: 'Rare',      color: '#5ec8ff', stars: 3 },
  { id: 'epic',      label: 'Epic',      color: '#c792ff', stars: 4 },
  { id: 'legendary', label: 'LEGENDARY', color: '#ffd34d', stars: 5 },
];

// 15 original species. weightKg is [min, max]; coins is the base value before weight scaling.
// locations lists where the species can be hooked; strength drives the reel fight (0..1).
export const SPECIES = [
  { id: 'sunperch',   name: 'Sunperch',        rarity: 0, weightKg: [0.2, 0.9],  coins: 12,  strength: 0.18, body: '#ffb347', belly: '#ffe3ae', fin: '#ff7b54', locations: [0, 1] },
  { id: 'reedminnow', name: 'Reed Minnow',     rarity: 0, weightKg: [0.1, 0.5],  coins: 9,   strength: 0.12, body: '#9fd8c9', belly: '#e6fff4', fin: '#4fae94', locations: [0, 1] },
  { id: 'muddycarp',  name: 'Muddy Carp',      rarity: 0, weightKg: [0.8, 2.6],  coins: 18,  strength: 0.30, body: '#b08954', belly: '#e8cf9f', fin: '#7d5a33', locations: [0, 1] },
  { id: 'duskbream',  name: 'Dusk Bream',      rarity: 1, weightKg: [0.6, 1.9],  coins: 34,  strength: 0.38, body: '#7f9fd4', belly: '#d7e6ff', fin: '#4a6fb5', locations: [0, 2] },
  { id: 'emberkoi',   name: 'Ember Koi',       rarity: 1, weightKg: [0.7, 2.2],  coins: 42,  strength: 0.42, body: '#ff8c5a', belly: '#fff1d6', fin: '#d94f30', locations: [0] },
  { id: 'mosstrout',  name: 'Moss Trout',      rarity: 1, weightKg: [0.5, 1.8],  coins: 40,  strength: 0.46, body: '#6fbf73', belly: '#eaffd9', fin: '#3d8b4f', locations: [1] },
  { id: 'glasspike',  name: 'Glass Pike',      rarity: 2, weightKg: [1.2, 3.8],  coins: 85,  strength: 0.58, body: '#a8ecff', belly: '#ffffff', fin: '#3fa7c4', locations: [1, 2] },
  { id: 'violeteel',  name: 'Violet Eel',      rarity: 2, weightKg: [0.9, 3.0],  coins: 95,  strength: 0.62, body: '#9a6bff', belly: '#e3d4ff', fin: '#5f3dc4', locations: [2] },
  { id: 'coralgrouper', name: 'Coral Grouper', rarity: 2, weightKg: [1.8, 5.5],  coins: 110, strength: 0.66, body: '#ff7d9c', belly: '#ffd9e2', fin: '#d94f70', locations: [2] },
  { id: 'ambersturgeon', name: 'Amber Sturgeon', rarity: 3, weightKg: [3.5, 9.0], coins: 220, strength: 0.78, body: '#e0a83c', belly: '#ffe9b0', fin: '#9c6b1e', locations: [0, 1] },
  { id: 'moonmanta',  name: 'Moon Manta',      rarity: 3, weightKg: [4.0, 11.0], coins: 260, strength: 0.82, body: '#5a6fd6', belly: '#dfe6ff', fin: '#33449c', locations: [2] },
  { id: 'jadewyrm',   name: 'Jade River Wyrm', rarity: 3, weightKg: [2.5, 7.5],  coins: 240, strength: 0.80, body: '#2fbf9a', belly: '#d2fff0', fin: '#177a5e', locations: [1] },
  { id: 'solargoldfish', name: 'Solar Goldfish', rarity: 4, weightKg: [1.5, 4.5], coins: 600, strength: 0.90, body: '#ffd34d', belly: '#fff6c9', fin: '#ff9d2e', locations: [0] },
  { id: 'aurora',     name: 'Aurora Leviathan', rarity: 4, weightKg: [8.0, 20.0], coins: 900, strength: 0.96, body: '#6ff2d4', belly: '#eafffb', fin: '#7a5cff', locations: [2] },
  { id: 'oldking',    name: 'Old King of Reeds', rarity: 4, weightKg: [6.0, 16.0], coins: 800, strength: 0.94, body: '#c9a227', belly: '#f7e7a8', fin: '#6e5410', locations: [1] },
];

export const LOCATIONS = [
  {
    id: 'sunset-lake', name: 'Sunset Lake', tagline: 'Golden hour, gentle water',
    unlockCatches: 0,
    sky: ['#2b2a6b', '#8e3a7d', '#e8604c', '#ffb347'], sun: '#ffd97a', sunY: 0.46,
    far: '#4a3566', near: '#33254d', water: ['#3a4a8c', '#1d2a5e'], sparkle: '#ffd97a',
    dock: '#8a5a33', night: false, trees: false,
  },
  {
    id: 'forest-river', name: 'Emerald River', tagline: 'Pine shade, quick trout',
    unlockCatches: 8,
    sky: ['#7fd4c1', '#b8ecd2', '#eaffd9', '#fff3c4'], sun: '#fff7ae', sunY: 0.20,
    far: '#2e7d5b', near: '#1c5c40', water: ['#2e9e8f', '#14524e'], sparkle: '#d9fff2',
    dock: '#7a4e2a', night: false, trees: true,
  },
  {
    id: 'starlight-sea', name: 'Starlight Sea', tagline: 'Moonlit deep, rare giants',
    unlockCatches: 20,
    sky: ['#050818', '#101b4d', '#27357d', '#4a5aa8'], sun: '#f4f6ff', sunY: 0.18,
    far: '#141c42', near: '#0b1030', water: ['#16265e', '#060d2e'], sparkle: '#cfe0ff',
    dock: '#5e4026', night: true, trees: false,
  },
];

// Three upgrade tracks, five levels each (level index 0 = starter gear).
export const UPGRADES = [
  {
    id: 'rod', name: 'Rod', icon: '🎣',
    levels: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Titan Rod', 'Aurora Rod'],
    costs: [0, 120, 320, 750, 1600],
    blurb: 'Longer casts, faster reeling',
  },
  {
    id: 'bait', name: 'Bait', icon: '🪱',
    levels: ['Bread Crumbs', 'River Worms', 'Glow Lure', 'Spiced Shrimp', 'Moon Pearl Lure'],
    costs: [0, 100, 280, 650, 1400],
    blurb: 'Quicker bites, rarer fish',
  },
  {
    id: 'line', name: 'Line', icon: '🧵',
    levels: ['Cotton Line', 'Braided Line', 'Steel Leader', 'Diamond Line', 'Starlight Line'],
    costs: [0, 110, 300, 700, 1500],
    blurb: 'Tension rises slower, fewer snaps',
  },
];

export const QUESTS = [
  { id: 'catch5',   text: 'Catch 5 fish',            goal: 5,   reward: 80,  kind: 'catch' },
  { id: 'earn300',  text: 'Earn 300 coins',          goal: 300, reward: 100, kind: 'earn' },
  { id: 'rare1',    text: 'Catch a Rare+ fish',      goal: 1,   reward: 150, kind: 'rare' },
  { id: 'perfect2', text: '2 perfect hooks',         goal: 2,   reward: 120, kind: 'perfect' },
  { id: 'catch12',  text: 'Catch 12 fish',           goal: 12,  reward: 200, kind: 'catch' },
  { id: 'earn1000', text: 'Earn 1,000 coins',        goal: 1000, reward: 300, kind: 'earn' },
];

export const WEATHERS = [
  { id: 'calm',   label: 'Calm',        biteRate: 1.0,  icon: '☀' },
  { id: 'breeze', label: 'Breezy',      biteRate: 1.15, icon: '🍃' },
  { id: 'golden', label: 'Golden hour', biteRate: 1.35, icon: '✨' },
  { id: 'mist',   label: 'Light mist',  biteRate: 0.9,  icon: '🌫' },
];
