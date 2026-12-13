// screens.js — every panel the player reads: title, catch card, logbook
// wall, tackle shop, and the day summary. Drawn on the same canvas as the
// lake so screenshots show one coherent game. Each screen returns its
// buttons as hit boxes for main.js to route clicks and keys to.

import { SPECIES, RARITY_COLORS } from './species.js';
import { GEAR_TRACKS } from './gear.js';
import { drawFish } from './fishart.js';
import { VIEW_W, VIEW_H } from './scene.js';
import { speciesSeen } from './save.js';

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

export function panel(ctx, x, y, w, h, radius = 18) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,10,20,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(18,28,42,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(242,182,61,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function button(ctx, x, y, w, h, label, { primary = false, enabled = true, small = false } = {}) {
  ctx.save();
  ctx.fillStyle = !enabled ? 'rgba(70,84,100,0.55)'
    : primary ? '#e08a2e' : 'rgba(44,66,92,0.95)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = primary && enabled ? '#ffc46b' : 'rgba(180,205,230,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = enabled ? '#fdf6e9' : 'rgba(220,230,240,0.45)';
  ctx.font = `700 ${small ? 17 : 20}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return { x, y, w, h, label, enabled };
}

export function coinPill(ctx, x, y, coins) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,24,38,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, 138, 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,182,61,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#f2b63d';
  ctx.beginPath();
  ctx.arc(x + 24, y + 20, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6210';
  ctx.font = `800 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x + 24, y + 21);
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(String(coins), x + 44, y + 21);
  ctx.restore();
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(6,12,24,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawTitle(ctx, save, time) {
  dim(ctx);
  const cx = VIEW_W / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fdf0d5';
  ctx.font = `800 96px Georgia, "Times New Roman", serif`;
  ctx.fillText('Embermere', cx, 208);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f2c98a';
  ctx.font = `italic 600 27px Georgia, serif`;
  ctx.fillText('a dusk-lake fishing day', cx, 252);
  ctx.fillStyle = 'rgba(240,246,252,0.92)';
  ctx.font = `500 21px ${FONT}`;
  const lines = [
    'Hold to charge the cast, release to let it fly.',
    'Watch the bobber: nibbles tease, the true bite plunges.',
    'Reel while the fish rests. Ease off while it runs, or the line sings and snaps.',
    'Twelve species, four spots, one turning day. Fill the logbook.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, 322 + i * 34));
  ctx.restore();

  const buttons = [];
  const start = button(ctx, cx - 150, 492, 300, 62,
    save.totalCatches > 0 ? `Keep fishing — Day ${save.day}` : 'Start fishing',
    { primary: true });
  buttons.push({ ...start, id: 'start' });
  const log = button(ctx, cx - 238, 572, 228, 50, `Logbook  ${speciesSeen(save)}/12`);
  buttons.push({ ...log, id: 'log' });
  const shop = button(ctx, cx + 10, 572, 228, 50, 'Tackle shop');
  buttons.push({ ...shop, id: 'shop' });

  ctx.save();
  ctx.fillStyle = 'rgba(230,240,250,0.75)';
  ctx.font = `500 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Mouse or Space to cast and reel · 1-4 spots · L logbook · B shop · M mute',
    cx, 676 + Math.sin(time * 1.4) * 2);
  ctx.restore();
  return buttons;
}

export function drawCatchCard(ctx, caught, isNew, time) {
  dim(ctx);
  const w = 560;
  const h = 470;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 26;
  panel(ctx, x, y, w, h, 22);
  const { species } = caught;
  const cx = VIEW_W / 2;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = RARITY_COLORS[species.rarity];
  ctx.font = `800 19px ${FONT}`;
  const stars = '★'.repeat(['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'].indexOf(species.rarity) + 1);
  ctx.fillText(`${species.rarity.toUpperCase()}  ${stars}`, cx, y + 48);
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 44px Georgia, serif`;
  ctx.fillText(caught.golden ? `Golden ${species.name}` : species.name, cx, y + 96);
  ctx.restore();

  // The fish, big, with a gentle swim wiggle and a water ring beneath.
  ctx.save();
  ctx.strokeStyle = 'rgba(150,205,240,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, y + 268, 190, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const fishSize = Math.min(430, 190 + Math.cbrt(caught.weightKg) * 95);
  drawFish(ctx, species, cx, y + 208, fishSize, {
    golden: caught.golden, wiggle: Math.sin(time * 3.2) * 0.7,
  });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dcebf7';
  ctx.font = `700 27px ${FONT}`;
  ctx.fillText(`${caught.weightKg.toFixed(2)} kg   ·   ${caught.lengthCm} cm`, cx, y + 330);
  ctx.fillStyle = '#f2b63d';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(`Sold for ${caught.value} coins`, cx, y + 372);
  ctx.fillStyle = 'rgba(220,235,248,0.8)';
  ctx.font = `italic 500 18px Georgia, serif`;
  ctx.fillText(species.note, cx, y + 406);
  if (isNew) {
    ctx.save();
    ctx.translate(x + w - 86, y + 52);
    ctx.rotate(0.24);
    ctx.fillStyle = '#d23c2a';
    ctx.beginPath();
    ctx.roundRect(-52, -19, 104, 38, 9);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText('NEW!', 0, 7);
    ctx.restore();
  }
  ctx.restore();

  const keep = button(ctx, cx - 130, y + h - 8, 260, 54, 'Keep fishing', { primary: true });
  return [{ ...keep, id: 'keep' }];
}

export function drawLogbook(ctx, save) {
  dim(ctx);
  const w = 1060;
  const h = 640;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h, 22);
  ctx.save();
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 36px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.fillText('The Embermere Logbook', x + 38, y + 56);
  ctx.fillStyle = '#f2c98a';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${speciesSeen(save)} of 12 species · ${save.totalCatches} caught · ${save.totalEarned} coins earned`,
    x + w - 38, y + 56);
  ctx.restore();

  const cols = 4;
  const cellW = (w - 76) / cols;
  const cellH = 158;
  SPECIES.forEach((species, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = x + 38 + col * cellW;
    const cy = y + 84 + row * cellH;
    const entry = save.log[species.id];
    const seen = entry && entry.count > 0;
    ctx.save();
    ctx.fillStyle = seen ? 'rgba(44,66,92,0.65)' : 'rgba(28,40,56,0.65)';
    ctx.beginPath();
    ctx.roundRect(cx + 6, cy + 6, cellW - 12, cellH - 12, 14);
    ctx.fill();
    ctx.strokeStyle = seen ? RARITY_COLORS[species.rarity] : 'rgba(140,165,190,0.25)';
    ctx.lineWidth = seen ? 2.2 : 1.2;
    ctx.stroke();
    drawFish(ctx, species, cx + cellW / 2, cy + 58, 150, {
      silhouette: !seen, golden: seen && entry.golden > 0 && entry.count === entry.golden,
    });
    ctx.textAlign = 'center';
    if (seen) {
      ctx.fillStyle = '#fdf6e9';
      ctx.font = `800 19px ${FONT}`;
      ctx.fillText(species.name, cx + cellW / 2, cy + 112);
      ctx.fillStyle = RARITY_COLORS[species.rarity];
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(species.rarity, cx + cellW / 2, cy + 132);
      ctx.fillStyle = 'rgba(220,235,248,0.85)';
      ctx.font = `600 15px ${FONT}`;
      ctx.fillText(`×${entry.count} · best ${entry.bestKg.toFixed(2)} kg${entry.golden ? ` · ★${entry.golden}` : ''}`,
        cx + cellW / 2, cy + 150);
    } else {
      ctx.fillStyle = 'rgba(200,216,232,0.55)';
      ctx.font = `800 19px ${FONT}`;
      ctx.fillText('???', cx + cellW / 2, cy + 112);
      ctx.font = `600 15px ${FONT}`;
      const hints = Object.keys(species.spots).join(' · ');
      const times = Object.entries(species.phases).filter(([, v]) => v >= 5).map(([k]) => k).join(' · ');
      ctx.fillText(`${hints} — ${times}`, cx + cellW / 2, cy + 136);
    }
    ctx.restore();
  });

  const back = button(ctx, VIEW_W / 2 - 110, y + h - 62, 220, 48, 'Back to the water', { primary: true });
  return [{ ...back, id: 'back' }];
}

export function drawShop(ctx, save) {
  dim(ctx);
  const w = 940;
  const h = 600;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h, 22);
  ctx.save();
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 36px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.fillText('Tackle Shop', x + 38, y + 56);
  ctx.restore();
  coinPill(ctx, x + w - 176, y + 26, save.coins);

  const buttons = [];
  GEAR_TRACKS.forEach((track, row) => {
    const ty = y + 96 + row * 138;
    const tier = save.gear[track.id];
    const current = track.tiers[tier];
    const next = track.tiers[tier + 1];
    ctx.save();
    ctx.fillStyle = 'rgba(44,66,92,0.55)';
    ctx.beginPath();
    ctx.roundRect(x + 32, ty, w - 64, 122, 14);
    ctx.fill();
    ctx.fillStyle = '#f2c98a';
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(track.name.toUpperCase(), x + 58, ty + 34);
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 27px ${FONT}`;
    ctx.fillText(current.name, x + 58, ty + 68);
    ctx.fillStyle = 'rgba(220,235,248,0.85)';
    ctx.font = `500 17px ${FONT}`;
    ctx.fillText(track.blurb, x + 58, ty + 96);
    // Tier pips.
    for (let i = 0; i < track.tiers.length; i++) {
      ctx.fillStyle = i <= tier ? '#f2b63d' : 'rgba(160,185,210,0.3)';
      ctx.beginPath();
      ctx.arc(x + 430 + i * 26, ty + 60, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (next) {
      const afford = save.coins >= next.cost;
      const buy = button(ctx, x + w - 332, ty + 26, 268, 70,
        `${next.name} — ${next.cost}c`, { primary: afford, enabled: afford });
      buttons.push({ ...buy, id: `buy-${track.id}` });
    } else {
      ctx.save();
      ctx.fillStyle = '#7fc97f';
      ctx.font = `800 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Finest in the shop', x + w - 198, ty + 68);
      ctx.restore();
    }
  });

  ctx.save();
  ctx.fillStyle = 'rgba(220,235,248,0.8)';
  ctx.font = `500 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('New spots unlock from the spot tabs on the water. Fish sell themselves the moment they land.',
    VIEW_W / 2, y + h - 86);
  ctx.restore();
  const back = button(ctx, VIEW_W / 2 - 110, y + h - 64, 220, 48, 'Back to the water', { primary: true });
  buttons.push({ ...back, id: 'back' });
  return buttons;
}

export function drawDaySummary(ctx, save, dayStats) {
  dim(ctx);
  const w = 600;
  const h = 440;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h, 22);
  const cx = VIEW_W / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 42px Georgia, serif`;
  ctx.fillText(`Day ${dayStats.day} on Embermere`, cx, y + 72);
  ctx.fillStyle = '#f2c98a';
  ctx.font = `italic 600 21px Georgia, serif`;
  ctx.fillText('The lantern comes on. The lake keeps its secrets.', cx, y + 108);
  ctx.fillStyle = '#dcebf7';
  ctx.font = `700 26px ${FONT}`;
  const rows = [
    ['Fish caught', String(dayStats.catches)],
    ['Coins earned', String(dayStats.earned)],
    ['Best fish', dayStats.bestName ? `${dayStats.bestName} · ${dayStats.bestKg.toFixed(2)} kg` : '—'],
    ['Logbook', `${speciesSeen(save)} of 12 species`],
  ];
  rows.forEach(([label, value], i) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200,220,240,0.85)';
    ctx.fillText(label, x + 90, y + 176 + i * 48);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fdf6e9';
    ctx.fillText(value, x + w - 90, y + 176 + i * 48);
  });
  ctx.restore();
  const next = button(ctx, cx - 140, y + h - 76, 280, 54, `Start Day ${save.day}`, { primary: true });
  return [{ ...next, id: 'next-day' }];
}
