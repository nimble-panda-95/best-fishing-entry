// fishart.js — every species drawn from its own proportions and paint:
// body curve, tail shape, fins, pattern, whiskers, snout. One parametric
// painter, twelve recognisable fish, no image files.

function bodyPath(ctx, len, depth, bend) {
  // A fish facing right, centred on the origin, len/depth in pixels.
  const nose = len / 2;
  const tailBase = -len / 2;
  ctx.beginPath();
  ctx.moveTo(nose, bend * 0.2);
  ctx.bezierCurveTo(nose - len * 0.18, -depth * 0.62 + bend,
    tailBase + len * 0.3, -depth * 0.5 + bend * 1.6,
    tailBase, bend * 2.2);
  ctx.bezierCurveTo(tailBase + len * 0.3, depth * 0.52 + bend * 1.6,
    nose - len * 0.2, depth * 0.6 + bend,
    nose, bend * 0.2);
  ctx.closePath();
}

function tailPath(ctx, len, depth, kind, bend) {
  const x = -len / 2;
  const y = bend * 2.2;
  const spread = depth * (kind === 'flow' ? 1.15 : 0.95);
  const reach = len * (kind === 'flow' ? 0.42 : 0.3);
  ctx.beginPath();
  ctx.moveTo(x, y);
  if (kind === 'fork' || kind === 'shark') {
    const top = kind === 'shark' ? spread * 1.25 : spread;
    const bottom = kind === 'shark' ? spread * 0.55 : spread;
    ctx.quadraticCurveTo(x - reach * 0.7, y - top * 0.5, x - reach, y - top);
    ctx.quadraticCurveTo(x - reach * 0.45, y, x - reach, y + bottom);
    ctx.quadraticCurveTo(x - reach * 0.7, y + bottom * 0.5, x, y);
  } else if (kind === 'point') {
    ctx.quadraticCurveTo(x - reach, y - spread * 0.4, x - reach * 1.25, y);
    ctx.quadraticCurveTo(x - reach, y + spread * 0.4, x, y);
  } else {
    // round / flow: a soft fan
    ctx.quadraticCurveTo(x - reach, y - spread, x - reach * 1.05, y);
    ctx.quadraticCurveTo(x - reach, y + spread, x, y);
  }
  ctx.closePath();
}

