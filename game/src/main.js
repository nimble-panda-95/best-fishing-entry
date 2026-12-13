// main.js — Embermere's game loop and state machine: title, cast charge,
// bobber flight, the nibble tease, the bite window, the tension fight, and
// the panels (catch card, logbook, shop, day summary) over the lake.

import { makeRng, seedFromUrl } from './rng.js';
import { PHASES, SPOTS, pickSpecies, rollCatch } from './species.js';
import { GEAR_TRACKS, gearStats } from './gear.js';
import { Fight, biteDelay, nibbleCount } from './fight.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import { drawFish } from './fishart.js';
import {
  VIEW_W, VIEW_H, paletteFor, drawSky, drawWater, drawSpotDressing,
  drawDock, drawAngler, drawLine, drawBobber,
} from './scene.js';
import {
  FONT, button, coinPill, drawTitle, drawCatchCard, drawLogbook, drawShop, drawDaySummary,
} from './screens.js';
import { loadSave, storeSave, recordCatch } from './save.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const rng = makeRng(seedFromUrl());
const save = loadSave();

const game = {
  screen: 'title', // title | water | catch | log | shop | summary
  returnScreen: 'title',
  phase: 'idle', // idle | charging | flying | waiting | bite | fight | landed
  spotId: save.spots.includes('dock') ? 'dock' : save.spots[0],
  time: 0,
  power: 0,
  powerDir: 1,
  bobber: { x: 0, y: 0, dip: 0 },
  flight: null,
  wait: null,
  fight: null,
  caught: null,
  caughtIsNew: false,
  message: '',
  messageUntil: 0,
  ripples: [],
  particles: [],
  buttons: [],
  dayStats: { day: save.day, catches: 0, earned: 0, bestName: null, bestKg: 0 },
  reelClickTimer: 0,
  creakTimer: 0,
};

function stats() { return gearStats(save.gear); }
function spot() { return SPOTS.find((s) => s.id === game.spotId); }
function phaseIndex() { return Math.floor(save.hour / 3) % 4; }
function phase() { return PHASES[phaseIndex()]; }

function say(text, seconds = 2.6) {
  game.message = text;
  game.messageUntil = game.time + seconds;
}

function addRipple(x, y, big = false) {
  game.ripples.push({ x, y, r: big ? 10 : 5, alpha: 0.65, speed: big ? 66 : 42 });
}
function addSplash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y,
      vx: rng.range(-70, 70) * power,
      vy: rng.range(-190, -60) * power,
      life: rng.range(0.35, 0.7),
      size: rng.range(1.6, 3.6),
    });
  }
}

// --- clock -----------------------------------------------------------------
function advanceClock() {
  save.hour += 1;
  if (save.hour >= 12) {
    save.hour = 0;
    const finished = { ...game.dayStats };
    save.day += 1;
    game.dayStats = { day: save.day, catches: 0, earned: 0, bestName: null, bestKg: 0 };
    storeSave(save);
    game.screen = 'summary';
    game.summaryStats = finished;
    return true;
  }
  storeSave(save);
  return false;
}

// --- cast flow ---------------------------------------------------------------
function startCharge() {
  if (game.phase !== 'idle') return;
  game.phase = 'charging';
  game.power = 0;
  game.powerDir = 1;
  sfx.castCharge();
}

function releaseCast() {
  if (game.phase !== 'charging') return;
  const s = spot();
  const power = game.power;
  const targetX = s.castMin + power * (s.castMax - s.castMin);
  const targetY = 706 - power * 128;
  const accuracy = Math.max(0.15, 1 - Math.abs(power - 0.68) / 0.75);
  game.flight = {
    t: 0, dur: 0.72 + power * 0.3,
    fromX: 520, fromY: 356, toX: targetX, toY: targetY,
    power, accuracy,
  };
  game.phase = 'flying';
  sfx.castRelease();
}

