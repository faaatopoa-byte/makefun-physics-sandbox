// The verlet physics engine, written for this game only. No outside engine.
// One job: move particles, hold constraints, collide with the world.
// A particle is a point with a previous position (its velocity lives in the
// difference); a constraint is a stick or a rope between two particles; a ball
// is a particle with a visible radius that also collides as a circle.

import { GRAVITY, DAMPING, SOLVER_PASSES, GROUND_Y } from './config.js';

/** A point mass. w is inverse mass: 0 pins the particle in place.
 * group tags the rigid assembly a particle belongs to (0 = none): bodies
 * in one group never collide with each other, so a cart's wheels are not
 * shoved around by its own chassis rods. */
export class Particle {
  constructor(x, y, w = 1, radius = 3) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.w = w;
    this.r = radius;
    this.pinned = w === 0;
    this.id = Particle.nextId++;
    this.group = 0;
  }
}
Particle.nextId = 1;

/** A stick (rod) or a rope between two particles. */
export class Constraint {
  constructor(a, b, kind = 'rod', breakStrain = 0) {
    this.a = a;
    this.b = b;
    this.kind = kind;
    this.rest = Math.hypot(b.x - a.x, b.y - a.y);
    this.breakStrain = breakStrain;
    this.broken = false;
  }
}

/** A solid circle: a particle plus a radius that collides as a disc. */
export class Ball {
  constructor(particle, radius, kind = 'ball') {
    this.p = particle;
    this.r = radius;
    this.kind = kind;
    this.angle = 0;
    this.spin = 0;
  }
}

/** A static box the world collides with (ground, cliff, pedestal). */
export class StaticBox {
  constructor(x, y, w, h, kind = 'block') {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.kind = kind;
  }
}

/** One dust puff, for collapse effects. Drawn, never simulated as physics. */
export class Dust {
  constructor(x, y, vx, vy, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }
}

