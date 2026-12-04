import type { Items } from "./terrain.ts";

export type Recipe = { inputs: Items; output: string };

export const RECIPES = {
  "coin purse": { inputs: { gold: 3 }, output: "coin purse" },
  "fireball scroll": { inputs: { gold: 6 }, output: "fireball scroll" },
  "gold-coin blanket": {
    inputs: { "royal gold": 3, "coin purse": 1 },
    output: "gold-coin blanket",
  },
} satisfies Record<string, Recipe>;

export type RecipeName = keyof typeof RECIPES;
export const CAPSTONE: RecipeName = "gold-coin blanket";
