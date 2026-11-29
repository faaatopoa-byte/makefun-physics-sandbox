// The world: the ground, the cliffs and pedestals each challenge stands on,
// and every part the player (or a screenshot scene) can build with.
// One job: own the engine's contents and the shapes built from it.
// A "part" is the thing the player places: { kind, ids, label }.

import { Engine } from './physics.js';
import {
  WORLD_WIDTH, WORLD_HEIGHT, GROUND_Y, SNAP_RADIUS,
  BEAM_MIN, BEAM_MAX, BEAM_BREAK_STRAIN, BOX_BREAK_STRAIN,
} from './config.js';

/** Clamp a beam's length into the allowed range, keeping its direction. */
function clampBeam(x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1) return { x1: x0 + BEAM_MIN, y1: y0 };
  const clamped = Math.max(BEAM_MIN, Math.min(BEAM_MAX, len));
  return { x1: x0 + (dx / len) * clamped, y1: y0 + (dy / len) * clamped };
}

export class World {
  constructor() {
    this.engine = new Engine();
    this.parts = [];
    this.challenge = 'sandbox';
    this.score = 0;
    this.beamsUsed = 0;
    this.ballsLeft = 3;
    this.cart = null;
    this.wreckingBall = null;
    this.targetBlocks = [];
    this.targetTotal = 0;
    this.buildStatics();
  }

  buildStatics() {
    const e = this.engine;
    e.statics = [];
    e.addStatic(0, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y, 'ground');
    if (this.challenge === 'bridge') {
      e.addStatic(60, 560, 330, 164, 'cliff');
      e.addStatic(890, 560, 330, 164, 'cliff');
    }
    if (this.challenge === 'tower') {
      e.addStatic(560, 640, 160, 84, 'pedestal');
    }
    if (this.challenge === 'demolish') {
      e.addStatic(880, 640, 220, 84, 'pedestal');
    }
  }

  /** Wipe the world back to a fresh challenge of the given kind. */
  reset(challenge) {
    this.challenge = challenge;
    this.engine = new Engine();
    this.parts = [];
    this.score = 0;
    this.beamsUsed = 0;
    this.ballsLeft = 3;
    this.cart = null;
    this.wreckingBall = null;
    this.targetBlocks = [];
    this.targetTotal = 0;
    this.buildStatics();
  }

  /** The particle at a point: an existing joint nearby, or a fresh one.
   * A point on a cliff, pedestal or the ground anchors: the joint is pinned
   * there, so a bridge can hold. */
  jointAt(x, y) {
    const near = this.engine.nearestParticle(x, y, SNAP_RADIUS);
    if (near) return near;
    for (const s of this.engine.statics) {
      if (x >= s.x - 4 && x <= s.x + s.w + 4 && y >= s.y - 6 && y <= s.y + s.h + 4) {
        const py = y <= s.y + 12 ? s.y : y;
        return this.engine.addParticle(x, py, 0, 3);
      }
    }
    return this.engine.addParticle(x, y, 1, 3);
  }

  /** A wooden beam between two points, snapping its ends to nearby joints. */
  addBeam(x0, y0, x1, y1) {
    const end = clampBeam(x0, y0, x1, y1);
    const a = this.jointAt(x0, y0);
    const b = this.jointAt(end.x1, end.y1);
    if (a === b) return null;
    const c = this.engine.addConstraint(a, b, 'rod', BEAM_BREAK_STRAIN);
    const part = { kind: 'beam', ids: [a.id, b.id], a, b, constraint: c, label: 'Balok' };
    this.parts.push(part);
    this.beamsUsed++;
    return part;
  }

  /** A steel plank: a small stiff box, placed flat at a point. */
  addPlank(x, y) {
    const w = 96;
    const h = 14;
    const hw = w / 2;
    const hh = h / 2;
    const p1 = this.engine.addParticle(x - hw, y - hh, 1, 3);
    const p2 = this.engine.addParticle(x + hw, y - hh, 1, 3);
    const p3 = this.engine.addParticle(x + hw, y + hh, 1, 3);
    const p4 = this.engine.addParticle(x - hw, y + hh, 1, 3);
    const e = this.engine;
    e.addConstraint(p1, p2, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p2, p3, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p3, p4, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p4, p1, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p1, p3, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p2, p4, 'rod', BOX_BREAK_STRAIN);
    const part = { kind: 'plank', ids: [p1.id, p2.id, p3.id, p4.id], corners: [p1, p2, p3, p4], label: 'Papan' };
    this.parts.push(part);
    return part;
  }

