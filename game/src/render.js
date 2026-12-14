// Sunset Reel — all drawing: layered canvas scenery, angler, fish, HUD and panels.
// Everything is drawn with code (no image assets), so the game runs fully offline.

import { LOCATIONS, RARITIES, SPECIES, UPGRADES, QUESTS, WEATHERS } from './data.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const DOCK_X = 372;          // right edge of the dock
export const ANGLER = { x: 238, feetY: 478 };

export function distanceToX(distanceM) {
  return 452 + Math.min(1, Math.max(0, (distanceM - 5) / 36)) * 740;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(12,16,38,0.82)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,211,77,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function textShadow(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  text(ctx, str, x, y, size, color, align, weight);
  ctx.restore();
}

// ---------------------------------------------------------------- scenery

function drawSky(ctx, loc, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  loc.sky.forEach((c, i) => g.addColorStop(i / (loc.sky.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  if (loc.night) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % 330;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i));
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(x, y, i % 7 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun / moon with halo.
  const sunX = loc.night ? 1010 : 880;
  const sunY = WATER_Y * loc.sunY + (loc.night ? 0 : 60);
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
  halo.addColorStop(0, loc.night ? 'rgba(220,230,255,0.5)' : 'rgba(255,190,90,0.75)');
  halo.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = loc.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, loc.night ? 44 : 58, 0, Math.PI * 2);
  ctx.fill();
  if (loc.night) {
    ctx.fillStyle = 'rgba(180,195,235,0.5)';
    [[-14, -8, 9], [16, 12, 7], [4, -20, 5]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(sunX + dx, sunY + dy, r, 0, Math.PI * 2); ctx.fill();
    });
  }

  // Drifting clouds.
  ctx.fillStyle = loc.night ? 'rgba(30,40,90,0.75)' : 'rgba(255,214,190,0.85)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + t * (6 + i * 2)) % (W + 320)) - 160;
    const cy = 56 + (i % 3) * 52;
    const s = 0.8 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 6, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 8, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds.
  if (!loc.night) {
    ctx.strokeStyle = 'rgba(40,25,60,0.8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 310 + t * 26) % (W + 160)) - 80;
      const by = 92 + (i % 3) * 34 + Math.sin(t * 2 + i) * 5;
      const flap = Math.sin(t * 7 + i * 1.7) * 7;
      ctx.beginPath();
      ctx.moveTo(bx - 15, by + flap);
      ctx.quadraticCurveTo(bx - 5, by - 6, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 6, bx + 15, by + flap);
      ctx.stroke();
    }
  }
}