export class Engine {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.balls = [];
    this.statics = [];
    this.dust = [];
    this.wind = 0;
    this.windTime = 0;
    this.shake = 0;
    this.onBreak = null;
    this.onImpact = null;
  }

  addParticle(x, y, w = 1, radius = 3) {
    const p = new Particle(x, y, w, radius);
    this.particles.push(p);
    return p;
  }

  addConstraint(a, b, kind = 'rod', breakStrain = 0) {
    const c = new Constraint(a, b, kind, breakStrain);
    this.constraints.push(c);
    return c;
  }

  addBall(x, y, radius, kind = 'ball', weight = 1) {
    const p = this.addParticle(x, y, 1 / weight, radius);
    p.isBall = true;
    const ball = new Ball(p, radius, kind);
    this.balls.push(ball);
    return ball;
  }

  addStatic(x, y, w, h, kind = 'block') {
    const s = new StaticBox(x, y, w, h, kind);
    this.statics.push(s);
    return s;
  }

  /** Remove every particle, constraint and ball of a part, by particle id. */
  removeParticles(ids) {
    const set = new Set(ids);
    this.particles = this.particles.filter((p) => !set.has(p.id));
    this.constraints = this.constraints.filter((c) => !set.has(c.a.id) && !set.has(c.b.id));
    this.balls = this.balls.filter((b) => !set.has(b.p.id));
  }

  spawnDust(x, y, count, spread = 60) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 20 + Math.random() * spread;
      this.dust.push(new Dust(x, y, Math.cos(a) * speed, Math.sin(a) * speed - 30, 4 + Math.random() * 9, 0.5 + Math.random() * 0.7));
    }
    if (this.dust.length > 420) this.dust.splice(0, this.dust.length - 420);
  }

  /** A gust of wind: horizontal acceleration for `seconds`. */
  blow(strength, seconds = 1.2) {
    this.wind = strength;
    this.windTime = seconds;
  }

  /** A quake: every loose particle gets a sideways shove, the screen shakes. */
  quake(strength = 260) {
    for (const p of this.particles) {
      if (p.pinned) continue;
      p.px -= (Math.random() - 0.5) * strength * 0.016;
      p.py -= Math.random() * 40 * 0.016;
    }
    this.shake = Math.max(this.shake, 14);
  }

  /** One fixed step of the whole simulation. */
  step(dt) {
    const g = GRAVITY * dt * dt;
    if (this.windTime > 0) {
      this.windTime -= dt;
      if (this.windTime <= 0) this.wind = 0;
    }
    const windAccel = this.wind * dt * dt;
    for (const p of this.particles) {
      if (p.pinned) continue;
      const vx = (p.x - p.px) * DAMPING;
      const vy = (p.y - p.py) * DAMPING;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + windAccel;
      p.y += vy + g;
    }
    for (let pass = 0; pass < SOLVER_PASSES; pass++) this.solveConstraints();
    this.collideStatics();
    this.collideBalls();
    this.collideParticlesWithBalls();
    this.collideSegments();
    this.updateDust(dt);
    if (this.shake > 0.2) this.shake *= 0.86;
    else this.shake = 0;
    for (const ball of this.balls) {
      const vx = ball.p.x - ball.p.px;
      ball.angle += (vx / Math.max(ball.r, 1)) * 0.9;
    }
  }

  solveConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0) continue;
      if (c.kind === 'rope' && dist <= c.rest) continue;
      if (c.breakStrain > 0 && dist > c.rest * c.breakStrain) {
        c.broken = true;
        const mx = (c.a.x + c.b.x) / 2;
        const my = (c.a.y + c.b.y) / 2;
        this.spawnDust(mx, my, 10, 50);
        if (this.onBreak) this.onBreak(mx, my);
        continue;
      }
      const diff = (dist - c.rest) / dist;
      const wSum = c.a.w + c.b.w;
      if (wSum === 0) continue;
      const aShare = c.a.w / wSum;
      const bShare = c.b.w / wSum;
      const stiffness = c.kind === 'rope' ? 1 : 0.9;
      c.a.x += dx * diff * aShare * stiffness;
      c.a.y += dy * diff * aShare * stiffness;
      c.b.x -= dx * diff * bShare * stiffness;
      c.b.y -= dy * diff * bShare * stiffness;
    }
    this.constraints = this.constraints.filter((c) => !c.broken);
  }

  /**
   * Move a particle out of a penetration by (pushX, pushY) and take the
   * velocity into the surface out of it (restitution 0 = rest, >0 = bounce).
   * Without this, a position correction adds its own push to the velocity
   * every step and a resting body gains speed until it explodes.
   */
  resolveContact(p, pushX, pushY, restitution = 0) {
    const vx = p.x - p.px;
    const vy = p.y - p.py;
    p.x += pushX;
    p.y += pushY;
    const len = Math.hypot(pushX, pushY);
    if (len < 1e-9) return;
    const nx = pushX / len;
    const ny = pushY / len;
    const vn = vx * nx + vy * ny;
    if (vn < 0) {
      const k = 1 + restitution;
      p.px = p.x - (vx - k * vn * nx);
      p.py = p.y - (vy - k * vn * ny);
    }
  }

  /** Push particles out of the floor and every static box. */
  collideStatics() {
    for (const p of this.particles) {
      if (p.pinned || p.isBall) continue;
      if (p.y + p.r > GROUND_Y) {
        const impact = p.y - p.py;
        this.resolveContact(p, 0, GROUND_Y - p.r - p.y, 0);
        p.px += (p.x - p.px) * 0.35;
        if (impact > 9 && this.onImpact) this.onImpact(p.x, GROUND_Y, Math.min(1, impact / 26));
      }
      for (const s of this.statics) {
        if (s.kind === 'ground') continue;
        const nx = Math.max(s.x, Math.min(p.x, s.x + s.w));
        const ny = Math.max(s.y, Math.min(p.y, s.y + s.h));
        const dx = p.x - nx;
        const dy = p.y - ny;
        const d2 = dx * dx + dy * dy;
        if (d2 >= p.r * p.r) continue;
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (p.r - d) / d;
          this.resolveContact(p, dx * push, dy * push, 0);
        } else {
          this.resolveContact(p, 0, s.y - p.r - p.y, 0);
        }
        p.px += (p.x - p.px) * 0.3;
      }
    }
  }

  /** Balls bounce off each other. Balls in one group never collide. */
  collideBalls() {
    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      for (let j = i + 1; j < this.balls.length; j++) {
        const b = this.balls[j];
        if (a.p.group !== 0 && a.p.group === b.p.group) continue;
        const dx = b.p.x - a.p.x;
        const dy = b.p.y - a.p.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d / 2;
        const aw = a.p.w / (a.p.w + b.p.w);
        const bw = b.p.w / (a.p.w + b.p.w);
        this.resolveContact(a.p, -dx * push * 2 * aw, -dy * push * 2 * aw, 0);
        this.resolveContact(b.p, dx * push * 2 * bw, dy * push * 2 * bw, 0);
      }
      const ball = a;
      if (ball.p.y + ball.r > GROUND_Y) {
        const impact = ball.p.y - ball.p.py;
        this.resolveContact(ball.p, 0, GROUND_Y - ball.r - ball.p.y, 0.35);
        if (impact > 10) {
          this.shake = Math.max(this.shake, Math.min(10, impact * 0.4));
          if (this.onImpact) this.onImpact(ball.p.x, GROUND_Y, Math.min(1, impact / 30));
        }
      }
      for (const s of this.statics) {
        if (s.kind === 'ground') continue;
        const nx = Math.max(s.x, Math.min(ball.p.x, s.x + s.w));
        const ny = Math.max(s.y, Math.min(ball.p.y, s.y + s.h));
        const dx = ball.p.x - nx;
        const dy = ball.p.y - ny;
        const d2 = dx * dx + dy * dy;
        if (d2 >= ball.r * ball.r) continue;
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (ball.r - d) / d;
          this.resolveContact(ball.p, dx * push, dy * push, 0);
        } else {
          this.resolveContact(ball.p, 0, s.y - ball.r - ball.p.y, 0);
        }
      }
    }
  }

  /** Balls knock loose particles (beam ends, rope links) out of the way.
   * A ball never knocks its own group's particles. */
  collideParticlesWithBalls() {
    for (const ball of this.balls) {
      for (const p of this.particles) {
        if (p === ball.p || p.pinned) continue;
        if (ball.p.group !== 0 && ball.p.group === p.group) continue;
        const dx = p.x - ball.p.x;
        const dy = p.y - ball.p.y;
        const min = ball.r + p.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        this.resolveContact(p, dx * push, dy * push, 0);
      }
    }
  }

  /**
   * Rods are solid planks: balls and loose particles rest on them and roll
   * across them, so a cart can cross a beam bridge and crates can stack.
   * Ropes are not solid. A rod's own two endpoints are skipped, and a rod
   * whose ends share a group never collides with that group's bodies, so a
   * cart's wheels are not shoved by its own chassis. A particle sitting
   * exactly on the line is pushed back the way it came, from its previous
   * position, so the push never picks the wrong side.
   */
  collideSegments() {
    for (const c of this.constraints) {
      if (c.kind !== 'rod') continue;
      const group = c.a.group !== 0 && c.a.group === c.b.group ? c.a.group : 0;
      const ax = c.a.x;
      const ay = c.a.y;
      const dx = c.b.x - ax;
      const dy = c.b.y - ay;
      const len2 = dx * dx + dy * dy;
      if (len2 < 0.01) continue;
      const inv = 1 / len2;
      const pushOut = (p, radius) => {
        let t = ((p.x - ax) * dx + (p.y - ay) * dy) * inv;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = ax + dx * t;
        const cy = ay + dy * t;
        const rx = p.x - cx;
        const ry = p.y - cy;
        const d = Math.hypot(rx, ry);
        if (d >= radius) return null;
        // The side the body came from is where it was last step: a body
        // that crossed the infinitely thin line is pushed back to the side
        // it came from, never deeper through it.
        const l = Math.sqrt(len2);
        let nx = -dy / l;
        let ny = dx / l;
        const sPrev = (p.px - cx) * nx + (p.py - cy) * ny;
        if (sPrev > 0.5) {
          // Came from the +n side; keep n.
        } else if (sPrev < -0.5) {
          nx = -nx;
          ny = -ny;
        } else if (d >= 0.5) {
          nx = rx / d;
          ny = ry / d;
        } else {
          return null;
        }
        const s = rx * nx + ry * ny;
        if (s >= radius) return null;
        const push = radius - s;
        return { x: nx * push, y: ny * push };
      };
      for (const ball of this.balls) {
        const p = ball.p;
        if (p === c.a || p === c.b) continue;
        if (group !== 0 && p.group === group) continue;
        const out = pushOut(p, ball.r);
        if (!out) continue;
        this.resolveContact(p, out.x, out.y, 0);
        p.px += (p.x - p.px) * 0.12;
      }
      for (const p of this.particles) {
        if (p.pinned || p === c.a || p === c.b) continue;
        if (group !== 0 && p.group === group) continue;
        const out = pushOut(p, p.r);
        if (!out) continue;
        this.resolveContact(p, out.x, out.y, 0);
      }
    }
  }

  updateDust(dt) {
    for (const d of this.dust) {
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 60 * dt;
      d.vx *= 0.98;
    }
    this.dust = this.dust.filter((d) => d.life > 0);
  }

  /** The nearest particle to (x, y) within `radius`, or null. */
  nearestParticle(x, y, radius) {
    let best = null;
    let bestD = radius;
    for (const p of this.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  /** The nearest ball to (x, y) within `radius`, or null. */
  nearestBall(x, y, radius) {
    let best = null;
    let bestD = radius;
    for (const b of this.balls) {
      const d = Math.hypot(b.p.x - x, b.p.y - y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }
}
