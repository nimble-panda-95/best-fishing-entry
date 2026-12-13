// scene.js — the lake itself: sky and water palettes for the four times of
// day, far shore and hills, the dock, reeds, the waterfall, and the angler
// with a bending rod. Everything drawn, nothing loaded.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WATER_Y = 452; // horizon line where water meets the far shore
export const DOCK_END_X = 318;
export const DOCK_Y = 592;
export const ANGLER_X = 272;
export const ANGLER_Y = DOCK_Y; // feet on the dock

const PALETTES = {
  dawn: {
    skyTop: '#5d7fa8', skyMid: '#c9a0a0', skyLow: '#f6c98b', sun: '#ffd9a0',
    sunY: 402, hills: '#4a5d74', hillsFar: '#7186a0',
    waterTop: '#7d9db4', waterDeep: '#33566e', sparkle: 'rgba(255,214,160,',
    cloud: 'rgba(255,226,200,0.5)', stars: 0,
  },
  day: {
    skyTop: '#4a90c9', skyMid: '#8fc3e8', skyLow: '#d8ecf6', sun: '#fff3c4',
    sunY: 120, hills: '#4e7256', hillsFar: '#7ba383',
    waterTop: '#5d9db8', waterDeep: '#24506e', sparkle: 'rgba(255,255,240,',
    cloud: 'rgba(255,255,255,0.75)', stars: 0,
  },
  dusk: {
    skyTop: '#2c2a55', skyMid: '#8a4a6b', skyLow: '#f08a4b', sun: '#ffb347',
    sunY: 428, hills: '#33304f', hillsFar: '#57496b',
    waterTop: '#6b5a7d', waterDeep: '#1e2a47', sparkle: 'rgba(255,170,90,',
    cloud: 'rgba(90,60,110,0.45)', stars: 0.35,
  },
  night: {
    skyTop: '#0b1026', skyMid: '#182242', skyLow: '#2c3a63', sun: '#e8ecf4',
    sunY: 130, hills: '#141c30', hillsFar: '#232f4a',
    waterTop: '#22345c', waterDeep: '#0a1226', sparkle: 'rgba(200,220,255,',
    cloud: 'rgba(30,40,70,0.5)', stars: 1,
  },
};

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function paletteFor(phaseId, blend, nextPhaseId) {
  const a = PALETTES[phaseId];
  if (!blend || !nextPhaseId) return a;
  const b = PALETTES[nextPhaseId];
  const out = { sunY: a.sunY + (b.sunY - a.sunY) * blend, stars: a.stars + (b.stars - a.stars) * blend };
  for (const key of ['skyTop', 'skyMid', 'skyLow', 'sun', 'hills', 'hillsFar', 'waterTop', 'waterDeep']) {
    out[key] = lerpColor(a[key], b[key], blend);
  }
  out.sparkle = blend < 0.5 ? a.sparkle : b.sparkle;
  out.cloud = blend < 0.5 ? a.cloud : b.cloud;
  return out;
}

// Deterministic pseudo-random from an integer, for stars and sparkles that
// must not shimmer between frames.
function hash(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 2654435761);
  x ^= x >>> 13;
  return ((x >>> 0) % 10000) / 10000;
}