  /** A wooden crate, the stackable block of the tower and the target. */
  addCrate(x, y, size = 56) {
    const h = size / 2;
    const p1 = this.engine.addParticle(x - h, y - h, 1, 3);
    const p2 = this.engine.addParticle(x + h, y - h, 1, 3);
    const p3 = this.engine.addParticle(x + h, y + h, 1, 3);
    const p4 = this.engine.addParticle(x - h, y + h, 1, 3);
    const e = this.engine;
    e.addConstraint(p1, p2, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p2, p3, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p3, p4, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p4, p1, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p1, p3, 'rod', BOX_BREAK_STRAIN);
    e.addConstraint(p2, p4, 'rod', BOX_BREAK_STRAIN);
    const part = { kind: 'crate', ids: [p1.id, p2.id, p3.id, p4.id], corners: [p1, p2, p3, p4], label: 'Peti' };
    this.parts.push(part);
    return part;
  }

  /** A rolling wheel. */
  addWheel(x, y) {
    const ball = this.engine.addBall(x, y, 24, 'wheel', 1);
    const part = { kind: 'wheel', ids: [ball.p.id], ball, label: 'Roda' };
    this.parts.push(part);
    return part;
  }

  /** A heavy weight ball, for load-testing a build. */
  addWeight(x, y) {
    const ball = this.engine.addBall(x, y, 19, 'weight', 3);
    const part = { kind: 'weight', ids: [ball.p.id], ball, label: 'Beban' };
    this.parts.push(part);
    return part;
  }

