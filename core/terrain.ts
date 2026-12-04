// The world is a pure function of a seed and coordinates. Nothing here is stored,
// so the world can be effectively unbounded while saved state stays small.

export type Terrain =
  | "field"
  | "lake"
  | "mountaintop"
  | "mine"
  | "fortification";

export type Items = Record<string, number>;

export const YIELDS: Record<Terrain, Items> = {
  field: {},
  lake: {},
  mountaintop: {},
  mine: { gold: 1 },
  fortification: { "royal gold": 1 },
};

export function terrainAt(seed: number, x: number, y: number): Terrain {
  const raw = 0.65 * noise(seed, x, y, 9) + 0.35 * noise(seed + 1, x, y, 3);
  const height = 0.5 + (raw - 0.5) * Math.min(1, Math.hypot(x, y) / 10);
  if (Math.hypot(x, y) > 5 && gridValue(seed + 3, x, y) < 0.008) {
    return "fortification";
  }
  if (height < 0.3) return "lake";
  if (height > 0.7) return "mountaintop";
  return gridValue(seed + 4, x, y) < 0.02 ? "mine" : "field";
}

export const OPENED_BY: Partial<Record<Terrain, string>> = {
  fortification: "fireball scroll",
};

export function isPassable(terrain: Terrain, inventory: Items): boolean {
  const opener = OPENED_BY[terrain];
  return opener === undefined || (inventory[opener] ?? 0) > 0;
}

// Value noise: random numbers at coarse grid points, blended between them, so
// that terrain forms regions instead of static.
function noise(seed: number, x: number, y: number, scale: number): number {
  const left = Math.floor(x / scale);
  const top = Math.floor(y / scale);
  const blendX = smooth(x / scale - left);
  const blendY = smooth(y / scale - top);
  return mix(
    mix(gridValue(seed, left, top), gridValue(seed, left + 1, top), blendX),
    mix(
      gridValue(seed, left, top + 1),
      gridValue(seed, left + 1, top + 1),
      blendX,
    ),
    blendY,
  );
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// A hash, not a generator: the same inputs give the same number in [0, 1), with
// no memory of earlier calls.
function gridValue(seed: number, x: number, y: number): number {
  let hash = Math.imul(seed, 0x9e3779b1) ^ Math.imul(x, 0x85ebca6b) ^
    Math.imul(y, 0xc2b2ae35);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
  return ((hash ^ (hash >>> 15)) >>> 0) / 2 ** 32;
}
