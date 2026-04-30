import {
  applyGravity,
  applyMerges,
  buildMerges,
  computeGravity,
  createCell,
  detectTriplets,
  discardCell,
  refill,
} from "../src/board.js";
import { COLS, ROWS } from "../src/constants.js";

function emptyGrid() {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function countMatchesInLine(n) {
  const grid = emptyGrid();
  for (let c = 0; c < n; c += 1) grid[0][c] = createCell(1, 1);
  return detectTriplets(grid).length;
}

function testLineCounts() {
  assert(countMatchesInLine(3) === 1, "3 en linea debe dar 1 merge");
  assert(countMatchesInLine(4) === 2, "4 en linea debe dar 2 merges");
  assert(countMatchesInLine(5) === 3, "5 en linea debe dar 3 merges");
  assert(countMatchesInLine(6) === 4, "6 en linea debe dar 4 merges");
}

function testLShape() {
  const grid = emptyGrid();
  grid[0][0] = createCell(2, 1);
  grid[1][0] = createCell(2, 1);
  grid[2][0] = createCell(2, 1);
  grid[2][1] = createCell(2, 1);
  grid[2][2] = createCell(2, 1);
  assert(detectTriplets(grid).length === 2, "Forma L debe descomponer en 2 tripletas");
}

function testOverlapDeleteOnceAndMultipleSpawns() {
  const grid = emptyGrid();
  for (let c = 0; c < 4; c += 1) grid[0][c] = createCell(3, 2);
  const matches = detectTriplets(grid);
  const merges = buildMerges(matches, grid);
  applyMerges(grid, merges);
  assert(grid[0][1] && grid[0][1].level === 3, "Primer centro debe spawnear level+1");
  assert(grid[0][2] && grid[0][2].level === 3, "Segundo centro debe spawnear level+1");
  assert(grid[0][0] === null && grid[0][3] === null, "Celdas de borde deben eliminarse una sola vez");
}

function testCascadeMultiple() {
  const grid = emptyGrid();
  // Primera cascada horizontal en fila 3.
  grid[3][0] = createCell(1, 1);
  grid[3][1] = createCell(1, 1);
  grid[3][2] = createCell(1, 1);
  // Piezas arriba para caer y formar segunda tripleta vertical en col 1.
  grid[0][1] = createCell(4, 1);
  grid[1][1] = createCell(4, 1);
  grid[2][1] = createCell(4, 1);

  const matches1 = detectTriplets(grid);
  const merges1 = buildMerges(matches1, grid);
  applyMerges(grid, merges1);
  const falls1 = computeGravity(grid);
  applyGravity(grid, falls1);
  refill(grid, () => 0);

  const matches2 = detectTriplets(grid);
  assert(matches2.length >= 1, "Debe existir al menos una cascada posterior");
}

function testDiscard() {
  const grid = emptyGrid();
  grid[5][0] = createCell(0, 1);
  const removed = discardCell(grid, { r: 5, c: 0 });
  assert(removed, "Discard debe devolver true para celda existente");
  assert(grid[5][0] === null, "Discard debe eliminar la celda");
}

function testRefillComplete() {
  const grid = emptyGrid();
  const spawns = refill(grid, () => 0.2);
  assert(spawns.length === ROWS * COLS, "Refill completo debe llenar todo");
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      assert(grid[r][c] !== null, "No debe quedar null tras refill");
      assert(grid[r][c].level === 1, "Refill debe crear level 1");
    }
  }
}

export function runBoardTests() {
  const tests = [
    testLineCounts,
    testLShape,
    testOverlapDeleteOnceAndMultipleSpawns,
    testCascadeMultiple,
    testDiscard,
    testRefillComplete,
  ];
  const results = [];
  for (const test of tests) {
    try {
      test();
      results.push({ name: test.name, ok: true });
    } catch (error) {
      results.push({ name: test.name, ok: false, error: String(error.message || error) });
    }
  }
  return results;
}
