import {
  applyGravity,
  applyMerges,
  areAdjacent,
  buildMerges,
  cloneGrid,
  computeGravity,
  createGrid,
  createSeededRng,
  detectTriplets,
  discardCell,
  refill,
  swapCells,
} from "./board.js";
import { makeFallAnimations, makeMergeAnimations, makeSpawnAnimations, tickAnimations } from "./animations.js";

export class Game {
  constructor({ seed = 1337, animationSpeed = 1 } = {}) {
    this.rng = createSeededRng(seed);
    this.animationSpeed = animationSpeed;
    this.grid = createGrid(undefined, undefined, this.rng);
    this.animations = [];
    this.state = "idle";
    this.steps = 0;
    this.generatedLevel5Count = 0;
    this.drag = { from: null };
    this.swipeHint = "";
    this.swipeHintUntil = 0;
    this.animOverlay = {
      beforeGrid: cloneGrid(this.grid),
      beforeGravityGrid: cloneGrid(this.grid),
    };
  }

  setSwipeHint(text, ms = 700) {
    this.swipeHint = text;
    this.swipeHintUntil = performance.now() + ms;
  }

  update(dt) {
    this.animations = tickAnimations(this.animations, dt);
    if (this.state === "resolving" && this.animations.length === 0) {
      this.stepResolve();
    }
  }

  startResolving() {
    if (this.state === "idle") {
      this.state = "resolving";
    }
  }

  stepResolve() {
    const matches = detectTriplets(this.grid);
    if (matches.length === 0) {
      this.state = "idle";
      return;
    }

    const merges = buildMerges(matches, this.grid);
    this.scheduleMergeAnimations(merges);
    const mergeStats = applyMerges(this.grid, merges);
    this.generatedLevel5Count += mergeStats.generatedLevel5;

    const falls = computeGravity(this.grid);
    this.animOverlay.beforeGravityGrid = cloneGrid(this.grid);
    this.scheduleFallAnimations(falls);
    applyGravity(this.grid, falls);

    const spawns = refill(this.grid, this.rng);
    this.scheduleSpawnAnimations(spawns);
  }

  scheduleMergeAnimations(merges) {
    this.animOverlay.beforeGrid = cloneGrid(this.grid);
    this.animations.push(...makeMergeAnimations(merges, this.animationSpeed));
  }

  scheduleFallAnimations(falls) {
    this.animations.push(...makeFallAnimations(falls, this.animationSpeed));
  }

  scheduleSpawnAnimations(spawns) {
    this.animations.push(...makeSpawnAnimations(spawns, this.animationSpeed));
  }

  performSwap(a, b) {
    if (!areAdjacent(a, b)) return false;
    this.animOverlay.beforeGrid = cloneGrid(this.grid);
    swapCells(this.grid, a, b);
    this.animOverlay.beforeGravityGrid = cloneGrid(this.grid);
    this.steps += 1;
    this.startResolving();
    return true;
  }

  performDiscard(pos) {
    this.animOverlay.beforeGrid = cloneGrid(this.grid);
    if (!discardCell(this.grid, pos)) return false;
    const falls = computeGravity(this.grid);
    this.animOverlay.beforeGravityGrid = cloneGrid(this.grid);
    this.scheduleFallAnimations(falls);
    applyGravity(this.grid, falls);
    const spawns = refill(this.grid, this.rng);
    this.scheduleSpawnAnimations(spawns);
    this.steps += 1;
    this.startResolving();
    return true;
  }
}
