import { MAX_LEVEL, TYPE_COUNT } from "./constants.js";

export class SpriteStore {
  constructor(basePath = "./assets/sprites") {
    this.basePath = basePath;
    this.cache = new Map();
  }

  key(type, level) {
    return `t${type}_l${level}`;
  }

  path(type, level) {
    return `${this.basePath}/t${type}_l${level}.png`;
  }

  load(type, level) {
    const key = this.key(type, level);
    const existing = this.cache.get(key);
    if (existing) return existing;

    const image = new Image();
    const entry = { status: "pending", image };
    this.cache.set(key, entry);

    image.onload = () => {
      entry.status = "loaded";
    };
    image.onerror = () => {
      entry.status = "error";
    };
    image.src = this.path(type, level);

    return entry;
  }

  preloadAll() {
    for (let type = 0; type < TYPE_COUNT; type += 1) {
      for (let level = 1; level <= MAX_LEVEL; level += 1) {
        this.load(type, level);
      }
    }
  }

  getSprite(type, level) {
    const entry = this.load(type, level);
    if (entry.status !== "loaded") return null;
    return entry.image;
  }
}
