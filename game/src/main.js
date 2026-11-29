// Runtuh! — Collapse Lab. The controller: boots the world, runs the loop,
// and answers every button, tool and key. Shot mode (?shot=1..4) stages one
// scene, steps it forward, draws once and stops — that frame is a screenshot.

import { WORLD_WIDTH, WORLD_HEIGHT, STEP, GROUND_Y } from './config.js';
import { World } from './world.js';
import { drawWorld } from './render.js';
import { SoundBank } from './audio.js';
import { ChallengeBook } from './challenges.js';
import { InputHandler } from './input.js';
import { GameUI } from './ui.js';
import { stageShot } from './shots.js';
import { mulberry32 } from './rng.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.world = new World();
    this.sound = new SoundBank();
    this.challenges = new ChallengeBook(this.world, this.sound);
    this.ui = new GameUI(this);
    this.input = new InputHandler(this.canvas, this);
    this.tool = 'beam';
    this.grabbed = null;
    this.time = 0;
    this.shotMode = false;
    this.labels = { showRuler: false, targetMark: false, heightMetres: 0 };
    this.world.engine.onBreak = () => {
      this.sound.crack();
      this.world.engine.shake = Math.max(this.world.engine.shake, 5);
    };
    this.world.engine.onImpact = (x, y, hard) => this.sound.thud(hard);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.selectTool('beam');
    this.selectChallenge('sandbox');
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(320, Math.round(rect.width));
    this.canvas.height = Math.max(240, Math.round(rect.height));
  }

  /** The canvas transform the painter uses, so input can invert it. */
  viewTransform() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const scale = Math.min(w / WORLD_WIDTH, h / WORLD_HEIGHT);
    return { scale, ox: (w - WORLD_WIDTH * scale) / 2, oy: (h - WORLD_HEIGHT * scale) / 2 };
  }

  screenToWorld(sx, sy) {
    const t = this.viewTransform();
    return { x: (sx - t.ox) / t.scale, y: (sy - t.oy) / t.scale };
  }

  selectTool(toolId) {
    this.tool = toolId;
    this.ui.selectTool(toolId);
    this.sound.click();
  }

  selectChallenge(challengeId) {
    this.world.reset(challengeId);
    this.challenges.reset();
    if (challengeId === 'demolish') this.world.buildTarget(mulberry32(7));
    if (challengeId === 'sandbox') {
      this.world.addCrate(300, GROUND_Y - 28, 56);
      this.world.addCrate(356, GROUND_Y - 28, 56);
      this.world.addCrate(328, GROUND_Y - 84, 56);
      this.world.addWheel(520, GROUND_Y - 24);
      this.world.addBeam(700, GROUND_Y - 90, 860, GROUND_Y - 130);
    }
    this.labels = { showRuler: challengeId === 'tower', targetMark: challengeId === 'demolish', heightMetres: 0 };
    this.ui.selectChallenge(challengeId);
    this.ui.setScore(0);
  }

  placeBeam(x0, y0, x1, y1) {
    const part = this.world.addBeam(x0, y0, x1, y1);
    if (part) this.sound.click();
  }

  placeRope(x0, y0, x1, y1) {
    const part = this.world.addRope(x0, y0, x1, y1);
    if (part) this.sound.click();
  }

  placePlank(x, y) {
    this.world.addPlank(x, y);
    this.sound.click();
  }

  placeWheel(x, y) {
    this.world.addWheel(x, y);
    this.sound.click();
  }

  placeWeight(x, y) {
    this.world.addWeight(x, y);
    this.sound.click();
  }

  placeWreckingBall(x) {
    const anchorX = Math.max(220, Math.min(1060, x));
    this.world.addWreckingBall(anchorX, anchorX - 260);
    const ball = this.world.wreckingBall.ball;
    ball.p.px = ball.p.x - 4;
    this.sound.click();
  }

  eraseAt(x, y) {
    const part = this.world.partAt(x, y);
    if (part) {
      this.world.removePart(part);
      this.world.engine.spawnDust(x, y, 8, 40);
      this.sound.click();
    }
  }

  grabAt(x, y) {
    const ball = this.world.engine.nearestBall(x, y, 60);
    if (ball) {
      this.grabbed = ball.p;
      return ball.p;
    }
    const p = this.world.engine.nearestParticle(x, y, 30);
    if (p && !p.pinned) {
      this.grabbed = p;
      return p;
    }
    return null;
  }

  grabMove(particle, x, y) {
    particle.x = x;
    particle.y = y;
    particle.px = x;
    particle.py = y;
  }

  grabEnd() {
    this.grabbed = null;
  }

  primaryAction() {
    const challenge = this.world.challenge;
    if (challenge === 'bridge') {
      this.challenges.runCart();
      return;
    }
    if (challenge === 'tower') {
      this.challenges.quake(this.time);
      return;
    }
    if (challenge === 'demolish') {
      if (this.world.ballsLeft <= 0) {
        this.ui.setStatus('Bola habis! Bersihkan untuk coba lagi.');
        return;
      }
      this.world.ballsLeft--;
      this.placeWreckingBall(760);
      this.ui.setStatus(`Bola tersisa: ${this.world.ballsLeft}`);
      return;
    }
    this.placeWreckingBall(700);
  }

  quake() {
    this.challenges.quake(this.time);
  }

  blowWind() {
    this.challenges.blow();
    this.sound.click();
  }

  clearParts() {
    const challenge = this.world.challenge;
    this.selectChallenge(challenge);
    this.ui.setStatus('Bersih. Bangun lagi!');
  }

  toggleSound() {
    this.sound.enabled = !this.sound.enabled;
    this.ui.setSoundOn(this.sound.enabled);
  }

  /** One fixed step: physics, then challenge logic, then the HUD. */
  stepWorld(dt) {
    this.time += dt;
    this.world.engine.step(dt);
    this.challenges.tick(this.time);
    this.refreshHud();
  }

  refreshHud() {
    const world = this.world;
    let extra = '';
    if (world.challenge === 'tower') {
      const h = world.towerHeight();
      this.labels.heightMetres = h;
      extra = ` · Tinggi ${h.toFixed(1)} m`;
    } else if (world.challenge === 'demolish') {
      extra = ` · Jatuh ${world.demolishedCount()}/${world.targetTotal}`;
    } else if (world.challenge === 'bridge') {
      extra = ` · Balok ${world.beamsUsed}`;
    }
    this.ui.setScore(world.score, extra);
    if (this.challenges.status) this.ui.setStatus(this.challenges.status);
  }

  draw() {
    const shake = this.world.engine.shake;
    const view = {
      width: this.canvas.width,
      height: this.canvas.height,
      shakeX: shake > 0 ? (Math.random() - 0.5) * shake : 0,
      shakeY: shake > 0 ? (Math.random() - 0.5) * shake : 0,
      ghost: this.input.ghost,
    };
    drawWorld(this.ctx, this.world, view, this.labels);
  }

  /** The live loop: fixed steps, capped so a slow frame never spirals. */
  loop = (now) => {
    if (this.shotMode) return;
    requestAnimationFrame(this.loop);
    if (!this.lastNow) this.lastNow = now;
    let dt = (now - this.lastNow) / 1000;
    this.lastNow = now;
    if (dt > 0.1) dt = 0.1;
    this.accumulator = (this.accumulator || 0) + dt;
    let steps = 0;
    while (this.accumulator >= STEP && steps < 4) {
      this.stepWorld(STEP);
      this.accumulator -= STEP;
      steps++;
    }
    if (steps === 4) this.accumulator = 0;
    this.draw();
  };

  start() {
    const params = new URLSearchParams(window.location.search);
    const shot = Number(params.get('shot') || 0);
    if (shot >= 1 && shot <= 4) {
      this.shotMode = true;
      this.labels = stageShot(shot, this);
      this.refreshHud();
      this.draw();
      window.__shotReady = true;
      return;
    }
    requestAnimationFrame(this.loop);
  }
}

const game = new Game();
game.start();
