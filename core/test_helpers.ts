import { type Terrain, terrainAt } from "./mod.ts";

export function findCell(seed: number, wanted: Terrain, skip = 0) {
  for (let r = 0; r < 80; r++) {
    for (let x = -r; x <= r; x++) {
      for (let y = -r; y <= r; y++) {
        if (terrainAt(seed, x, y) === wanted && skip-- === 0) return { x, y };
      }
    }
  }
  throw new Error(`Found no ${wanted} cell`);
}