  /** A rope chain between two points, snapping its ends to nearby joints. */
  addRope(x0, y0, x1, y1) {
    const a = this.jointAt(x0, y0);
    const b = this.jointAt(x1, y1);
    if (a === b) return null;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const links = Math.max(2, Math.round(dist / 26));
    const chain = [a];
    for (let i = 1; i < links; i++) {
      const t = i / links;
      chain.push(this.engine.addParticle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1, 2));
    }
    chain.push(b);
    const e = this.engine;
    for (let i = 0; i < chain.length - 1; i++) e.addConstraint(chain[i], chain[i + 1], 'rope', 0);
    const part = { kind: 'rope', ids: chain.map((p) => p.id), links: chain, label: 'Tali' };
    this.parts.push(part);
    return part;
  }

  /** A wrecking ball hung from a crane point at the top of the world. */
  addWreckingBall(anchorX, releaseX) {
    if (this.wreckingBall) this.removePart(this.wreckingBall);
    const anchor = this.engine.addParticle(anchorX, 48, 0, 3);
    const ball = this.engine.addBall(releaseX, 190, 34, 'wrecker', 6);
    const links = 5;
    let prev = anchor;
    for (let i = 1; i <= links; i++) {
      const t = i / (links + 1);
      const p = this.engine.addParticle(anchorX + (releaseX - anchorX) * t, 48 + (190 - 48) * t, 1, 2);
      this.engine.addConstraint(prev, p, 'rope', 0);
      prev = p;
    }
    this.engine.addConstraint(prev, ball.p, 'rope', 0);
    const part = { kind: 'wrecker', ids: [anchor.id, ball.p.id], ball, anchor, label: 'Bola Perusak' };
    this.parts.push(part);
    this.wreckingBall = part;
    return part;
  }

  /** The load-test cart for the bridge challenge: a chassis on two wheels.
   * The wheels hang 26 px below the chassis floor (their radius is 18, so
   * they clear the floor's solid edge) and rest exactly on the cliff top.
   * Every cart body shares one collision group, so the wheels are never
   * shoved by the cart's own chassis rods. */
  spawnCart() {
    if (this.cart) return this.cart;
    const e = this.engine;
    const group = ++World.nextGroup;
    const x = 150;
    const y = 490;
    const p1 = e.addParticle(x, y, 1, 3);
    const p2 = e.addParticle(x + 110, y, 1, 3);
    const p3 = e.addParticle(x + 110, y + 26, 1, 3);
    const p4 = e.addParticle(x, y + 26, 1, 3);
    e.addConstraint(p1, p2, 'rod', 0);
    e.addConstraint(p2, p3, 'rod', 0);
    e.addConstraint(p3, p4, 'rod', 0);
    e.addConstraint(p4, p1, 'rod', 0);
    e.addConstraint(p1, p3, 'rod', 0);
    e.addConstraint(p2, p4, 'rod', 0);
    const w1 = e.addBall(x + 22, y + 52, 18, 'wheel', 1);
    const w2 = e.addBall(x + 88, y + 52, 18, 'wheel', 1);
    // Each wheel is triangulated to two chassis corners, so it cannot
    // swing up beside the chassis like a pendulum when the cart sags.
    e.addConstraint(p4, w1.p, 'rod', 0);
    e.addConstraint(p1, w1.p, 'rod', 0);
    e.addConstraint(p3, w2.p, 'rod', 0);
    e.addConstraint(p2, w2.p, 'rod', 0);
    const load = e.addBall(x + 55, y - 18, 15, 'weight', 2);
    // Strapped rigidly to the chassis with four rods: the load can neither
    // sink through the top edge nor swing and drag the cart backwards.
    e.addConstraint(p1, load.p, 'rod', 0);
    e.addConstraint(p2, load.p, 'rod', 0);
    e.addConstraint(p3, load.p, 'rod', 0);
    e.addConstraint(p4, load.p, 'rod', 0);
    for (const p of [p1, p2, p3, p4, w1.p, w2.p, load.p]) p.group = group;
    const cart = { kind: 'cart', ids: [p1.id, p2.id, p3.id, p4.id, w1.p.id, w2.p.id, load.p.id], corners: [p1, p2, p3, p4], wheels: [w1, w2], load, label: 'Gerobak' };
    this.parts.push(cart);
    this.cart = cart;
    for (const p of [p1, p2, p3, p4, w1.p, w2.p, load.p]) p.px = p.x - 3.2;
    return cart;
  }

  /** The target wall for the demolish challenge: stacked crates on a pedestal. */
  buildTarget(random) {
    const size = 56;
    const baseX = 990;
    const baseY = 640 - size / 2;
    const rows = [4, 3, 2, 1];
    for (let row = 0; row < rows.length; row++) {
      const count = rows[row];
      const y = baseY - row * size;
      for (let i = 0; i < count; i++) {
        const x = baseX + (i - (count - 1) / 2) * size;
        const crate = this.addCrate(x + (random() - 0.5) * 4, y, size);
        crate.target = true;
        this.targetBlocks.push(crate);
      }
    }
    this.targetTotal = this.targetBlocks.length;
  }

  /** A ready-made bridge across the gap, for the cover screenshot: a
   * triangulated truss HANGING BELOW the deck, pinned to both cliffs, so
   * it holds its shape and the deck stays clear for the cart. */
  buildDemoBridge() {
    const deckY = 560;
    const lowY = 620;
    const xs = [390, 490, 590, 690, 790, 890];
    for (let i = 0; i < xs.length - 1; i++) this.addBeam(xs[i], deckY, xs[i + 1], deckY);
    for (let i = 1; i < xs.length - 1; i++) this.addBeam(xs[i], lowY, xs[i + 1], lowY);
    for (let i = 1; i < xs.length - 1; i++) this.addBeam(xs[i], deckY, xs[i], lowY);
    this.addBeam(490, deckY, 590, lowY);
    this.addBeam(590, lowY, 690, deckY);
    this.addBeam(690, deckY, 790, lowY);
    this.addBeam(790, lowY, 890, deckY);
  }

  /** A tall tower of crates and beams on the pedestal, for screenshots. */
  buildDemoTower(random) {
    const cx = 640;
    let y = 640 - 28;
    const crates = [];
    for (let i = 0; i < 5; i++) {
      const crate = this.addCrate(cx + (random() - 0.5) * 6, y, 56);
      crates.push(crate);
      y -= 56;
    }
    this.addBeam(cx - 60, y + 56, cx + 60, y + 20);
    this.addBeam(cx + 60, y + 56, cx - 60, y + 20);
    const top = this.addCrate(cx, y - 8, 52);
    crates.push(top);
    return crates;
  }

  /** Remove a whole part (its particles, constraints and balls). */
  removePart(part) {
    this.engine.removeParticles(part.ids);
    this.parts = this.parts.filter((p) => p !== part);
    if (part === this.cart) this.cart = null;
    if (part === this.wreckingBall) this.wreckingBall = null;
  }

  /** The part whose piece sits nearest (x, y), within 26 pixels. */
  partAt(x, y) {
    let best = null;
    let bestD = 26;
    for (const part of this.parts) {
      for (const id of part.ids) {
        const p = this.engine.particles.find((q) => q.id === id);
        if (!p) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) {
          bestD = d;
          best = part;
        }
      }
    }
    return best;
  }

  /** Clear every player-built part, keep the challenge's statics. */
  clearParts() {
    this.parts = [];
    this.engine.particles = [];
    this.engine.constraints = [];
    this.engine.balls = [];
    this.engine.dust = [];
    this.cart = null;
    this.wreckingBall = null;
    this.targetBlocks = [];
    this.targetTotal = 0;
  }

  /** The tower's current height in metres, from the pedestal top. */
  towerHeight() {
    let top = 640;
    for (const p of this.engine.particles) {
      if (p.pinned) continue;
      if (p.x < 540 || p.x > 740) continue;
      if (p.y < top) top = p.y;
    }
    return Math.max(0, (640 - top) / 40);
  }

  /** How many target crates have been knocked off their pedestal. */
  demolishedCount() {
    let fallen = 0;
    for (const crate of this.targetBlocks) {
      const cy = (crate.corners[0].y + crate.corners[2].y) / 2;
      const cx = (crate.corners[0].x + crate.corners[2].x) / 2;
      if (cy > 620 || Math.abs(cx - 990) > 130) fallen++;
    }
    return fallen;
  }
}
World.nextGroup = 0;