// Draw one fish. size = body length in pixels. opts: flip (face left),
// golden (golden variant paint), silhouette (unseen logbook entry),
// wiggle (swim bend amount, -1..1), alpha.
export function drawFish(ctx, species, x, y, size, opts = {}) {
  const art = species.art;
  const len = size;
  const depth = size * art.depth * 0.62;
  const bend = (opts.wiggle || 0) * size * 0.05;
  const paint = opts.silhouette
    ? { back: '#232b33', belly: '#232b33', fin: '#1b2129', mark: '#232b33' }
    : opts.golden
      ? { back: '#e8a91c', belly: '#ffe9a8', fin: '#f2c14e', mark: '#fff3c4' }
      : art;

  ctx.save();
  ctx.translate(x, y);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (art.glow && !opts.silhouette) {
    ctx.shadowColor = opts.golden ? '#ffd75e' : '#ff9a3d';
    ctx.shadowBlur = size * 0.22;
  }

  // Tail and fins first, behind the body.
  ctx.fillStyle = paint.fin;
  tailPath(ctx, len, depth, art.tail, bend);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -depth * 0.52 + bend);
  ctx.quadraticCurveTo(-len * 0.08, -depth * 1.02 + bend * 1.4, -len * 0.26, -depth * 0.44 + bend * 1.7);
  ctx.quadraticCurveTo(-len * 0.08, -depth * 0.4 + bend * 1.3, len * 0.08, -depth * 0.52 + bend);
  ctx.fill();
  // Pectoral fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, depth * 0.18);
  ctx.quadraticCurveTo(len * 0.02, depth * 0.62, -len * 0.1, depth * 0.6);
  ctx.quadraticCurveTo(len * 0.02, depth * 0.3, len * 0.16, depth * 0.18);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Body with a back-to-belly gradient.
  const grad = ctx.createLinearGradient(0, -depth, 0, depth);
  grad.addColorStop(0, paint.back);
  grad.addColorStop(0.55, paint.back);
  grad.addColorStop(1, paint.belly);
  bodyPath(ctx, len, depth, bend);
  ctx.fillStyle = grad;
  ctx.fill();

  // Pattern, clipped to the body.
  if (!opts.silhouette && art.pattern !== 'plain') {
    ctx.save();
    bodyPath(ctx, len, depth, bend);
    ctx.clip();
    ctx.fillStyle = paint.mark;
    if (art.pattern === 'stripes') {
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) {
        const sx = len * (0.28 - i * 0.16);
        ctx.beginPath();
        ctx.ellipse(sx, bend, len * 0.045, depth * 0.75, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (art.pattern === 'spots') {
      ctx.globalAlpha = 0.8;
      const spots = [[0.3, -0.2], [0.12, 0.15], [-0.02, -0.3], [-0.16, 0.05],
        [-0.3, -0.18], [0.2, -0.42], [-0.08, 0.34], [0.36, 0.22]];
      for (const [fx, fy] of spots) {
        ctx.beginPath();
        ctx.arc(len * fx, depth * fy + bend, Math.max(1.6, size * 0.028), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (art.pattern === 'scales') {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = paint.mark;
      ctx.lineWidth = Math.max(1, size * 0.012);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 7; col++) {
          ctx.beginPath();
          ctx.arc(len * (0.32 - col * 0.11) + (row % 2) * len * 0.05,
            depth * (-0.36 + row * 0.24) + bend, size * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else if (art.pattern === 'patches') {
      ctx.globalAlpha = 0.9;
      const patches = [[0.22, -0.25, 0.16], [-0.05, 0.2, 0.2], [-0.28, -0.15, 0.14]];
      for (const [fx, fy, fr] of patches) {
        ctx.beginPath();
        ctx.ellipse(len * fx, depth * fy + bend, len * fr, depth * fr * 1.6, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (art.pattern === 'aurora') {
      const bands = ['#7fe0c3', '#5aa7e8', '#c07fe8', '#f2b63d'];
      bands.forEach((color, i) => {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(len * (0.24 - i * 0.17), depth * (-0.3 + i * 0.12) + bend,
          len * 0.09, depth * 0.8, 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (art.pattern === 'glow') {
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.34 - i * 0.14), bend * (1 + i * 0.2), Math.max(1.4, size * 0.02), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Snout for the gar, whiskers for catfish and sturgeon.
  if (art.snout && !opts.silhouette) {
    ctx.fillStyle = paint.back;
    ctx.beginPath();
    ctx.moveTo(len * 0.42, -depth * 0.14);
    ctx.lineTo(len * 0.78, depth * 0.02);
    ctx.lineTo(len * 0.42, depth * 0.2);
    ctx.closePath();
    ctx.fill();
  }
  if (art.whiskers && !opts.silhouette) {
    ctx.strokeStyle = paint.mark;
    ctx.lineWidth = Math.max(1.2, size * 0.014);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.44, depth * 0.12 * side);
      ctx.quadraticCurveTo(len * 0.62, depth * 0.34 * side, len * 0.58, depth * 0.62 * side);
      ctx.stroke();
    }
  }

  // Gill curve and eye.
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(20,26,32,0.35)';
    ctx.lineWidth = Math.max(1.2, size * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.3, bend * 0.6, depth * 0.52, -0.9, 0.9);
    ctx.stroke();
    const eyeX = len * 0.37;
    const eyeY = -depth * 0.16 + bend * 0.5;
    ctx.fillStyle = '#10161c';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, Math.max(1.8, size * 0.032), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(eyeX + size * 0.012, eyeY - size * 0.012, Math.max(0.7, size * 0.012), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
