export function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

export function easeOutBounce(t) {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) return n1 * t * t;
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
  return n1 * (t -= 2.625 / d1) * t + 0.984375;
}

function withSpeed(duration, animationSpeed) {
  const safeSpeed = Math.max(0.25, Number(animationSpeed) || 1);
  return Math.round(duration / safeSpeed);
}

export function makeMergeAnimations(merges, animationSpeed = 1) {
  return merges.map((merge) => ({
    kind: "merge",
    duration: withSpeed(220, animationSpeed),
    elapsed: 0,
    cells: merge.cells,
    spawn: merge.spawn,
  }));
}

export function makeFallAnimations(moves, animationSpeed = 1) {
  return moves.map((move) => ({
    kind: "fall",
    duration: withSpeed(420, animationSpeed),
    elapsed: 0,
    from: move.from,
    to: move.to,
  }));
}

export function makeSpawnAnimations(spawns, animationSpeed = 1) {
  return spawns.map((spawn) => ({
    kind: "spawn",
    duration: withSpeed(300, animationSpeed),
    elapsed: 0,
    to: spawn.to,
    fromRow: spawn.fromRow,
  }));
}

export function tickAnimations(animations, dt) {
  for (const animation of animations) {
    animation.elapsed += dt;
  }
  return animations.filter((animation) => animation.elapsed < animation.duration);
}

export function normalizedT(animation) {
  return Math.min(1, animation.elapsed / animation.duration);
}