function landBobber() {
  const f = game.flight;
  game.bobber.x = f.toX;
  game.bobber.y = f.toY;
  game.bobber.dip = 0;
  addRipple(f.toX, f.toY + 4, true);
  addSplash(f.toX, f.toY, 10, 0.7);
  sfx.plop();
  const species = pickSpecies(rng, game.spotId, phase().id, f.power, stats().lureTier);
  const delay = biteDelay(rng, stats(), f.accuracy);
  const nibbles = nibbleCount(rng, species);
  const nibbleTimes = [];
  for (let i = 0; i < nibbles; i++) nibbleTimes.push(delay * (0.35 + 0.5 * (i + 1) / (nibbles + 1)));
  game.wait = {
    species, t: 0, delay, nibbleTimes, nibbled: 0, dipTimer: 0,
    shadowX: f.toX + rng.range(130, 220) * (rng.chance(0.5) ? -1 : 1),
  };
  game.phase = 'waiting';
  say('Wait for the plunge…', 2.2);
}

function startBite() {
  game.phase = 'bite';
  game.wait.biteT = 0;
  game.bobber.dip = 13;
  addRipple(game.bobber.x, game.bobber.y + 4, true);
  addSplash(game.bobber.x, game.bobber.y, 22, 1.1);
  sfx.bite();
}

function hookFish() {
  const species = game.wait.species;
  game.fight = new Fight(rng, species, stats());
  game.phase = 'fight';
  game.holding = false;
  sfx.hook();
  say(`${species.name} on the line!`, 2.2);
}

function endCast(message) {
  game.phase = 'idle';
  game.wait = null;
  game.fight = null;
  if (message) say(message, 3);
  advanceClock();
}

function landCatch() {
  const caught = rollCatch(rng, game.fight.species);
  game.caught = caught;
  game.caughtIsNew = recordCatch(save, caught);
  game.dayStats.catches += 1;
  game.dayStats.earned += caught.value;
  if (caught.weightKg > game.dayStats.bestKg) {
    game.dayStats.bestKg = caught.weightKg;
    game.dayStats.bestName = caught.species.name;
  }
  storeSave(save);
  game.phase = 'landed';
  game.landedT = 0;
  game.landedFrom = { x: game.fishX || game.bobber.x, y: game.fishY || game.bobber.y };
  addSplash(game.landedFrom.x, game.landedFrom.y, 26, 1.3);
  sfx.splash();
  sfx.catchChime(caught.species.rarity === 'Epic' || caught.species.rarity === 'Legendary' || caught.golden);
  if (game.caughtIsNew) setTimeout(() => sfx.newSpecies(), 420);
}

// --- update ------------------------------------------------------------------
function update(dt) {
  game.time += dt;
  for (const r of game.ripples) { r.r += r.speed * dt; r.alpha -= dt * 0.55; }
  game.ripples = game.ripples.filter((r) => r.alpha > 0);
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);

  if (game.screen !== 'water') return;

  if (game.phase === 'charging') {
    game.power += game.powerDir * dt * 0.95;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  } else if (game.phase === 'flying') {
    const f = game.flight;
    f.t += dt;
    const k = Math.min(1, f.t / f.dur);
    game.bobber.x = f.fromX + (f.toX - f.fromX) * k;
    game.bobber.y = f.fromY + (f.toY - f.fromY) * k - Math.sin(k * Math.PI) * 150;
    if (k >= 1) landBobber();
  } else if (game.phase === 'waiting') {
    const w = game.wait;
    w.t += dt;
    w.shadowX += (game.bobber.x - w.shadowX) * Math.min(1, dt * 0.55);
    if (w.dipTimer > 0) {
      w.dipTimer -= dt;
      game.bobber.dip = Math.max(0, Math.sin((0.32 - w.dipTimer) / 0.32 * Math.PI)) * 7;
    } else game.bobber.dip = Math.sin(game.time * 2.1) * 1.6;
    if (w.nibbled < w.nibbleTimes.length && w.t >= w.nibbleTimes[w.nibbled]) {
      w.nibbled += 1;
      w.dipTimer = 0.32;
      addRipple(game.bobber.x, game.bobber.y + 4);
      sfx.nibble();
    }
    if (w.t >= w.delay) startBite();
  } else if (game.phase === 'bite') {
    game.wait.biteT += dt;
    game.bobber.dip = 13 + Math.sin(game.time * 26) * 2.5;
    if (game.wait.biteT > stats().hookWindow) {
      sfx.escape();
      endCast('Too slow — it spat the hook.');
    }
  } else if (game.phase === 'fight') {
    const fight = game.fight;
    const outcome = fight.update(dt, game.holding);
    // Fish position: drawn toward the dock as progress rises, surging out
    // when it runs.
    const baseX = game.bobber.x + (392 - game.bobber.x) * fight.progress;
    const surge = fight.mode === 'run' ? 46 : fight.mode === 'surge' ? 22 : 0;
    game.fishX = baseX + surge + Math.sin(game.time * 2.4) * 8;
    game.fishY = game.bobber.y + 16 - fight.progress * 10
      + (fight.mode === 'surge' ? Math.abs(Math.sin(game.time * 5)) * -16 : 0);
    if (rng.chance(dt * (fight.mode === 'calm' ? 1.2 : 5))) {
      addRipple(game.fishX, game.fishY + 8, fight.mode !== 'calm');
      if (fight.mode !== 'calm') addSplash(game.fishX, game.fishY + 4, 7, 0.8);
    }
    if (game.holding) {
      game.reelClickTimer -= dt;
      if (game.reelClickTimer <= 0) { sfx.reelClick(); game.reelClickTimer = 0.09; }
    }
    const tension01 = fight.tension / stats().tensionCap;
    if (tension01 > 0.62) {
      game.creakTimer -= dt;
      if (game.creakTimer <= 0) { sfx.creak(tension01); game.creakTimer = 0.22; }
    }
    if (outcome === 'caught') landCatch();
    else if (outcome === 'snapped') { sfx.snap(); endCast('The line sang — then snapped.'); }
    else if (outcome === 'escaped') { sfx.escape(); endCast('It slipped away into the dark.'); }
  } else if (game.phase === 'landed') {
    game.landedT += dt;
    if (game.landedT > 0.85) {
      game.screen = 'catch';
      game.phase = 'idle';
      game.fight = null;
      game.wait = null;
      advanceClock();
      if (game.screen === 'summary') game.screen = 'catch-then-summary';
    }
  }
}