export function drawSky(ctx, pal, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);

  if (pal.stars > 0.02) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const x = hash(i * 3 + 1) * VIEW_W;
      const y = hash(i * 3 + 2) * (WATER_Y - 120);
      const tw = 0.5 + 0.5 * Math.sin(time * 1.7 + i * 1.3);
      ctx.globalAlpha = pal.stars * (0.25 + 0.75 * tw) * (1 - y / WATER_Y);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon with a soft halo, and its reflection path reserved in water.
  const sunX = 940;
  const halo = ctx.createRadialGradient(sunX, pal.sunY, 4, sunX, pal.sunY, 150);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, pal.stars > 0.6 ? 'rgba(180,205,255,0.28)' : 'rgba(255,190,110,0.35)');
  halo.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, pal.sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, pal.sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i * 7 + 3) * 1500 + time * (4 + i)) % 1500) - 120;
    const cy = 56 + hash(i * 7 + 4) * 190;
    const s = 0.7 + hash(i * 7 + 5) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52 * s, cy + 6 * s, 60 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 58 * s, cy + 8 * s, 54 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hills, then nearer shore with a tree line.
  ctx.fillStyle = pal.hillsFar;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.004 + 1.2) * 38 - hash(x) * 14);
  }
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.hills;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 4);
  for (let x = 0; x <= VIEW_W; x += 32) {
    ctx.lineTo(x, WATER_Y - 8 - Math.sin(x * 0.006 + 4) * 20 - hash(x + 9) * 10);
  }
  ctx.lineTo(VIEW_W, WATER_Y + 4);
  ctx.closePath();
  ctx.fill();
  // Pine silhouettes along the shore.
  for (let i = 0; i < 46; i++) {
    const x = hash(i * 11 + 2) * VIEW_W;
    const base = WATER_Y - 4 - Math.sin(x * 0.006 + 4) * 20;
    const h = 26 + hash(i * 11 + 3) * 34;
    ctx.beginPath();
    ctx.moveTo(x, base - h);
    ctx.lineTo(x - h * 0.24, base);
    ctx.lineTo(x + h * 0.24, base);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawWater(ctx, pal, time, spotId) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, pal.waterDeep);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // Sun glitter path.
  for (let i = 0; i < 90; i++) {
    const row = hash(i * 13 + 1);
    const y = WATER_Y + 8 + row * (VIEW_H - WATER_Y - 30);
    const spread = 26 + row * 150;
    const x = 940 + (hash(i * 13 + 2) - 0.5) * 2 * spread
      + Math.sin(time * 1.4 + i * 2.1) * 7;
    const w = 8 + row * 30 * (0.5 + hash(i * 13 + 3));
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + i * 1.7));
    ctx.fillStyle = `${pal.sparkle}${(0.34 * tw * (1 - row * 0.55)).toFixed(3)})`;
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  // Gentle wave strokes everywhere else.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const y = WATER_Y + 16 + hash(i * 17 + 1) * (VIEW_H - WATER_Y - 40);
    const x = (hash(i * 17 + 2) * VIEW_W + time * (6 + hash(i) * 8)) % (VIEW_W + 80) - 40;
    const w = 22 + hash(i * 17 + 3) * 42;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3.5, x + w, y);
    ctx.stroke();
  }

  if (spotId === 'deep') {
    // The dark hole and its warning buoy.
    const hole = ctx.createRadialGradient(880, 648, 30, 880, 648, 260);
    hole.addColorStop(0, 'rgba(4,10,24,0.55)');
    hole.addColorStop(1, 'rgba(4,10,24,0)');
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.ellipse(880, 648, 270, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = Math.sin(time * 1.8) * 3;
    ctx.fillStyle = '#c94f38';
    ctx.beginPath();
    ctx.moveTo(1052, 596 + bob);
    ctx.lineTo(1074, 596 + bob);
    ctx.lineTo(1068, 622 + bob);
    ctx.lineTo(1058, 622 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e3c9';
    ctx.fillRect(1052, 606 + bob, 22, 6);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(1063, 626 + bob, 26 + Math.sin(time * 2) * 4, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawSpotDressing(ctx, pal, time, spotId) {
  if (spotId === 'reeds' || spotId === 'dock') {
    drawReeds(ctx, time, spotId === 'reeds' ? 1 : 0.45);
  }
  if (spotId === 'falls') drawWaterfall(ctx, pal, time);
}

function drawReeds(ctx, time, density) {
  const count = Math.floor(64 * density);
  for (let i = 0; i < count; i++) {
    const x = 900 + hash(i * 19 + 1) * 370;
    const baseY = 700 + hash(i * 19 + 2) * 86;
    const h = 90 + hash(i * 19 + 3) * 120;
    const sway = Math.sin(time * 1.1 + i * 0.7) * 5;
    ctx.strokeStyle = i % 3 ? 'rgba(62,96,58,0.9)' : 'rgba(84,120,66,0.9)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - h + 12, 4.5, 15, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWaterfall(ctx, pal, time) {
  // Rocky cliff on the right with a falling sheet of water and foam.
  ctx.fillStyle = pal.hills;
  ctx.beginPath();
  ctx.moveTo(1080, WATER_Y + 6);
  ctx.lineTo(1120, 300);
  ctx.lineTo(1210, 252);
  ctx.lineTo(1280, 286);
  ctx.lineTo(1280, WATER_Y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.moveTo(1120, 300);
  ctx.lineTo(1176, 268);
  ctx.lineTo(1150, WATER_Y);
  ctx.lineTo(1108, WATER_Y);
  ctx.closePath();
  ctx.fill();
  const fall = ctx.createLinearGradient(0, 280, 0, 640);
  fall.addColorStop(0, 'rgba(230,244,255,0.85)');
  fall.addColorStop(1, 'rgba(190,225,250,0.55)');
  ctx.fillStyle = fall;
  ctx.beginPath();
  ctx.moveTo(1158, 282);
  ctx.lineTo(1194, 282);
  ctx.lineTo(1200, 636);
  ctx.lineTo(1152, 636);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = 1162 + i * 5;
    const off = (time * 260 + i * 47) % 90;
    ctx.beginPath();
    ctx.moveTo(x, 300 + off);
    ctx.lineTo(x + 2, 380 + off);
    ctx.stroke();
  }
  // Foam pool.
  for (let i = 0; i < 16; i++) {
    const x = 1110 + hash(i * 23 + 1) * 160;
    const y = 632 + hash(i * 23 + 2) * 34;
    const r = 8 + hash(i * 23 + 3) * 16 + Math.sin(time * 3 + i) * 2.5;
    ctx.fillStyle = 'rgba(240,250,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawDock(ctx, pal, time) {
  // Planks from the left bank out over the water, posts, a lantern, a bucket.
  ctx.fillStyle = 'rgba(10,16,28,0.35)';
  ctx.beginPath();
  ctx.ellipse(160, DOCK_Y + 66, 210, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const px of [36, 140, 244, 306]) {
    ctx.fillStyle = '#4a3826';
    ctx.fillRect(px, DOCK_Y + 8, 13, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    ctx.ellipse(px + 6, DOCK_Y + 84, 20 + Math.sin(time * 1.6 + px) * 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 38;
    ctx.fillStyle = i % 2 ? '#7a5a38' : '#86653f';
    ctx.fillRect(x, DOCK_Y, 36, 13);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, DOCK_Y + 10, 36, 3);
  }
  ctx.fillStyle = '#5d452a';
  ctx.fillRect(0, DOCK_Y + 13, DOCK_END_X + 8, 7);
  // Bucket of bait.
  ctx.fillStyle = '#8a4a34';
  ctx.beginPath();
  ctx.moveTo(196, DOCK_Y - 24);
  ctx.lineTo(228, DOCK_Y - 24);
  ctx.lineTo(224, DOCK_Y);
  ctx.lineTo(200, DOCK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9d6dd';
  ctx.beginPath();
  ctx.ellipse(212, DOCK_Y - 24, 16, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lantern on a post: the dusk and night glow that sells the mood.
  const glow = pal.stars > 0.1 || pal.sunY > 380 ? 1 : 0.25;
  ctx.fillStyle = '#3d2c1c';
  ctx.fillRect(52, DOCK_Y - 96, 7, 96);
  ctx.fillRect(52, DOCK_Y - 100, 34, 6);
  const lx = 82;
  const ly = DOCK_Y - 78;
  const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120);
  halo.addColorStop(0, `rgba(255,186,92,${0.55 * glow})`);
  halo.addColorStop(1, 'rgba(255,186,92,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 120, ly - 120, 240, 240);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(lx - 9, ly - 14, 18, 28);
  ctx.fillStyle = `rgba(255,205,110,${0.55 + 0.45 * glow})`;
  ctx.fillRect(lx - 6, ly - 10, 12, 20);
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly - 14);
  ctx.lineTo(lx, ly - 24);
  ctx.lineTo(lx + 11, ly - 14);
  ctx.closePath();
  ctx.fill();
}

// The angler: hat, coat, scarf, and a rod whose bend follows cast charge
// and fight tension. rodAngle in radians from horizontal; bend 0..1.
// Returns the rod tip position for the line.
export function drawAngler(ctx, time, rodAngle, bend) {
  const x = ANGLER_X;
  const feetY = ANGLER_Y;
  const bob = Math.sin(time * 1.6) * 1.6;
  const hipY = feetY - 52 + bob;
  const shoulderY = feetY - 104 + bob;

  ctx.save();
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x - 4, hipY);
  ctx.lineTo(x - 12, feetY - 4);
  ctx.moveTo(x + 8, hipY);
  ctx.lineTo(x + 16, feetY - 4);
  ctx.stroke();
  ctx.fillStyle = '#26313d';
  ctx.fillRect(x - 24, feetY - 7, 24, 7);
  ctx.fillRect(x + 6, feetY - 7, 24, 7);
  // Coat.
  ctx.fillStyle = '#b8512f';
  ctx.beginPath();
  ctx.moveTo(x - 20, hipY + 16);
  ctx.quadraticCurveTo(x - 24, shoulderY + 6, x - 12, shoulderY - 6);
  ctx.lineTo(x + 16, shoulderY - 6);
  ctx.quadraticCurveTo(x + 26, shoulderY + 22, x + 20, hipY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x - 20, hipY + 8, 40, 6);
  // Scarf.
  ctx.fillStyle = '#e8b64c';
  ctx.fillRect(x - 11, shoulderY - 12, 26, 9);
  ctx.beginPath();
  ctx.moveTo(x - 11, shoulderY - 4);
  ctx.lineTo(x - 24 - Math.sin(time * 2.2) * 3, shoulderY + 22);
  ctx.lineTo(x - 8, shoulderY + 24);
  ctx.closePath();
  ctx.fill();
  // Head and hat.
  ctx.fillStyle = '#eec39a';
  ctx.beginPath();
  ctx.arc(x + 3, shoulderY - 26, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d6e46';
  ctx.beginPath();
  ctx.ellipse(x + 3, shoulderY - 36, 27, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 3, shoulderY - 42, 16, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#42522f';
  ctx.fillRect(x - 13, shoulderY - 40, 32, 5);

  // Arms to the rod grip.
  const gripX = x + 34;
  const gripY = shoulderY + 26;
  ctx.strokeStyle = '#a04728';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 12, shoulderY + 4);
  ctx.quadraticCurveTo(x + 30, shoulderY + 16, gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#8f3e22';
  ctx.beginPath();
  ctx.moveTo(x + 8, shoulderY + 10);
  ctx.quadraticCurveTo(x + 24, shoulderY + 30, gripX - 12, gripY + 12);
  ctx.stroke();
  ctx.fillStyle = '#eec39a';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Rod: a tapered curve from the grip, bending toward the fish.
  const rodLen = 252;
  const tipAngle = rodAngle - bend * 0.85;
  const midX = gripX + Math.cos(rodAngle - bend * 0.3) * rodLen * 0.55;
  const midY = gripY - Math.sin(rodAngle - bend * 0.3) * rodLen * 0.55;
  const tipX = gripX + Math.cos(tipAngle) * rodLen;
  const tipY = gripY - Math.sin(tipAngle) * rodLen;
  ctx.strokeStyle = '#3a2c1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - Math.cos(rodAngle) * 26, gripY + Math.sin(rodAngle) * 26);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#6e5636';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(midX, midY);
  ctx.quadraticCurveTo(
    gripX + Math.cos(rodAngle - bend * 0.55) * rodLen * 0.8,
    gripY - Math.sin(rodAngle - bend * 0.55) * rodLen * 0.8,
    tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a6214';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 13, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return { tipX, tipY, gripX, gripY };
}

// The line from rod tip to bobber/fish, sagging when slack, straight and
// trembling when the tension is high.
export function drawLine(ctx, tip, end, tension01, time) {
  const sag = (1 - tension01) * 46;
  const midX = (tip.tipX + end.x) / 2;
  const midY = (tip.tipY + end.y) / 2 + sag;
  const tremble = tension01 > 0.72 ? Math.sin(time * 46) * (tension01 - 0.72) * 7 : 0;
  ctx.strokeStyle = tension01 > 0.85 ? 'rgba(255,120,90,0.95)' : 'rgba(240,246,250,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo(midX + tremble, midY, end.x, end.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d23c2a';
  ctx.beginPath();
  ctx.arc(0, -1, 8, Math.PI * 1.02, Math.PI * 1.98);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#f2b63d';
  ctx.beginPath();
  ctx.arc(0, -18, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
