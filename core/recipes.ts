import type { Items } from "./terrain.ts";

export type Recipe = { inputs: Items; output: string };

export const RECIPES = {
  "coin purse": { inputs: { gold: 3 }, output: "coin purse" },
  "fireball scroll": { inputs: { gold: 6 }, output: "fireball scroll" },
} satisfies Record<string, Recipe>;

export type RecipeName = keyof typeof RECIPES;
