// The page chrome: toolbar buttons, challenge tabs, score and hints.
// One job: keep the DOM in step with the game. The game never touches the
// DOM directly; it talks to this module.

import { TOOLS, CHALLENGES, PRIMARY_ACTION } from './config.js';

/** Short glyphs drawn as text, one per tool, so no image is ever needed. */
const TOOL_GLYPHS = {
  grab: '✋',
  beam: '━',
  plank: '▬',
  wheel: '◎',
  rope: '～',
  weight: '●',
  ball: '⬤',
  erase: '✕',
};

export class GameUI {
  constructor(controller) {
    this.controller = controller;
    this.toolList = document.getElementById('tool-list');
    this.tabs = document.getElementById('challenge-tabs');
    this.scoreEl = document.getElementById('hud-score');
    this.goalEl = document.getElementById('hud-goal');
    this.statusEl = document.getElementById('hud-status');
    this.hintEl = document.getElementById('hint');
    this.primaryBtn = document.getElementById('btn-primary');
    this.windBtn = document.getElementById('btn-wind');
    this.clearBtn = document.getElementById('btn-clear');
    this.soundBtn = document.getElementById('btn-sound');
    this.buildTools();
    this.buildTabs();
    this.primaryBtn.addEventListener('click', () => controller.primaryAction());
    this.windBtn.addEventListener('click', () => controller.blowWind());
    this.clearBtn.addEventListener('click', () => controller.clearParts());
    this.soundBtn.addEventListener('click', () => controller.toggleSound());
  }

  buildTools() {
    for (const tool of TOOLS) {
      const btn = document.createElement('button');
      btn.className = 'tool-btn';
      btn.dataset.tool = tool.id;
      btn.type = 'button';
      btn.innerHTML = `<span class="tool-glyph" aria-hidden="true">${TOOL_GLYPHS[tool.id]}</span><span class="tool-label">${tool.label}</span><span class="tool-key">${tool.key}</span>`;
      btn.addEventListener('click', () => this.controller.selectTool(tool.id));
      this.toolList.appendChild(btn);
    }
  }

  buildTabs() {
    for (const challenge of CHALLENGES) {
      const btn = document.createElement('button');
      btn.className = 'tab-btn';
      btn.dataset.challenge = challenge.id;
      btn.type = 'button';
      btn.textContent = challenge.label;
      btn.addEventListener('click', () => this.controller.selectChallenge(challenge.id));
      this.tabs.appendChild(btn);
    }
  }

  /** Mark the selected tool and show its hint. */
  selectTool(toolId) {
    for (const btn of this.toolList.children) {
      btn.classList.toggle('active', btn.dataset.tool === toolId);
    }
    const tool = TOOLS.find((t) => t.id === toolId);
    if (tool) this.hintEl.textContent = `${tool.label}: ${tool.hint}`;
  }

  /** Mark the active challenge tab and rewrite the goal + primary button. */
  selectChallenge(challengeId) {
    for (const btn of this.tabs.children) {
      btn.classList.toggle('active', btn.dataset.challenge === challengeId);
    }
    const challenge = CHALLENGES.find((c) => c.id === challengeId);
    if (challenge) this.goalEl.textContent = challenge.goal;
    const action = PRIMARY_ACTION[challengeId];
    if (action) this.primaryBtn.textContent = action.label;
    this.statusEl.textContent = '';
  }

  /** The score line, refreshed every frame is cheap enough at this size. */
  setScore(score, extra = '') {
    this.scoreEl.textContent = `Skor: ${score}${extra}`;
  }

  /** The one-line status under the goal (wins, falls, quakes). */
  setStatus(text) {
    this.statusEl.textContent = text;
  }

  /** The sound toggle's label, after a flip. */
  setSoundOn(on) {
    this.soundBtn.textContent = on ? 'Suara: Nyala' : 'Suara: Mati';
  }
}