// --- drawing -----------------------------------------------------------------
function currentPalette() {
  const idx = phaseIndex();
  const blend = (save.hour % 3) / 3 * 0.55;
  return paletteFor(PHASES[idx].id, blend, PHASES[(idx + 1) % 4].id);
}

function drawLake() {
  const pal = currentPalette();
  drawSky(ctx, pal, game.time);
  drawWater(ctx, pal, game.time, game.spotId);
  drawSpotDressing(ctx, pal, game.time, game.spotId);

  // Ripples under everything that floats.
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(220,240,252,${Math.max(0, r.alpha).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The approaching shadow while waiting.
  if (game.phase === 'waiting' && game.wait) {
    drawFish(ctx, game.wait.species, game.wait.shadowX, game.bobber.y + 26, 92, {
      alpha: 0.32, flip: game.wait.shadowX > game.bobber.x,
      wiggle: Math.sin(game.time * 4) * 0.8,
    });
  }
  // The fighting fish, half out of the water when it surges.
  if (game.phase === 'fight' && game.fight) {
    drawFish(ctx, game.fight.species, game.fishX, game.fishY,
      96 + game.fight.species.art.len * 34, {
        flip: true, wiggle: Math.sin(game.time * 9) * (game.fight.mode === 'calm' ? 0.4 : 1),
      });
  }
  // The landed fish arcing toward the dock.
  if (game.phase === 'landed' && game.caught) {
    const k = Math.min(1, game.landedT / 0.85);
    const x = game.landedFrom.x + (330 - game.landedFrom.x) * k;
    const y = game.landedFrom.y + (560 - game.landedFrom.y) * k - Math.sin(k * Math.PI) * 190;
    drawFish(ctx, game.caught.species, x, y, 120 + game.caught.species.art.len * 40, {
      flip: true, golden: game.caught.golden, wiggle: Math.sin(game.time * 14) * 0.9,
    });
  }

  drawDock(ctx, pal, game.time);

  // Rod pose by phase.
  let rodAngle = 0.62;
  let bend = 0.06;
  if (game.phase === 'charging') { rodAngle = 0.62 + game.power * 0.55; bend = game.power * 0.35; }
  else if (game.phase === 'flying') { rodAngle = 1.05; bend = 0.1; }
  else if (game.phase === 'waiting' || game.phase === 'bite') { rodAngle = 0.58; bend = game.phase === 'bite' ? 0.4 : 0.12; }
  else if (game.phase === 'fight' && game.fight) {
    rodAngle = 0.72;
    bend = 0.25 + (game.fight.tension / stats().tensionCap) * 0.75;
  }
  const tip = drawAngler(ctx, game.time, rodAngle, bend);

  if (game.phase === 'flying' || game.phase === 'waiting' || game.phase === 'bite') {
    drawLine(ctx, tip, { x: game.bobber.x, y: game.bobber.y - 14 }, game.phase === 'bite' ? 0.55 : 0.12, game.time);
    drawBobber(ctx, game.bobber.x, game.bobber.y, game.bobber.dip);
    if (game.phase === 'bite') {
      ctx.save();
      ctx.fillStyle = '#ffd23d';
      ctx.strokeStyle = 'rgba(90,50,0,0.8)';
      ctx.lineWidth = 5;
      ctx.font = `900 54px ${FONT}`;
      ctx.textAlign = 'center';
      const bounce = Math.abs(Math.sin(game.time * 10)) * 8;
      ctx.strokeText('!', game.bobber.x, game.bobber.y - 52 - bounce);
      ctx.fillText('!', game.bobber.x, game.bobber.y - 52 - bounce);
      ctx.restore();
    }
  } else if (game.phase === 'fight' && game.fight) {
    drawLine(ctx, tip, { x: game.fishX - 42, y: game.fishY - 4 },
      game.fight.tension / stats().tensionCap, game.time);
  } else if (game.phase === 'idle' || game.phase === 'charging') {
    // Line hangs from the tip with the bobber at rest.
    const hangY = tip.tipY + 92 + Math.sin(game.time * 1.8) * 4;
    drawLine(ctx, tip, { x: tip.tipX + 6, y: hangY }, 0.02, game.time);
    drawBobber(ctx, tip.tipX + 6, hangY + 14, 0);
  }

  // Splash particles.
  ctx.fillStyle = 'rgba(225,244,255,0.85)';
  for (const p of game.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2.2);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud() {
  const buttons = [];
  // Spot tabs, top-left.
  SPOTS.forEach((s, i) => {
    const x = 18 + i * 176;
    const unlocked = save.spots.includes(s.id);
    const active = game.spotId === s.id;
    ctx.save();
    ctx.fillStyle = active ? 'rgba(224,138,46,0.95)' : 'rgba(16,28,44,0.78)';
    ctx.beginPath();
    ctx.roundRect(x, 16, 166, 46, 12);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffc46b' : 'rgba(170,200,228,0.4)';
    ctx.stroke();
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(unlocked ? `${i + 1} · ${s.name}` : `🔒 ${s.unlockCost}c`, x + 83, 40);
    ctx.restore();
    buttons.push({ id: `spot-${s.id}`, x, y: 16, w: 166, h: 46, enabled: true });
  });

  // Coins, catches, clock — top-right.
  coinPill(ctx, VIEW_W - 156, 16, save.coins);
  ctx.save();
  ctx.fillStyle = 'rgba(14,24,38,0.78)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 452, 16, 282, 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(170,200,228,0.4)';
  ctx.stroke();
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `700 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clock = `${phase().name} · Day ${save.day} · ${game.dayStats.catches} caught today`;
  ctx.fillText(clock, VIEW_W - 311, 37);
  ctx.restore();

  const log = button(ctx, VIEW_W - 156, 68, 138, 42, 'Logbook', { small: true });
  buttons.push({ ...log, id: 'log' });
  const shop = button(ctx, VIEW_W - 156, 118, 138, 42, 'Shop', { small: true });
  buttons.push({ ...shop, id: 'shop' });

  // Cast power meter while charging.
  if (game.phase === 'charging') {
    const w = 420;
    const x = (VIEW_W - w) / 2;
    const y = VIEW_H - 92;
    ctx.save();
    ctx.fillStyle = 'rgba(14,24,38,0.8)';
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 34, w + 28, 74, 14);
    ctx.fill();
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('CAST POWER — release in the gold', VIEW_W / 2, y - 12);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y + 2, w, 18);
    ctx.fillStyle = 'rgba(242,182,61,0.55)';
    ctx.fillRect(x + w * 0.52, y + 2, w * 0.32, 18);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fc97f');
    grad.addColorStop(0.68, '#f2b63d');
    grad.addColorStop(1, '#d23c2a');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + 2, w * game.power, 18);
    ctx.restore();
  }

  // Fight meters: tension on the right, progress along the bottom.
  if (game.phase === 'fight' && game.fight) {
    const fight = game.fight;
    const cap = stats().tensionCap;
    const tension01 = Math.min(1, fight.tension / cap);
    const bx = VIEW_W - 64;
    const by = 210;
    const bh = 380;
    ctx.save();
    ctx.fillStyle = 'rgba(14,24,38,0.8)';
    ctx.beginPath();
    ctx.roundRect(bx - 12, by - 44, 56, bh + 76, 14);
    ctx.fill();
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('LINE', bx + 16, by - 24);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(bx, by, 32, bh);
    const tGrad = ctx.createLinearGradient(0, by + bh, 0, by);
    tGrad.addColorStop(0, '#7fc97f');
    tGrad.addColorStop(0.65, '#f2b63d');
    tGrad.addColorStop(1, '#d23c2a');
    ctx.fillStyle = tGrad;
    ctx.fillRect(bx, by + bh * (1 - tension01), 32, bh * tension01);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.strokeRect(bx, by, 32, bh);
    ctx.fillStyle = tension01 > 0.8 ? '#ff7a5c' : '#fdf6e9';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(tension01 > 0.8 ? 'SNAP!' : 'tension', bx + 16, by + bh + 22);

    // Progress + fish mood.
    const pw = 520;
    const px = (VIEW_W - pw) / 2;
    const py = VIEW_H - 78;
    ctx.fillStyle = 'rgba(14,24,38,0.8)';
    ctx.beginPath();
    ctx.roundRect(px - 16, py - 40, pw + 32, 76, 14);
    ctx.fill();
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 18px ${FONT}`;
    const mood = fight.mode === 'calm' ? 'It rests — reel!'
      : fight.mode === 'surge' ? 'It surges — careful…' : 'IT RUNS — ease off!';
    ctx.fillStyle = fight.mode === 'run' ? '#ff9a7a' : '#fdf6e9';
    ctx.fillText(`${fight.species.name} · ${mood}`, VIEW_W / 2, py - 16);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(px, py, pw, 16);
    ctx.fillStyle = '#5aa7e8';
    ctx.fillRect(px, py, pw * fight.progress, 16);
    ctx.restore();
  }

  // Context hint and transient message.
  ctx.save();
  ctx.textAlign = 'center';
  if (game.time < game.messageUntil) {
    ctx.font = `800 26px ${FONT}`;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fdf6e9';
    ctx.fillText(game.message, VIEW_W / 2, 108);
    ctx.shadowBlur = 0;
  }
  const hints = {
    idle: `${spot().name}: ${spot().blurb}  Hold mouse / Space to charge the cast.`,
    charging: 'Release to cast — gold zone lands soft and far.',
    flying: '',
    waiting: 'Nibbles tease. Strike only on the plunge!',
    bite: 'NOW! Click or Space to set the hook!',
    fight: 'Hold to reel while it rests. Let go while it runs.',
    landed: '',
  };
  const hint = hints[game.phase];
  if (hint) {
    ctx.font = `600 19px ${FONT}`;
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = 'rgba(240,248,255,0.95)';
    ctx.fillText(hint, VIEW_W / 2, VIEW_H - 24);
  }
  ctx.restore();
  return buttons;
}

function draw() {
  drawLake();
  game.buttons = [];
  if (game.screen === 'title') {
    game.buttons = drawTitle(ctx, save, game.time);
  } else if (game.screen === 'water') {
    game.buttons = drawHud();
  } else if (game.screen === 'catch' || game.screen === 'catch-then-summary') {
    game.buttons = drawCatchCard(ctx, game.caught, game.caughtIsNew, game.time);
  } else if (game.screen === 'log') {
    game.buttons = drawLogbook(ctx, save);
  } else if (game.screen === 'shop') {
    game.buttons = drawShop(ctx, save);
  } else if (game.screen === 'summary') {
    game.buttons = drawDaySummary(ctx, save, game.summaryStats);
  }
}

// --- input -------------------------------------------------------------------
function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW_W,
    y: (event.clientY - rect.top) / rect.height * VIEW_H,
  };
}