function drawLand(ctx, loc) {
  // Far mountain ridge.
  ctx.fillStyle = loc.far;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const peaks = [[0, 330], [150, 240], [300, 320], [470, 205], [640, 315], [820, 230], [990, 330], [1140, 250], [1280, 330]];
  peaks.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  if (!loc.night && !loc.trees) {
    ctx.fillStyle = 'rgba(255,240,220,0.85)';
    [[470, 205], [820, 230], [150, 240]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 34);
      ctx.lineTo(x + 9, y + 26); ctx.lineTo(x, y + 38); ctx.lineTo(x - 10, y + 25);
      ctx.closePath(); ctx.fill();
    });
  }
  // Near shore / pine forest silhouette.
  ctx.fillStyle = loc.near;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 392);
  ctx.quadraticCurveTo(320, 356, 660, 398);
  ctx.quadraticCurveTo(980, 430, W, 396);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  if (loc.trees) {
    ctx.fillStyle = '#123f2a';
    for (let i = 0; i < 26; i++) {
      const x = 24 + i * 50 + (i % 3) * 9;
      const base = 402 - Math.sin(i * 1.3) * 14;
      const h = 74 + (i % 4) * 18;
      ctx.beginPath();
      ctx.moveTo(x - 17, base); ctx.lineTo(x, base - h); ctx.lineTo(x + 17, base);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(x - 3, base - 4, 6, 12);
    }
  } else {
    // Distant lighthouse on the right point (sunset + night).
    const lx = 1188, ly = 396;
    ctx.fillStyle = loc.night ? '#2a3568' : '#5a3a5e';
    ctx.beginPath();
    ctx.moveTo(lx - 16, ly); ctx.lineTo(lx - 10, ly - 84); ctx.lineTo(lx + 10, ly - 84); ctx.lineTo(lx + 16, ly);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(lx - 8, ly - 98, 16, 15);
    ctx.fillStyle = loc.night ? 'rgba(255,233,168,0.20)' : 'rgba(255,233,168,0.12)';
    ctx.beginPath();
    ctx.moveTo(lx - 6, ly - 92); ctx.lineTo(lx - 260, ly - 40); ctx.lineTo(lx - 260, ly + 6);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, loc, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, loc.water[0]);
  g.addColorStop(1, loc.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun/moon reflection column.
  const rx = loc.night ? 1010 : 880;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 6.2;
    const spread = 26 + i * 3.4;
    const x = rx + Math.sin(t * 2.2 + i * 1.7) * spread * 0.55;
    const w = 18 + (i % 5) * 13 + Math.sin(t * 3 + i) * 8;
    ctx.fillStyle = loc.sparkle;
    ctx.globalAlpha = Math.max(0.05, 0.55 - i * 0.011);
    rr(ctx, x - w / 2, y, w, 3.4, 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Animated wave strokes.
  ctx.lineCap = 'round';
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 22 + row * 38;
    ctx.strokeStyle = `rgba(255,255,255,${0.20 - row * 0.02})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const x = ((i * 170 + row * 63 + t * (14 + row * 5)) % (W + 140)) - 70;
      ctx.beginPath();
      ctx.moveTo(x, y + Math.sin(t * 2 + i + row) * 3);
      ctx.quadraticCurveTo(x + 26, y - 6, x + 54, y + Math.sin(t * 2 + i) * 3);
      ctx.stroke();
    }
  }
  // Lily pads + reeds near the dock.
  ctx.fillStyle = loc.night ? '#1d4a3a' : '#2e8b57';
  [[430, 668, 30], [500, 692, 22], [1218, 676, 34], [1148, 700, 24]].forEach(([x, y, r]) => {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
  });
  ctx.fillStyle = '#ffb7d5';
  ctx.beginPath(); ctx.ellipse(430, 660, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = loc.night ? '#1d4a3a' : '#2e7d4f';
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    const x = 386 + i * 11;
    ctx.beginPath();
    ctx.moveTo(x, 712);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.6 + i) * 7, 640, x + Math.sin(t * 1.6 + i) * 12, 588 - (i % 3) * 16);
    ctx.stroke();
  }
}

/** A stylised fish. dir = 1 faces right, -1 faces left. size = body length px. */
export function drawFish(ctx, x, y, size, species, dir = 1, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const L = size;
  const Hh = size * 0.42;
  const tailSwing = Math.sin(wiggle) * L * 0.10;
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.lineTo(-L * 0.62, -Hh * 0.62 + tailSwing);
  ctx.lineTo(-L * 0.55, 0);
  ctx.lineTo(-L * 0.62, Hh * 0.62 + tailSwing);
  ctx.closePath(); ctx.fill();
  // Body.
  const g = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  g.addColorStop(0, species.body);
  g.addColorStop(0.62, species.body);
  g.addColorStop(1, species.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.62, L * 0.28, -Hh * 0.34);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.08, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.12, L * 0.26, Hh * 0.38);
  ctx.quadraticCurveTo(-L * 0.12, Hh * 0.62, -L * 0.42, 0);
  ctx.fill();
  // Dorsal + pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.95, L * 0.2, -Hh * 0.36);
  ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.18, -Hh * 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.08, Hh * 0.22, L * 0.13, Hh * 0.2, 0.7, 0, Math.PI * 2);
  ctx.fill();
  // Scale arcs + stripe.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1.4, L * 0.016);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-L * 0.05 + i * L * 0.14, 0, Hh * 0.34, -1.1, 1.1);
    ctx.stroke();
  }
  // Eye + mouth.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.14, L * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16203a';
  ctx.beginPath(); ctx.arc(L * 0.375, -Hh * 0.14, L * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(22,32,58,0.55)';
  ctx.lineWidth = Math.max(1.4, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.44, Hh * 0.1, L * 0.06, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawBoatAndDock(ctx, loc, t) {
  // Little rowboat bobbing right of the dock.
  const bx = 560, by = WATER_Y + 26 + Math.sin(t * 1.4) * 4;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(Math.sin(t * 1.4) * 0.03);
  ctx.fillStyle = '#a34a2e';
  ctx.beginPath();
  ctx.moveTo(-74, 0); ctx.lineTo(74, 0); ctx.lineTo(52, 30); ctx.lineTo(-50, 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c96a3f';
  ctx.fillRect(-78, -8, 156, 10);
  ctx.fillStyle = '#7d3a22';
  ctx.fillRect(-40, -2, 80, 7);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(30, -6); ctx.lineTo(86, 26); ctx.stroke();
  // Lantern on the boat.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(-58, -24, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4026'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-58, -8); ctx.lineTo(-58, -34); ctx.stroke();
  ctx.restore();

  // Dock planks + posts.
  ctx.fillStyle = loc.dock;
  ctx.fillRect(0, 470, DOCK_X + 26, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 8; x < DOCK_X + 20; x += 46) ctx.fillRect(x, 470, 4, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.fillRect(0, 470, DOCK_X + 26, 4);
  ctx.fillStyle = '#5e3c20';
  [34, 168, 318, 378].forEach((x) => ctx.fillRect(x, 486, 20, 150));
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  [34, 168, 318, 378].forEach((x) => ctx.fillRect(x, 540, 20, 5));
  // Bucket + tackle box on the dock.
  ctx.fillStyle = '#3f7fbf';
  ctx.beginPath();
  ctx.moveTo(96, 470); ctx.lineTo(104, 434); ctx.lineTo(142, 434); ctx.lineTo(150, 470);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.ellipse(123, 434, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, 123, 430, 44, SPECIES[0], 1, t * 6);
  ctx.fillStyle = '#c0392b';
  rr(ctx, 158, 440, 56, 30, 6); ctx.fill();
  ctx.fillStyle = '#922b21';
  ctx.fillRect(158, 450, 56, 5);
  ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(174, 440); ctx.quadraticCurveTo(186, 428, 198, 440); ctx.stroke();
}

function drawAngler(ctx, state, t) {
  const { x, feetY } = ANGLER;
  const bob = Math.sin(t * 2) * 2;
  const hipY = feetY - 74 + bob;
  const shoulderY = feetY - 128 + bob;
  const lean = state.phase === 'reeling' ? 10 + state.reel.tension * 0.08
    : state.charging ? -8 : 4;
  // Legs + boots.
  ctx.strokeStyle = '#2e4a6b';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 20, feetY - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x + 26, feetY - 6); ctx.stroke();
  ctx.fillStyle = '#4a2f1a';
  rr(ctx, x - 38, feetY - 12, 34, 12, 5); ctx.fill();
  rr(ctx, x + 10, feetY - 12, 36, 12, 5); ctx.fill();
  // Torso (fishing vest).
  ctx.fillStyle = '#e07b39';
  ctx.beginPath();
  ctx.moveTo(x - 24, hipY + 6);
  ctx.quadraticCurveTo(x - 28 + lean * 0.4, shoulderY, x + lean, shoulderY - 4);
  ctx.quadraticCurveTo(x + 30 + lean * 0.4, shoulderY + 6, x + 24, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b85c26';
  rr(ctx, x - 16 + lean * 0.5, shoulderY + 26, 18, 16, 4); ctx.fill();
  rr(ctx, x + 6 + lean * 0.5, shoulderY + 26, 18, 16, 4); ctx.fill();
  // Head + hat.
  const headX = x + 4 + lean;
  const headY = shoulderY - 26;
  ctx.fillStyle = '#f2c094';
  ctx.beginPath(); ctx.arc(headX, headY, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16203a';
  ctx.beginPath(); ctx.arc(headX + 9, headY - 2, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b85c26'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(headX + 8, headY + 6, 7, 0.3, 2.2); ctx.stroke();
  ctx.fillStyle = '#f4c542';
  ctx.beginPath(); ctx.ellipse(headX, headY - 15, 34, 9, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 15, 20, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#d94f30';
  ctx.fillRect(headX - 20, headY - 20, 40, 7);

  // Rod: base in hands, tip bends toward the line target.
  const handX = x + 34 + lean;
  const handY = shoulderY + 34;
  const rodLen = 300 + state.levels.rod * 22;
  const rodAngle = state.phase === 'ready' && state.charging
    ? -0.55 - state.power * 0.004
    : state.phase === 'reeling' ? -0.72 - state.reel.tension * 0.0016
    : -0.62;
  const tipX = handX + Math.cos(rodAngle) * rodLen;
  const tipY = handY + Math.sin(rodAngle) * rodLen;
  const bend = state.phase === 'reeling' ? state.reel.tension * 0.55 : 14;
  const ctrlX = handX + Math.cos(rodAngle) * rodLen * 0.55;
  const ctrlY = handY + Math.sin(rodAngle) * rodLen * 0.55 + bend * 0.4;
  const endX = tipX;
  const endY = tipY + bend;
  // Arms to the rod grip.
  ctx.strokeStyle = '#f2c094';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + 14 + lean, shoulderY + 12); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8 + lean, shoulderY + 18); ctx.lineTo(handX - 22, handY + 16); ctx.stroke();
  ctx.strokeStyle = '#5e3c20';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(handX - 34, handY + 22);
  ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  ctx.stroke();
  ctx.strokeStyle = '#f4c542';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(handX + Math.cos(rodAngle) * rodLen * 0.3, handY + Math.sin(rodAngle) * rodLen * 0.3 + bend * 0.12);
  ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#34495e';
  ctx.beginPath(); ctx.arc(handX - 6, handY + 20, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4c542';
  ctx.beginPath(); ctx.arc(handX - 6, handY + 20, 6, 0, Math.PI * 2); ctx.fill();
  return { tipX: endX, tipY: endY };
}

function drawLineAndBobber(ctx, state, tip, t) {
  const b = state.bobber;
  if (!b.visible) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  if (state.phase === 'reeling' || state.phase === 'casting') {
    ctx.lineTo(b.x, b.y);
  } else {
    const sag = 46;
    ctx.quadraticCurveTo((tip.tipX + b.x) / 2, Math.max(tip.tipY, b.y) + sag, b.x, b.y);
  }
  ctx.stroke();
  if (state.phase === 'reeling') return; // fish drawn separately at line end
  // Bobber.
  const dip = state.phase === 'bite' ? 7 + Math.sin(t * 26) * 3 : Math.sin(t * 2.4) * 2.5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, b.y + dip, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath(); ctx.arc(b.x, b.y + dip, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(b.x - 2, b.y + dip - 20, 4, 12);
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(b.x, b.y + dip - 21, 4, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------- HUD

export function hudButtons() {
  return [
    { id: 'shop', label: '🛒 Shop', x: 872, y: 16, w: 118, h: 44 },
    { id: 'journal', label: '📖 Journal', x: 1000, y: 16, w: 132, h: 44 },
    { id: 'map', label: '🗺 Map', x: 1142, y: 16, w: 122, h: 44 },
  ];
}

function drawHud(ctx, state, t) {
  const loc = LOCATIONS[state.locationIdx];
  const quest = QUESTS[state.questIdx % QUESTS.length];
  panel(ctx, 16, 14, 560, 92);
  text(ctx, '🌅 SUNSET REEL', 36, 40, 27, '#ffd34d');
  text(ctx, `${loc.name} · ${WEATHERS[state.weatherIdx].icon} ${WEATHERS[state.weatherIdx].label}`, 36, 72, 19, '#cfe0ff');
  text(ctx, `🪙 ${state.coins}`, 356, 40, 26, '#ffe9a8');
  text(ctx, `Score ${state.score}`, 356, 72, 19, '#ffffff');
  text(ctx, `🐟 ${state.totalCatches}`, 488, 40, 24, '#a8ecff');
  if (state.combo > 1) text(ctx, `🔥 x${state.combo}`, 488, 72, 19, '#ffb347');

  // Quest strip.
  panel(ctx, 16, 116, 430, 46, 'rgba(12,16,38,0.66)');
  const qFrac = Math.min(1, state.questProgress / quest.goal);
  text(ctx, `🎯 ${quest.text}  ${Math.min(state.questProgress, quest.goal)}/${quest.goal}`, 34, 139, 19, '#ffffff');
  rr(ctx, 300, 128, 128, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
  rr(ctx, 300, 128, 128 * qFrac, 12, 6);
  ctx.fillStyle = '#7fe0a8'; ctx.fill();

  for (const btn of hudButtons()) {
    const active = state.panel === btn.id;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = active ? '#e07b39' : 'rgba(12,16,38,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,211,77,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 20, '#ffffff', 'center');
  }
  text(ctx, state.muted ? '🔇 M' : '🔊 M', 1236, 84, 18, '#cfe0ff', 'right');
  text(ctx, '⏸ P', 1168, 84, 18, '#cfe0ff', 'right');

  // Context prompt / meters at the bottom (hidden while a panel is open).
  if (state.panel !== 'none') {
    // panel covers the prompt area
  } else if (state.phase === 'ready') {
    if (state.charging) {
      panel(ctx, 440, 612, 400, 74);
      text(ctx, 'CAST POWER', 640, 634, 19, '#ffd34d', 'center');
      rr(ctx, 470, 650, 340, 20, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
      const g = ctx.createLinearGradient(470, 0, 810, 0);
      g.addColorStop(0, '#7fe0a8'); g.addColorStop(0.6, '#ffd34d'); g.addColorStop(1, '#ff5a3c');
      rr(ctx, 470, 650, 340 * (state.power / 100), 20, 10);
      ctx.fillStyle = g; ctx.fill();
    } else {
      panel(ctx, 330, 626, 620, 60, 'rgba(12,16,38,0.66)');
      text(ctx, 'Hold SPACE / press & hold to charge — release to cast!  ←/→ aim', 640, 656, 21, '#ffffff', 'center');
    }
  } else if (state.phase === 'waiting') {
    panel(ctx, 430, 626, 420, 60, 'rgba(12,16,38,0.66)');
    text(ctx, '🎣 Waiting for a bite… watch the bobber', 640, 656, 21, '#ffffff', 'center');
  } else if (state.phase === 'bite') {
    const pulse = 1 + Math.sin(t * 18) * 0.06;
    ctx.save();
    ctx.translate(state.bobber.x, state.bobber.y - 86);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e63b2e';
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, '!', 0, 2, 46, '#ffffff', 'center', 900);
    ctx.restore();
    panel(ctx, 460, 626, 360, 60, 'rgba(120,16,10,0.85)');
    text(ctx, '⚡ BITE! Press SPACE NOW!', 640, 656, 24, '#ffe9a8', 'center', 900);
  } else if (state.phase === 'reeling') {
    panel(ctx, 390, 596, 500, 96);
    text(ctx, `🎣 ${state.hooked.name} — ${state.reel.distance.toFixed(1)} m`, 640, 620, 21, '#ffffff', 'center');
    text(ctx, 'LINE TENSION', 430, 652, 16, '#ffd34d');
    rr(ctx, 430, 664, 420, 18, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
    const tension = state.reel.tension;
    const g = ctx.createLinearGradient(430, 0, 850, 0);
    g.addColorStop(0, '#7fe0a8'); g.addColorStop(0.65, '#ffd34d'); g.addColorStop(1, '#ff3b2e');
    rr(ctx, 430, 664, 420 * (tension / 100), 18, 9);
    ctx.fillStyle = g; ctx.fill();
    if (tension > 78) textShadow(ctx, '⚠ EASE OFF!', 640, 560, 30, '#ff5a3c');
    else text(ctx, 'Hold to reel · release when it surges', 640, 652 - 0, 1, 'rgba(0,0,0,0)', 'center');
  }

  if (state.message && state.messageT > 0) {
    const a = Math.min(1, state.messageT);
    ctx.globalAlpha = a;
    textShadow(ctx, state.message, 640, 196, 34, '#ffe9a8');
    ctx.globalAlpha = 1;
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(5,8,24,0.55)';
    ctx.fillRect(0, 0, W, H);
    textShadow(ctx, '⏸ PAUSED', 640, 330, 54, '#ffffff');
    text(ctx, 'Press P to resume', 640, 382, 24, '#cfe0ff', 'center');
  }
}

// ---------------------------------------------------------------- panels

export function shopButtons(state) {
  return UPGRADES.map((track, i) => ({
    id: `buy-${track.id}`, trackId: track.id,
    x: 856, y: 238 + i * 118, w: 150, h: 52,
    level: state.levels[track.id],
  }));
}

function drawShop(ctx, state) {
  panel(ctx, 196, 128, 888, 500);
  text(ctx, '🛒 Tackle Shop', 236, 172, 34, '#ffd34d');
  text(ctx, `🪙 ${state.coins} coins · Day earnings: ${state.dayEarned} 🪙`, 1044, 172, 22, '#ffe9a8', 'right');
  UPGRADES.forEach((track, i) => {
    const y = 216 + i * 118;
    const level = state.levels[track.id];
    rr(ctx, 232, y, 816, 100, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    text(ctx, `${track.icon} ${track.name}`, 256, y + 30, 26, '#ffffff');
    text(ctx, track.levels[level], 256, y + 64, 21, '#a8ecff');
    text(ctx, track.blurb, 520, y + 30, 19, '#cfe0ff');
    for (let p = 0; p < 5; p++) {
      rr(ctx, 520 + p * 44, y + 52, 36, 16, 8);
      ctx.fillStyle = p <= level ? '#ffd34d' : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }
    const btn = shopButtons(state)[i];
    const maxed = level >= 4;
    const cost = maxed ? null : track.costs[level + 1];
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = maxed ? '#3a4468' : state.coins >= cost ? '#2e9e5b' : '#6b3a3a';
    ctx.fill();
    text(ctx, maxed ? 'MAX ★' : 'Upgrade', btn.x + btn.w / 2, btn.y + 17, 19, '#ffffff', 'center');
    if (!maxed) text(ctx, `🪙 ${cost}`, btn.x + btn.w / 2, btn.y + 40, 18, '#ffe9a8', 'center');
    else text(ctx, 'best gear!', btn.x + btn.w / 2, btn.y + 40, 16, '#cfe0ff', 'center');
  });
  text(ctx, 'Press S or click Shop again to close', 640, 604, 18, '#8fa3cc', 'center');
}

function drawJournal(ctx, state) {
  panel(ctx, 146, 118, 988, 520);
  const found = SPECIES.filter((s) => (state.journal[s.id]?.count ?? 0) > 0).length;
  text(ctx, '📖 Catch Journal', 186, 160, 34, '#ffd34d');
  text(ctx, `${found}/${SPECIES.length} species · ${state.totalCatches} fish · day worth ${state.dayEarned} 🪙`, 1094, 160, 21, '#ffe9a8', 'right');
  SPECIES.forEach((s, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 182 + col * 188;
    const y = 196 + row * 132;
    const entry = state.journal[s.id];
    rr(ctx, x, y, 172, 116, 12);
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = entry ? RARITIES[s.rarity].color : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (entry) {
      drawFish(ctx, x + 86, y + 40, 104, s, 1, i * 1.3);
      text(ctx, s.name, x + 86, y + 78, 16, '#ffffff', 'center');
      text(ctx, `${'★'.repeat(RARITIES[s.rarity].stars)} ×${entry.count} · best ${entry.best} kg`, x + 86, y + 99, 14, RARITIES[s.rarity].color, 'center');
    } else {
      drawFish(ctx, x + 86, y + 40, 104, { ...s, body: '#2a3358', belly: '#2a3358', fin: '#1c2444' }, 1, 0, 0.8);
      text(ctx, '???', x + 86, y + 78, 18, '#8fa3cc', 'center');
      text(ctx, RARITIES[s.rarity].label, x + 86, y + 99, 14, RARITIES[s.rarity].color, 'center');
    }
  });
  text(ctx, 'Press J or click Journal again to close', 640, 612, 18, '#8fa3cc', 'center');
}

export function mapButtons() {
  return LOCATIONS.map((loc, i) => ({ id: `loc-${i}`, index: i, x: 226 + i * 296, y: 300, w: 264, h: 196 }));
}

function drawMap(ctx, state) {
  panel(ctx, 176, 150, 928, 430);
  text(ctx, '🗺 Fishing Spots', 216, 196, 34, '#ffd34d');
  text(ctx, 'Catch more fish to unlock new waters', 1064, 196, 20, '#cfe0ff', 'right');
  LOCATIONS.forEach((loc, i) => {
    const btn = mapButtons()[i];
    const unlocked = state.totalCatches >= loc.unlockCatches;
    const current = state.locationIdx === i;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 16);
    const g = ctx.createLinearGradient(0, btn.y, 0, btn.y + btn.h);
    g.addColorStop(0, loc.sky[1]);
    g.addColorStop(0.62, loc.sky[3]);
    g.addColorStop(0.63, loc.water[0]);
    g.addColorStop(1, loc.water[1]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = current ? '#ffd34d' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = current ? 5 : 2;
    ctx.stroke();
    ctx.fillStyle = loc.sun;
    ctx.beginPath(); ctx.arc(btn.x + btn.w - 52, btn.y + 52, 24, 0, Math.PI * 2); ctx.fill();
    const preview = SPECIES.find((s) => s.locations.includes(i) && s.rarity >= 2) ?? SPECIES[0];
    drawFish(ctx, btn.x + 84, btn.y + 148, 118, preview, 1, i * 2);
    textShadow(ctx, loc.name, btn.x + btn.w / 2, btn.y + 34, 25, '#ffffff');
    text(ctx, loc.tagline, btn.x + btn.w / 2, btn.y + 62, 16, '#ffffff', 'center');
    if (!unlocked) {
      ctx.fillStyle = 'rgba(5,8,24,0.62)';
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 16); ctx.fill();
      text(ctx, '🔒', btn.x + btn.w / 2, btn.y + 88, 40, '#ffffff', 'center');
      text(ctx, `Catch ${loc.unlockCatches} fish to unlock`, btn.x + btn.w / 2, btn.y + 132, 18, '#ffe9a8', 'center');
      text(ctx, `(${state.totalCatches}/${loc.unlockCatches})`, btn.x + btn.w / 2, btn.y + 158, 17, '#cfe0ff', 'center');
    } else if (current) {
      text(ctx, '📍 You are here', btn.x + btn.w / 2, btn.y + btn.h - 24, 19, '#ffd34d', 'center');
    } else {
      text(ctx, 'Click to travel →', btn.x + btn.w / 2, btn.y + btn.h - 24, 19, '#ffffff', 'center');
    }
  });
  text(ctx, 'Press L or click Map again to close', 640, 548, 18, '#8fa3cc', 'center');
}

function drawCatchCard(ctx, state, t) {
  const card = state.catchCard;
  if (!card) return;
  const { species, weightKg, coins, quality, isNew } = card;
  const rarity = RARITIES[species.rarity];
  // Dim + golden rays for rare catches.
  ctx.fillStyle = 'rgba(5,8,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  if (species.rarity >= 2) {
    ctx.save();
    ctx.translate(640, 330);
    ctx.rotate(t * 0.25);
    ctx.fillStyle = species.rarity >= 4 ? 'rgba(255,211,77,0.20)' : 'rgba(94,200,255,0.16)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(560, -46); ctx.lineTo(560, 46);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  panel(ctx, 340, 128, 600, 440, 'rgba(14,20,48,0.94)');
  text(ctx, quality === 'perfect' ? '✨ PERFECT HOOK! ✨' : '🎉 You caught…', 640, 176, 30, '#ffd34d', 'center', 900);
  if (isNew) {
    rr(ctx, 796, 148, 116, 38, 19);
    ctx.fillStyle = '#e63b2e'; ctx.fill();
    text(ctx, 'NEW!', 854, 168, 22, '#ffffff', 'center', 900);
  }
  drawFish(ctx, 640, 300 + Math.sin(t * 3) * 6, species.rarity >= 3 ? 380 : 320, species, 1, t * 7);
  // Sparkles.
  ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 14; i++) {
    const sx = 430 + ((i * 137) % 420);
    const sy = 216 + ((i * 89) % 170) + Math.sin(t * 4 + i) * 5;
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i));
    ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  textShadow(ctx, species.name, 640, 418, 42, '#ffffff');
  text(ctx, `${'★'.repeat(rarity.stars)} ${rarity.label}`, 640, 458, 24, rarity.color, 'center', 900);
  text(ctx, `⚖ ${weightKg} kg      🪙 +${coins} coins`, 640, 500, 27, '#ffe9a8', 'center');
  text(ctx, `Journal: ${state.journal[species.id]?.count ?? 1} caught · Day earnings ${state.dayEarned} 🪙`, 640, 534, 19, '#cfe0ff', 'center');
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(8,10,32,0.38)';
  ctx.fillRect(0, 0, W, H);
  textShadow(ctx, '🌅 SUNSET REEL', 640, 168, 84, '#ffd34d');
  textShadow(ctx, 'Golden Hour Fishing', 640, 228, 36, '#ffffff');
  panel(ctx, 390, 272, 500, 238);
  const lines = [
    '🎣  Hold SPACE to charge, release to cast',
    '⚡  Press again the instant you see  !',
    '🧵  Hold to reel — ease off when tension spikes',
    '🐟  15 species · 3 waters · tackle upgrades',
    '📖  Fill your journal, chase the legendaries!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 312 + i * 40, 21, '#ffffff', 'center'));
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  ctx.save();
  ctx.translate(640, 592);
  ctx.scale(pulse, pulse);
  rr(ctx, -170, -34, 340, 68, 34);
  ctx.fillStyle = '#e07b39';
  ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '▶  START FISHING', 0, 2, 30, '#ffffff', 'center', 900);
  ctx.restore();
  text(ctx, 'Mouse · Touch · Keyboard — works offline', 640, 662, 18, '#cfe0ff', 'center');
}

// ---------------------------------------------------------------- frame

export function drawFrame(ctx, state, t) {
  const loc = LOCATIONS[state.locationIdx];
  drawSky(ctx, loc, t);
  drawLand(ctx, loc);
  drawWater(ctx, loc, t);

  // Ambient fish silhouettes under the surface.
  for (const f of state.ambientFish) {
    drawFish(ctx, f.x, f.y, f.size, f.species, f.dir, t * 5 + f.phase, 0.55);
  }
  // The curious fish approaching the bobber.
  if (state.approachFish && (state.phase === 'waiting' || state.phase === 'bite')) {
    const a = state.approachFish;
    drawFish(ctx, a.x, a.y, 92, a.species, a.x < state.bobber.x ? 1 : -1, t * 7, 0.92);
  }

  drawBoatAndDock(ctx, loc, t);
  const tip = drawAngler(ctx, state, t);
  drawLineAndBobber(ctx, state, tip, t);

  // Hooked fish on the line (underwater, or leaping).
  if (state.phase === 'reeling' && state.hooked) {
    const b = state.bobber;
    const leap = state.fishJump > 0 ? Math.sin(state.fishJump * Math.PI) : 0;
    const fy = b.y + 54 - leap * 150;
    ctx.save();
    ctx.translate(b.x, fy);
    ctx.rotate(leap * -0.5 + Math.sin(t * 9) * 0.08);
    drawFish(ctx, 0, 0, 150 + state.hooked.rarity * 26, state.hooked, -1, t * 11);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - 40, fy - 8);
    ctx.stroke();
    if (leap > 0.15) {
      ctx.fillStyle = 'rgba(220,245,255,0.9)';
      for (let i = 0; i < 16; i++) {
        const px = b.x + Math.sin(i * 2.4 + t * 6) * (26 + (i % 4) * 12);
        const py = WATER_Y + 12 + ((i * 37 + t * 90) % 54);
        ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Ripples + splash particles.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  for (const r of state.ripples) {
    ctx.globalAlpha = Math.max(0, 0.6 - r.age * 0.5);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(r.x, WATER_Y + 8, 12 + r.age * 46, 4 + r.age * 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(225,248,255,0.95)';
  for (const p of state.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }

  if (state.screen === 'title') {
    drawTitle(ctx, state, t);
    return;
  }
  drawHud(ctx, state, t);
  if (state.panel === 'shop') drawShop(ctx, state);
  else if (state.panel === 'journal') drawJournal(ctx, state);
  else if (state.panel === 'map') drawMap(ctx, state);
  drawCatchCard(ctx, state, t);
}
