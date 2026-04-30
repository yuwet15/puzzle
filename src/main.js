import { CANVAS_SIZE } from "./constants.js";
import { Game } from "./game.js";
import { wireInput } from "./input.js";
import { render } from "./render.js";
import { SpriteStore } from "./sprites.js";

const canvas = document.getElementById("game");
const hud = document.getElementById("hud");
const configHud = document.getElementById("config");
const stepsPill = document.getElementById("stepsPill");
const level5Pill = document.getElementById("level5Pill");
const installBtn = document.getElementById("installBtn");
const networkBadge = document.getElementById("networkBadge");
const offlineBadge = document.getElementById("offlineBadge");
const seedInput = document.getElementById("seedInput");
const zoomInput = document.getElementById("zoomInput");
const speedInput = document.getElementById("speedInput");
const themeInput = document.getElementById("themeInput");
const applyViewBtn = document.getElementById("applyViewBtn");
canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

const ctx = canvas.getContext("2d");

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, number));
}

const params = new URLSearchParams(window.location.search);
function sanitizeTheme(value) {
  return value === "light" || value === "neon" ? value : "dark";
}

let settings = {
  seed: Number.parseInt(params.get("seed") ?? "1337", 10) || 1337,
  zoom: clamp(params.get("zoom"), 0.7, 1.6, 1),
  speed: clamp(params.get("speed"), 0.5, 2.5, 1),
  theme: sanitizeTheme(params.get("theme") ?? "dark"),
};

let game = null;
let inputWired = false;
let deferredInstallPrompt = null;
const spriteStore = new SpriteStore();

function applyTheme(theme) {
  document.body.classList.remove("theme-light", "theme-neon");
  if (theme === "light") document.body.classList.add("theme-light");
  if (theme === "neon") document.body.classList.add("theme-neon");
}

function syncControlsFromSettings() {
  seedInput.value = String(settings.seed);
  zoomInput.value = String(settings.zoom);
  speedInput.value = String(settings.speed);
  themeInput.value = settings.theme;
}

function updateUrlFromSettings() {
  const next = new URLSearchParams();
  next.set("seed", String(settings.seed));
  next.set("zoom", String(settings.zoom));
  next.set("speed", String(settings.speed));
  next.set("theme", settings.theme);
  const nextUrl = `${window.location.pathname}?${next.toString()}`;
  window.history.replaceState({}, "", nextUrl);
}

function bootGame() {
  applyTheme(settings.theme);
  canvas.style.transform = `scale(${settings.zoom})`;
  game = new Game({ seed: settings.seed, animationSpeed: settings.speed });
  if (!inputWired) {
    wireInput(canvas, () => game);
    inputWired = true;
  }
  game.startResolving();
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 640px)").matches;
}

function updateHudText() {
  if (isMobileViewport()) {
    hud.textContent = "Mobile: swipe to move. Edge swipe out discards.";
  } else {
    hud.textContent = "Swipe to adjacent tile to swap. Swipe out from edge tiles to discard.";
  }
}

function blockMobileZoom() {
  const block = (event) => event.preventDefault();
  document.addEventListener("gesturestart", block, { passive: false });
  document.addEventListener("gesturechange", block, { passive: false });
  document.addEventListener("gestureend", block, { passive: false });
  document.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    },
    { passive: false },
  );
  document.addEventListener(
    "touchmove",
    (event) => {
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    },
    { passive: false },
  );
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    offlineBadge.textContent = "Offline cache: unsupported";
    offlineBadge.classList.add("warn");
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register("./sw.js");
    await navigator.serviceWorker.ready;
    offlineBadge.textContent = "Offline cache: ready";
    offlineBadge.classList.remove("warn");
    offlineBadge.classList.add("ok");
    registration.update();
  } catch (error) {
    offlineBadge.textContent = "Offline cache: failed";
    offlineBadge.classList.add("warn");
    console.error("Service worker registration failed:", error);
  }
}

function updateNetworkBadge() {
  const online = navigator.onLine;
  networkBadge.textContent = `Network: ${online ? "online" : "offline"}`;
  networkBadge.classList.toggle("warn", !online);
}

function wireInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installBtn.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installBtn.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    installBtn.hidden = true;
  });
}

function applySettingsFromInputs() {
  settings = {
    seed: Number.parseInt(seedInput.value || "1337", 10) || 1337,
    zoom: clamp(zoomInput.value, 0.7, 1.6, 1),
    speed: clamp(speedInput.value, 0.5, 2.5, 1),
    theme: sanitizeTheme(themeInput.value),
  };
  syncControlsFromSettings();
  updateUrlFromSettings();
  bootGame();
}

syncControlsFromSettings();
blockMobileZoom();
spriteStore.preloadAll();
bootGame();
updateHudText();
wireInstallPrompt();
updateNetworkBadge();
registerServiceWorker();

applyViewBtn.addEventListener("click", () => {
  applySettingsFromInputs();
});
window.addEventListener("resize", updateHudText);
window.addEventListener("online", updateNetworkBadge);
window.addEventListener("offline", updateNetworkBadge);

let last = performance.now();
function frame(now) {
  const dt = Math.min(33, now - last);
  last = now;
  game.update(dt);
  stepsPill.textContent = `Steps: ${game.steps}`;
  level5Pill.textContent = `L5 generated: ${game.generatedLevel5Count}`;
  if (game.swipeHint && performance.now() <= game.swipeHintUntil) {
    hud.textContent = `${game.swipeHint} action`;
  } else {
    updateHudText();
  }
  configHud.textContent = `View: seed=${settings.seed}, zoom=${settings.zoom.toFixed(2)}, speed=${settings.speed.toFixed(2)}, theme=${settings.theme}`;
  render(ctx, game, spriteStore);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
