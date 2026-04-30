import { COLS, MAX_LEVEL, ROWS, TYPE_COUNT } from "./constants.js";

export function createCell(type, level = 1) {
  return { type, level };
}

export function cloneGrid(grid) {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createSeededRng(seed = 123456789) {
  let state = seed >>> 0;
  return function rng() {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createRandomCell(rng = Math.random) {
  return createCell(Math.floor(rng() * TYPE_COUNT), 1);
}

export function createGrid(rows = ROWS, cols = COLS, rng = Math.random) {
  const grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => createRandomCell(rng)),
  );
  return grid;
}

function equal3(a, b, c) {
  return (
    a !== null &&
    b !== null &&
    c !== null &&
    a.type === b.type &&
    b.type === c.type &&
    a.level === b.level &&
    b.level === c.level
  );
}

export function detectTriplets(grid) {
  const matches = [];

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c <= COLS - 3; c += 1) {
      if (equal3(grid[r][c], grid[r][c + 1], grid[r][c + 2])) {
        matches.push([
          { r, c },
          { r, c: c + 1 },
          { r, c: c + 2 },
        ]);
      }
    }
  }

  for (let c = 0; c < COLS; c += 1) {
    for (let r = 0; r <= ROWS - 3; r += 1) {
      if (equal3(grid[r][c], grid[r + 1][c], grid[r + 2][c])) {
        matches.push([
          { r, c },
          { r: r + 1, c },
          { r: r + 2, c },
        ]);
      }
    }
  }

  return matches;
}

export function buildMerges(matches, grid) {
  return matches.map((triplet) => {
    const center = triplet[1];
    const base = grid[triplet[0].r][triplet[0].c];

    return {
      cells: triplet,
      spawn: center,
      type: base.type,
      level: base.level + 1,
    };
  });
}

export function applyMerges(grid, merges) {
  const toDelete = new Set();
  let generatedLevel5 = 0;

  for (const merge of merges) {
    for (const cell of merge.cells) {
      toDelete.add(`${cell.r},${cell.c}`);
    }
  }

  for (const key of toDelete) {
    const [r, c] = key.split(",").map(Number);
    grid[r][c] = null;
  }

  for (const merge of merges) {
    const { r, c } = merge.spawn;
    const level = Math.min(merge.level, MAX_LEVEL);
    grid[r][c] = {
      type: merge.type,
      level,
    };
    if (level === MAX_LEVEL) {
      generatedLevel5 += 1;
    }
  }

  return { generatedLevel5 };
}

export function computeGravity(grid) {
  const moves = [];

  for (let c = 0; c < COLS; c += 1) {
    let target = ROWS - 1;

    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (grid[r][c]) {
        if (r !== target) {
          moves.push({ from: { r, c }, to: { r: target, c } });
        }
        target -= 1;
      }
    }
  }

  return moves;
}

export function applyGravity(grid, moves) {
  for (const move of moves) {
    const { from, to } = move;
    grid[to.r][to.c] = grid[from.r][from.c];
    grid[from.r][from.c] = null;
  }
}

export function refill(grid, rng = Math.random) {
  const spawns = [];
  for (let c = 0; c < COLS; c += 1) {
    let missing = 0;
    for (let r = 0; r < ROWS; r += 1) {
      if (grid[r][c] === null) {
        missing += 1;
      }
    }

    for (let r = 0; r < ROWS; r += 1) {
      if (grid[r][c] === null) {
        const cell = createRandomCell(rng);
        grid[r][c] = cell;
        spawns.push({ to: { r, c }, fromRow: -missing, cell });
        missing -= 1;
      }
    }
  }
  return spawns;
}

export function areAdjacent(a, b) {
  const dr = Math.abs(a.r - b.r);
  const dc = Math.abs(a.c - b.c);
  return dr + dc === 1;
}

export function swapCells(grid, a, b) {
  const temp = grid[a.r][a.c];
  grid[a.r][a.c] = grid[b.r][b.c];
  grid[b.r][b.c] = temp;
}

export function discardCell(grid, pos) {
  if (!grid[pos.r]?.[pos.c]) {
    return false;
  }
  grid[pos.r][pos.c] = null;
  return true;
}
