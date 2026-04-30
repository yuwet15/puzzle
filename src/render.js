import { BOARD_PADDING, COLS, ROWS, TILE_SIZE, TYPE_COLORS } from "./constants.js";
import { easeOutBounce, easeOutCubic, normalizedT } from "./animations.js";

function tileToPx(r, c) {
  return {
    x: BOARD_PADDING + c * TILE_SIZE,
    y: BOARD_PADDING + r * TILE_SIZE,
  };
}

function drawRoundedRect(ctx, x, y, w, h, radius) {
  const rr = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCellFallback(ctx, left, top, w, h, cell, cx, cy) {
  drawRoundedRect(ctx, left, top, w, h, 10);
  ctx.fillStyle = TYPE_COLORS[cell.type];
  ctx.fill();

  const intensity = 0.2 + cell.level * 0.12;
  ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, intensity)})`;
  drawRoundedRect(ctx, left + 8, top + 8, w - 16, h - 16, 8);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 16px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`L${cell.level}`, cx, cy);
}

function drawCell(ctx, spriteStore, r, c, cell, alpha = 1, scale = 1, yOffset = 0) {
  if (!cell) return;
  const { x, y } = tileToPx(r, c);
  const size = TILE_SIZE - 10;
  const cx = x + TILE_SIZE / 2;
  const cy = y + TILE_SIZE / 2 + yOffset;
  const w = size * scale;
  const h = size * scale;
  const left = cx - w / 2;
  const top = cy - h / 2;

  ctx.save();
  ctx.globalAlpha = alpha;
  const sprite = spriteStore?.getSprite(cell.type, cell.level);
  if (sprite) {
    drawRoundedRect(ctx, left, top, w, h, 10);
    ctx.save();
    ctx.clip();
    ctx.drawImage(sprite, left, top, w, h);
    ctx.restore();
  } else {
    drawCellFallback(ctx, left, top, w, h, cell, cx, cy);
  }
  ctx.restore();
}

export function cellFromCanvasPoint(x, y) {
  const localX = x - BOARD_PADDING;
  const localY = y - BOARD_PADDING;
  if (localX < 0 || localY < 0) return null;
  const c = Math.floor(localX / TILE_SIZE);
  const r = Math.floor(localY / TILE_SIZE);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
  return { r, c };
}

export function render(ctx, game, spriteStore = null) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const fallDestinations = new Set();
  const hasFallAnimation = game.animations.some((animation) => animation.kind === "fall");
  if (hasFallAnimation) {
    for (const animation of game.animations) {
      if (animation.kind === "fall") {
        fallDestinations.add(`${animation.to.r},${animation.to.c}`);
      }
    }
  }

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const { x, y } = tileToPx(r, c);
      ctx.fillStyle = "#252b3b";
      drawRoundedRect(ctx, x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6, 10);
      ctx.fill();
    }
  }

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (fallDestinations.has(`${r},${c}`)) {
        continue;
      }
      const cell = game.grid[r][c];
      drawCell(ctx, spriteStore, r, c, cell, 1, 1, 0);
    }
  }

  for (const animation of game.animations) {
    const t = normalizedT(animation);
    if (animation.kind === "merge") {
      const k = easeOutCubic(t);
      const spawn = animation.spawn;
      for (const pos of animation.cells) {
        const cell = game.animOverlay.beforeGrid[pos.r][pos.c];
        if (!cell) continue;
        const dRow = spawn.r - pos.r;
        const yOffset = dRow * TILE_SIZE * k;
        const dCol = spawn.c - pos.c;
        const xShift = dCol * TILE_SIZE * k;

        // Draw merge pieces traveling toward the center tile.
        ctx.save();
        ctx.translate(xShift, yOffset);
        drawCell(ctx, spriteStore, pos.r, pos.c, cell, 1 - k, 1 - 0.35 * k, 0);
        ctx.restore();
      }
    } else if (animation.kind === "fall") {
      const k = easeOutCubic(t);
      const from = animation.from;
      const to = animation.to;
      const cell = game.animOverlay.beforeGravityGrid[from.r][from.c];
      if (!cell) continue;
      const yOffset = (to.r - from.r) * TILE_SIZE * k;
      drawCell(ctx, spriteStore, from.r, from.c, cell, 1, 1, yOffset);
    } else if (animation.kind === "spawn") {
      const k = easeOutBounce(t);
      const to = animation.to;
      const cell = game.grid[to.r][to.c];
      if (!cell) continue;
      const deltaRows = to.r - animation.fromRow;
      const yOffset = -deltaRows * TILE_SIZE * (1 - k);
      drawCell(ctx, spriteStore, to.r, to.c, cell, Math.min(1, 0.25 + 0.75 * k), 1, yOffset);
    }
  }

  if (game.drag.from) {
    const { x, y } = tileToPx(game.drag.from.r, game.drag.from.c);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, 10);
    ctx.stroke();
  }
}
