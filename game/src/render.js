// The canvas painter. One job: draw the world as it is, nothing else.
// Materials are painted, not flat: wood gets grain, steel gets a sheen,
// crates get planks and nails, the ground gets dirt speckles.

import { WORLD_WIDTH, WORLD_HEIGHT, GROUND_Y, PALETTE } from './config.js';

/** A soft radial sky, two hills and a dirt floor, painted once per frame.
 * The sky and dirt run past the world's edges, so the stage's letterbox
 * bands read as more sky and dirt, never as an empty frame. */
function drawBackground(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-80, -80, WORLD_WIDTH + 160, GROUND_Y + 80);
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(-80, GROUND_Y);
  ctx.quadraticCurveTo(240, 560, 520, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(760, GROUND_Y);
  ctx.quadraticCurveTo(1020, 600, WORLD_WIDTH + 80, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  cloud(ctx, 180, 110, 1);
  cloud(ctx, 640, 70, 0.7);
  cloud(ctx, 1080, 150, 0.9);
  const dirt = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_HEIGHT);
  dirt.addColorStop(0, PALETTE.groundTop);
  dirt.addColorStop(1, PALETTE.groundDirt);
  ctx.fillStyle = dirt;
  ctx.fillRect(-80, GROUND_Y, WORLD_WIDTH + 160, WORLD_HEIGHT - GROUND_Y + 80);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % WORLD_WIDTH;
    const y = GROUND_Y + 8 + ((i * 53) % 60);
    ctx.fillRect(x, y, 3, 2);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-80, GROUND_Y, WORLD_WIDTH + 160, 3);
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 26 * s, 0, Math.PI * 2);
  ctx.arc(x + 28 * s, y - 8 * s, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 56 * s, y, 24 * s, 0, Math.PI * 2);
  ctx.fill();
}

/** The cliffs, pedestals and ground edges a challenge stands on. */
function drawStatics(ctx, statics) {
  for (const s of statics) {
    if (s.kind === 'ground') continue;
    const stone = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    stone.addColorStop(0, '#9a8a72');
    stone.addColorStop(1, '#6f6152');
    ctx.fillStyle = stone;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(s.x, s.y, s.w, 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + s.h * 0.45);
    ctx.lineTo(s.x + s.w, s.y + s.h * 0.45);
    ctx.moveTo(s.x, s.y + s.h * 0.75);
    ctx.lineTo(s.x + s.w, s.y + s.h * 0.75);
    ctx.stroke();
    ctx.fillStyle = '#5d7d4a';
    ctx.fillRect(s.x, s.y - 4, s.w, 8);
  }
}

/** A wooden beam: a thick plank with grain lines and end caps. */
function drawBeam(ctx, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const nx = -dy / len;
  const ny = dx / len;
  const half = 7;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x + nx * half, a.y + ny * half);
  ctx.lineTo(b.x + nx * half, b.y + ny * half);
  ctx.lineTo(b.x - nx * half, b.y - ny * half);
  ctx.lineTo(a.x - nx * half, a.y - ny * half);
  ctx.closePath();
  ctx.fillStyle = PALETTE.wood;
  ctx.fill();
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125,83,39,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * 2.5, a.y + ny * 2.5);
  ctx.lineTo(b.x + nx * 2.5, b.y + ny * 2.5);
  ctx.moveTo(a.x - nx * 2.5, a.y - ny * 2.5);
  ctx.lineTo(b.x - nx * 2.5, b.y - ny * 2.5);
  ctx.stroke();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath();
  ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
  ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A stiff quad (plank, crate, cart chassis) with its own material. */
