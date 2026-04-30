import { cellFromCanvasPoint } from "./render.js";
import { COLS, ROWS } from "./constants.js";

export function wireInput(canvas, getGame) {
  function isInsideBoard(pos) {
    return pos.r >= 0 && pos.r < ROWS && pos.c >= 0 && pos.c < COLS;
  }

  const SWIPE_THRESHOLD_PX = 18;

  function toCell(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    return cellFromCanvasPoint(x, y);
  }

  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const game = getGame();
    if (game.state !== "idle") return;
    if (event.button !== 0) return;
    const cell = toCell(event);
    if (!cell) return;
    game.drag.from = cell;
    game.drag.startX = event.clientX;
    game.drag.startY = event.clientY;
    game.drag.didSwipe = false;
  });

  canvas.addEventListener("pointerup", (event) => {
    event.preventDefault();
    const game = getGame();
    if (game.state !== "idle") {
      game.drag.from = null;
      return;
    }
    if (event.button !== 0) return;
    if (!game.drag.from) return;
    const start = game.drag.from;
    const didSwipe = game.drag.didSwipe;
    game.drag.from = null;
    game.drag.startX = 0;
    game.drag.startY = 0;
    game.drag.didSwipe = false;
    if (didSwipe) return;
    const end = toCell(event);
    if (!end) return;
    game.performSwap(start, end);
  });

  canvas.addEventListener(
    "pointermove",
    (event) => {
      const game = getGame();
      if (event.pointerType === "touch") event.preventDefault();
      if (game.state !== "idle") return;
      if (!game.drag.from || game.drag.didSwipe) return;

      const dx = event.clientX - game.drag.startX;
      const dy = event.clientY - game.drag.startY;
      if (Math.abs(dx) < SWIPE_THRESHOLD_PX && Math.abs(dy) < SWIPE_THRESHOLD_PX) {
        return;
      }

      const from = game.drag.from;
      let to = null;
      if (Math.abs(dx) >= Math.abs(dy)) {
        to = { r: from.r, c: from.c + (dx > 0 ? 1 : -1) };
      } else {
        to = { r: from.r + (dy > 0 ? 1 : -1), c: from.c };
      }

      game.drag.didSwipe = true;
      game.drag.from = null;
      game.drag.startX = 0;
      game.drag.startY = 0;
      if (isInsideBoard(to)) {
        game.setSwipeHint("Swap");
        game.performSwap(from, to);
      } else {
        // Swipe out of the board discards only edge cells.
        game.setSwipeHint("Discard");
        game.performDiscard(from);
      }
    },
    { passive: false },
  );

  canvas.addEventListener("pointercancel", () => {
    const game = getGame();
    game.drag.from = null;
    game.drag.startX = 0;
    game.drag.startY = 0;
    game.drag.didSwipe = false;
  });
}
