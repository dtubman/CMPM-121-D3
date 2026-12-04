import type { Recipe } from "./recipes.ts";
import { OPENED_BY, type Terrain, YIELDS } from "./terrain.ts";

export function canReach(
  recipes: Record<string, Recipe>,
): { reached: Set<string>; unmade: string[] } {
  const terrains = Object.keys(YIELDS) as Terrain[];
  const reached = new Set<string>();
  const made = new Set<string>();

  let changed = true;
  while (changed) {
    const before = reached.size + made.size;

    for (const terrain of terrains) {
      const opener = OPENED_BY[terrain];
      if (opener === undefined || reached.has(opener)) {
        for (const item of Object.keys(YIELDS[terrain])) reached.add(item);
      }
    }

    for (const [name, recipe] of Object.entries(recipes)) {
      if (made.has(name)) continue;
      if (Object.keys(recipe.inputs).every((item) => reached.has(item))) {
        made.add(name);
        reached.add(recipe.output);
      }
    }

    changed = reached.size + made.size > before;
  }

  return {
    reached,
    unmade: Object.keys(recipes).filter((name) => !made.has(name)),
  };
}