function hitButton(x, y) {
  return game.buttons.find((b) => b.enabled !== false
    && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}

function pressAction() {
  ensureAudio();
  if (game.screen !== 'water') return;
  if (game.phase === 'idle') startCharge();
  else if (game.phase === 'waiting') {
    // Striking at a nibble usually scares the fish off.
    if (rng.chance(0.55)) {
      sfx.escape();
      endCast('You struck at a nibble — gone.');
    } else {
      game.wait.dipTimer = 0.32;
      say('Easy… that was only a nibble.', 1.6);
    }
  } else if (game.phase === 'bite') hookFish();
  else if (game.phase === 'fight') game.holding = true;
}

function releaseAction() {
  if (game.screen !== 'water') return;
  if (game.phase === 'charging') releaseCast();
  if (game.phase === 'fight') game.holding = false;
}

function activateButton(id) {
  ensureAudio();
  sfx.click();
  if (id === 'start') {
    game.screen = 'water';
    say(`${spot().name}, ${phase().name.toLowerCase()} light. Cast when ready.`, 3);
  } else if (id === 'log') {
    game.returnScreen = game.screen;
    game.screen = 'log';
  } else if (id === 'shop') {
    game.returnScreen = game.screen;
    game.screen = 'shop';
  } else if (id === 'back') {
    game.screen = game.returnScreen === 'water' ? 'water' : 'title';
  } else if (id === 'keep') {
    game.screen = game.screen === 'catch-then-summary' ? 'summary' : 'water';
  } else if (id === 'next-day') {
    game.screen = 'water';
    say(`Day ${save.day}. The lake is awake.`, 3);
  } else if (id.startsWith('spot-')) {
    const target = SPOTS.find((s) => s.id === id.slice(5));
    if (game.phase !== 'idle') { say('Finish this cast first.', 1.8); return; }
    if (save.spots.includes(target.id)) {
      game.spotId = target.id;
      say(`${target.name}: ${target.blurb}`, 3);
    } else if (save.coins >= target.unlockCost) {
      save.coins -= target.unlockCost;
      save.spots.push(target.id);
      game.spotId = target.id;
      storeSave(save);
      sfx.buy();
      say(`${target.name} unlocked! ${target.blurb}`, 3.4);
    } else {
      sfx.denied();
      say(`${target.name} needs ${target.unlockCost} coins to unlock.`, 2.6);
    }
  } else if (id.startsWith('buy-')) {
    const track = GEAR_TRACKS.find((t) => t.id === id.slice(4));
    const next = track.tiers[save.gear[track.id] + 1];
    if (next && save.coins >= next.cost) {
      save.coins -= next.cost;
      save.gear[track.id] += 1;
      storeSave(save);
      sfx.buy();
    } else {
      sfx.denied();
    }
  }
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toGameCoords(event);
  const hit = hitButton(x, y);
  if (hit) { activateButton(hit.id); return; }
  pressAction();
});
window.addEventListener('pointerup', () => releaseAction());
canvas.addEventListener('pointerleave', () => { if (game.phase === 'fight') game.holding = false; });

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'spacebar') {
    event.preventDefault();
    if (game.screen === 'title') activateButton('start');
    else if (game.screen === 'catch' || game.screen === 'catch-then-summary') activateButton('keep');
    else if (game.screen === 'summary') activateButton('next-day');
    else pressAction();
  } else if (key >= '1' && key <= '4' && game.screen === 'water') {
    activateButton(`spot-${SPOTS[Number(key) - 1].id}`);
  } else if (key === 'l') {
    if (game.screen === 'log') activateButton('back');
    else if (game.screen === 'water' || game.screen === 'title') activateButton('log');
  } else if (key === 'b') {
    if (game.screen === 'shop') activateButton('back');
    else if (game.screen === 'water' || game.screen === 'title') activateButton('shop');
  } else if (key === 'm') {
    ensureAudio();
    setMuted(!isMuted());
    say(isMuted() ? 'Sound off' : 'Sound on', 1.4);
  } else if (key === 'escape') {
    if (game.screen === 'log' || game.screen === 'shop') activateButton('back');
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') releaseAction();
});

// Scripted-play hooks for screenshots and testing: same code paths as input.
window.embermere = {
  game, save,
  press: pressAction,
  release: releaseAction,
  activate: activateButton,
  setSpot(id) { game.spotId = id; },
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
