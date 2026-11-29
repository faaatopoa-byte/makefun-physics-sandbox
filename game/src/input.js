// Mouse, touch and keyboard input. One job: turn pointer events into game
// actions. It never owns physics; it calls the controller and keeps the
// drag ghost the painter draws.

export class InputHandler {
  constructor(canvas, controller) {
    this.canvas = canvas;
    this.controller = controller;
    this.dragging = false;
    this.dragStart = null;
    this.dragCurrent = null;
    this.grabbed = null;
    this.ghost = null;
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointercancel', () => this.onCancel());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  /** Pointer position in world coordinates, using the canvas's own mapping. */
  toWorld(event) {
    const rect = this.canvas.getBoundingClientRect();
    return this.controller.screenToWorld(event.clientX - rect.left, event.clientY - rect.top);
  }

  onDown(event) {
    event.preventDefault();
    this.controller.sound.unlock();
    const pos = this.toWorld(event);
    const tool = this.controller.tool;
    if (tool === 'grab') {
      const target = this.controller.grabAt(pos.x, pos.y);
      if (target) {
        this.grabbed = target;
        this.dragging = true;
      }
      return;
    }
    if (tool === 'beam' || tool === 'rope') {
      this.dragging = true;
      this.dragStart = pos;
      this.dragCurrent = pos;
      this.ghost = { x0: pos.x, y0: pos.y, x1: pos.x, y1: pos.y };
      return;
    }
    if (tool === 'plank') this.controller.placePlank(pos.x, pos.y);
    else if (tool === 'wheel') this.controller.placeWheel(pos.x, pos.y);
    else if (tool === 'weight') this.controller.placeWeight(pos.x, pos.y);
    else if (tool === 'ball') this.controller.placeWreckingBall(pos.x);
    else if (tool === 'erase') this.controller.eraseAt(pos.x, pos.y);
  }

  onMove(event) {
    const pos = this.toWorld(event);
    if (this.grabbed) {
      this.controller.grabMove(this.grabbed, pos.x, pos.y);
      return;
    }
    if (this.dragging && this.dragStart) {
      this.dragCurrent = pos;
      this.ghost = { x0: this.dragStart.x, y0: this.dragStart.y, x1: pos.x, y1: pos.y };
    }
  }

  onUp(event) {
    if (this.grabbed) {
      this.controller.grabEnd(this.grabbed);
      this.grabbed = null;
      this.dragging = false;
      return;
    }
    if (this.dragging && this.dragStart) {
      const end = this.toWorld(event);
      const tool = this.controller.tool;
      if (tool === 'beam') this.controller.placeBeam(this.dragStart.x, this.dragStart.y, end.x, end.y);
      else if (tool === 'rope') this.controller.placeRope(this.dragStart.x, this.dragStart.y, end.x, end.y);
    }
    this.dragging = false;
    this.dragStart = null;
    this.dragCurrent = null;
    this.ghost = null;
  }

  onCancel() {
    if (this.grabbed) this.controller.grabEnd(this.grabbed);
    this.grabbed = null;
    this.dragging = false;
    this.dragStart = null;
    this.ghost = null;
  }

  onKey(event) {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const key = event.key.toLowerCase();
    const tools = ['grab', 'beam', 'plank', 'wheel', 'rope', 'weight', 'ball', 'erase'];
    const index = ['1', '2', '3', '4', '5', '6', '7', '8'].indexOf(key);
    if (index >= 0) {
      this.controller.selectTool(tools[index]);
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      this.controller.primaryAction();
    } else if (key === 'q') {
      this.controller.quake();
    } else if (key === 'w') {
      this.controller.blowWind();
    } else if (key === 'c') {
      this.controller.clearParts();
    }
  }
}
