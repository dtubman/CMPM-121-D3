import type { Items } from "./terrain.ts";

export type Recipe = {
  inputs: Items;
  output: string;
  permanent?: boolean;
};

export const RECIPES = {
  "coin purse": { inputs: { gold: 5 }, output: "coin purse", permanent: true },
  "fireball scroll": {
    inputs: { gold: 8 },
    output: "fireball scroll",
    permanent: true,
  },
  "gold-coin blanket": {
    inputs: { "royal gold": 3, "coin purse": 1 },
    output: "gold-coin blanket",
    permanent: true,
  },
} satisfies Record<string, Recipe>;

export function isPermanent(item: string): boolean {
  return (Object.values(RECIPES) as Recipe[]).some((recipe) =>
    recipe.permanent && recipe.output === item
  );
}

export const BASE_GOLD_CAP = 5;
export const GOLD_CAP_WITH: Record<string, number> = { "coin purse": 10 };

export function goldCap(inventory: Items): number {
  let cap = BASE_GOLD_CAP;
  for (const [item, limit] of Object.entries(GOLD_CAP_WITH)) {
    if ((inventory[item] ?? 0) > 0) cap = Math.max(cap, limit);
  }
  return cap;
}

export type RecipeName = keyof typeof RECIPES;
export const CAPSTONE: RecipeName = "gold-coin blanket";