function drawQuad(ctx, corners, kind) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  if (kind === 'plank') {
    ctx.fillStyle = PALETTE.steel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.steelDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = PALETTE.steelLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    ctx.lineTo(corners[1].x, corners[1].y);
    ctx.stroke();
  } else {
    const cx = (corners[0].x + corners[2].x) / 2;
    const cy = (corners[0].y + corners[2].y) / 2;
    const wood = ctx.createLinearGradient(cx - 28, cy - 28, cx + 28, cy + 28);
    wood.addColorStop(0, PALETTE.woodLight);
    wood.addColorStop(1, PALETTE.wood);
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125,83,39,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    ctx.lineTo(corners[2].x, corners[2].y);
    ctx.moveTo(corners[1].x, corners[1].y);
    ctx.lineTo(corners[3].x, corners[3].y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.woodDark;
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** A rope: a sagging line of short links. */
function drawRope(ctx, links) {
  ctx.save();
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(links[0].x, links[0].y);
  for (let i = 1; i < links.length; i++) ctx.lineTo(links[i].x, links[i].y);
  ctx.stroke();
  ctx.restore();
}

/** A ball: shaded disc, with spokes for a wheel and a hook for a weight. */
function drawBall(ctx, ball) {
  const { x, y } = ball.p;
  ctx.save();
  const shade = ctx.createRadialGradient(x - ball.r * 0.35, y - ball.r * 0.4, ball.r * 0.1, x, y, ball.r);
  if (ball.kind === 'wheel') {
    shade.addColorStop(0, '#8a94a0');
    shade.addColorStop(1, '#2e343c');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d2126';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = ball.angle + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * (ball.r - 3), y + Math.sin(a) * (ball.r - 3));
      ctx.stroke();
    }
    ctx.fillStyle = '#d8b25a';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (ball.kind === 'weight') {
    shade.addColorStop(0, '#5a6b7d');
    shade.addColorStop(1, '#232a33');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14181d';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#f5b301';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10t', x, y + 1);
  } else if (ball.kind === 'wrecker') {
    shade.addColorStop(0, PALETTE.ballIronLight);
    shade.addColorStop(1, PALETTE.ballIron);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#20242a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, ball.r - 7, Math.PI * 0.9, Math.PI * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#f5b301';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOOM', x, y + 1);
  } else {
    shade.addColorStop(0, '#7d8a99');
    shade.addColorStop(1, '#39424e');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#232a33';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Dust puffs: soft, fading circles that stay attached to their impact. */
function drawDust(ctx, dust) {
  ctx.save();
  for (const d of dust) {
    const t = Math.max(0, d.life / d.maxLife);
    ctx.fillStyle = `rgba(203,182,147,${(0.55 * t).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size * (1.6 - t * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The tower challenge's height ruler, drawn on the pedestal's side. */
function drawRuler(ctx, heightMetres) {
  ctx.save();
  ctx.fillStyle = 'rgba(28,39,51,0.75)';
  ctx.fillRect(516, 120, 88, 34);
  ctx.fillStyle = '#f4efe6';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${heightMetres.toFixed(1)} m`, 560, 138);
  ctx.strokeStyle = 'rgba(28,39,51,0.6)';
  ctx.lineWidth = 2;
  for (let m = 1; m <= 12; m++) {
    const y = 640 - m * 40;
    ctx.beginPath();
    ctx.moveTo(548, y);
    ctx.lineTo(560, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** The ghost of the beam or rope the player is dragging right now. */
function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(245,179,1,0.9)';
  ctx.lineWidth = 8;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ghost.x0, ghost.y0);
  ctx.lineTo(ghost.x1, ghost.y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f5b301';
  ctx.beginPath();
  ctx.arc(ghost.x0, ghost.y0, 6, 0, Math.PI * 2);
  ctx.arc(ghost.x1, ghost.y1, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw one frame of the world. `view` carries the canvas size, the screen
 * shake offsets and the drag ghost; `labels` carries the challenge extras
 * (tower height, target marker) the painter needs.
 */
export function drawWorld(ctx, world, view, labels) {
  const { width, height } = view;
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  const scale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT);
  const ox = (width - WORLD_WIDTH * scale) / 2 + (view.shakeX || 0);
  const oy = (height - WORLD_HEIGHT * scale) / 2 + (view.shakeY || 0);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  drawBackground(ctx);
  drawStatics(ctx, world.engine.statics);
  const engine = world.engine;
  for (const part of world.parts) {
    if (part.kind === 'beam') drawBeam(ctx, part.a, part.b);
    else if (part.kind === 'plank' || part.kind === 'crate' || part.kind === 'cart') drawQuad(ctx, part.corners, part.kind);
    else if (part.kind === 'rope') drawRope(ctx, part.links);
    else if (part.kind === 'wheel' || part.kind === 'weight') drawBall(ctx, part.ball);
    else if (part.kind === 'wrecker') {
      ctx.save();
      ctx.strokeStyle = '#3a4149';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(part.anchor.x, part.anchor.y);
      ctx.lineTo(part.ball.p.x, part.ball.p.y);
      ctx.stroke();
      ctx.restore();
      drawBall(ctx, part.ball);
    }
  }
  if (world.cart) {
    for (const w of world.cart.wheels) drawBall(ctx, w);
    drawBall(ctx, world.cart.load);
  }
  drawDust(ctx, engine.dust);
  if (labels && labels.showRuler) drawRuler(ctx, labels.heightMetres || 0);
  if (labels && labels.targetMark) {
    ctx.save();
    ctx.fillStyle = 'rgba(214,69,65,0.9)';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TARGET', 990, 560);
    ctx.restore();
  }
  drawGhost(ctx, view.ghost);
  ctx.restore();
}
