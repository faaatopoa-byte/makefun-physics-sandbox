// The screenshot scenes behind ?shot=1..4. Each one builds a real scene
// from the game's own builders, then plays the real physics forward a fixed
// number of steps, so the frame is what a short game really looks like.
// Shot 1 is the cover: the most dramatic collapse, toolbar in view.

import { STEP } from './config.js';
import { mulberry32 } from './rng.js';

/** Step the world forward `seconds` of physics, in fixed slices. */
function playFor(game, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) game.stepWorld(STEP);
}

/** Shot 1 (cover): a bridge, a cart mid-crossing, a wrecking ball swinging in. */
function stageCollapse(game) {
  game.selectChallenge('bridge');
  const random = mulberry32(11);
  game.world.buildDemoBridge();
  game.world.spawnCart();
  game.world.addWreckingBall(640, 260);
  const ball = game.world.wreckingBall.ball;
  ball.p.px = ball.p.x - 4.5;
  playFor(game, 2.3);
  return { showRuler: false, targetMark: false };
}

/** Shot 2: a tall tower standing, a beam mid-drop, the build result on show. */
function stageBuild(game) {
  game.selectChallenge('tower');
  const random = mulberry32(23);
  game.world.buildDemoTower(random);
  const beam = game.world.addBeam(760, 300, 880, 330);
  if (beam) {
    beam.a.px = beam.a.x - 1;
    beam.b.px = beam.b.x - 1;
  }
  game.world.addWheel(220, 690);
  game.world.addWeight(1020, 690);
  playFor(game, 0.4);
  return { showRuler: true, heightMetres: game.world.towerHeight(), targetMark: false };
}

/** Shot 3: the tower a moment after a quake, pieces flying, dust in the air. */
function stageTowerCollapse(game) {
  game.selectChallenge('tower');
  const random = mulberry32(37);
  game.world.buildDemoTower(random);
  game.world.addCrate(700, 340, 52);
  game.world.engine.quake(300);
  game.sound.rumble();
  playFor(game, 1.7);
  return { showRuler: true, heightMetres: game.world.towerHeight(), targetMark: false };
}

/** Shot 4: the wrecking ball smashing the target wall, crates flying. */
function stageWrecking(game) {
  game.selectChallenge('demolish');
  const random = mulberry32(41);
  game.world.buildTarget(random);
  // Anchor above the wall, ball released far to the left: the long rope
  // lets the ball swing down through the wall's height instead of over it.
  game.world.addWreckingBall(950, 450);
  playFor(game, 1.6);
  return { showRuler: false, targetMark: true };
}

const SCENES = {
  1: stageCollapse,
  2: stageBuild,
  3: stageTowerCollapse,
  4: stageWrecking,
};

/**
 * Stage the named shot (1..4, anything else is 1) on the game and return
 * the labels the painter needs for it.
 */
export function stageShot(number, game) {
  const scene = SCENES[number] || SCENES[1];
  return scene(game);
}
