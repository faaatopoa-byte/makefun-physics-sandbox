// The three challenges and the sandbox's score. One job: decide what counts
// as progress, when a challenge is won, and how many points it is worth.
// The world owns the pieces; this module reads them and keeps the score.

import { PIXELS_PER_METRE } from './config.js';

/** Points for a bridge the cart crosses, minus a beam tax. */
export function bridgeScore(beamsUsed) {
  return Math.max(100, 1000 - beamsUsed * 40);
}

/** Points for a tower: 60 per metre, rounded. */
export function towerScore(heightMetres) {
  return Math.round(heightMetres * 60);
}

/** Points for the demolish challenge: 120 per fallen crate. */
export function demolishScore(fallen, total) {
  if (total === 0) return 0;
  return Math.round((fallen / total) * 1200);
}

export class ChallengeBook {
  constructor(world, sound) {
    this.world = world;
    this.sound = sound;
    this.status = '';
    this.won = false;
    this.cartRunning = false;
    this.cartDone = false;
    this.bestHeight = 0;
    this.lastQuakeAt = -10;
  }

  /** Reset the bookkeeping when the challenge changes. */
  reset() {
    this.status = '';
    this.won = false;
    this.cartRunning = false;
    this.cartDone = false;
    this.bestHeight = 0;
  }

  /** The cart the bridge challenge rolls across the gap. */
  runCart() {
    if (this.world.challenge !== 'bridge' || this.cartRunning) return;
    this.world.spawnCart();
    this.cartRunning = true;
    this.cartDone = false;
    this.status = 'Gerobak jalan… tahan ya, jembatan!';
    this.sound.click();
  }

  /** A quake for the tower challenge, with a short cooldown. */
  quake(now) {
    if (this.world.challenge !== 'tower') return;
    if (now - this.lastQuakeAt < 2) return;
    this.lastQuakeAt = now;
    this.world.engine.quake();
    this.sound.rumble();
    this.status = 'GEMPA! Menara goyang…';
  }

  /** The wind button: a gust across the whole world. */
  blow() {
    this.world.engine.blow(520, 1.4);
    this.status = 'Angin kencang bertiup!';
  }

  /** One tick of challenge logic, after the physics step. */
  tick(now) {
    const world = this.world;
    if (world.challenge === 'bridge' && this.cartRunning && world.cart && !this.cartDone) {
      const cart = world.cart;
      const cx = (cart.corners[0].x + cart.corners[1].x) / 2;
      const cy = (cart.corners[0].y + cart.corners[3].y) / 2;
      if (cx > 890) {
        this.cartDone = true;
        this.won = true;
        const points = bridgeScore(world.beamsUsed);
        world.score += points;
        this.status = `JEMBATAN TAHAN! +${points} poin`;
        this.sound.pop();
      } else if (cy > 700 || cx < 40) {
        this.cartDone = true;
        this.status = 'Gerobak jatuh… perkuat jembatannya!';
        this.sound.thud(0.8);
      }
    }
    if (world.challenge === 'tower') {
      const height = world.towerHeight();
      if (height > this.bestHeight) {
        this.bestHeight = height;
        world.score = towerScore(height);
      }
      if (now - this.lastQuakeAt < 3 && now - this.lastQuakeAt > 0.5) {
        if (height < this.bestHeight * 0.5 && this.bestHeight > 2) {
          this.status = `RUNTUH! Rekor menara: ${this.bestHeight.toFixed(1)} m`;
        }
      }
    }
    if (world.challenge === 'demolish') {
      const fallen = world.demolishedCount();
      if (world.targetTotal > 0) {
        world.score = demolishScore(fallen, world.targetTotal);
        if (fallen === world.targetTotal && !this.won) {
          this.won = true;
          this.status = `TARGET HANCUR TOTAL! +${world.score} poin`;
          this.sound.pop();
        } else if (fallen > 0) {
          this.status = `Target jatuh: ${fallen}/${world.targetTotal}`;
        }
      }
    }
  }

  /** The height line the tower challenge shows, in metres. */
  towerHeight() {
    return this.world.towerHeight();
  }

  /** The metre mark one metre stands for, for the painter's ruler. */
  get pixelsPerMetre() {
    return PIXELS_PER_METRE;
  }
}
