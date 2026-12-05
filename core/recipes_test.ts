import { assertEquals } from "@std/assert";
import { apply, CAPSTONE, newGame, RECIPES, YIELDS } from "./mod.ts";

Deno.test("crafting spends the inputs and adds the output", () => {
  const state = newGame(7);
  state.inventory = { ...RECIPES["coin purse"].inputs };

  const events = apply(state, { type: "craft", recipe: "coin purse" });

  assertEquals(state.inventory, { [RECIPES["coin purse"].output]: 1 });
  assertEquals(events[0].type, "crafted");
});

Deno.test("a failed craft changes nothing and says what is missing", () => {
  const state = newGame(7);
  const before = JSON.parse(JSON.stringify(state));

  const events = apply(state, { type: "craft", recipe: "coin purse" });

  assertEquals(state, before);
  assertEquals(events, [{
    type: "cannotCraft",
    recipe: "coin purse",
    missing: RECIPES["coin purse"].inputs,
  }]);
});

Deno.test("every recipe input can be gathered or made", () => {
  const sources = new Set<string>();
  for (const items of Object.values(YIELDS)) {
    for (const item of Object.keys(items)) sources.add(item);
  }
  for (const recipe of Object.values(RECIPES)) sources.add(recipe.output);

  const unsourced: string[] = [];
  for (const [name, recipe] of Object.entries(RECIPES)) {
    for (const item of Object.keys(recipe.inputs)) {
      if (!sources.has(item)) unsourced.push(`${name} needs ${item}`);
    }
  }
  assertEquals(unsourced, []);
});

Deno.test("a crafted event keeps its inventory after a later craft", () => {
  const state = newGame(7);
  state.inventory = { gold: 100 };
  const cost = RECIPES["coin purse"].inputs.gold;

  const [first] = apply(state, { type: "craft", recipe: "coin purse" });
  apply(state, { type: "craft", recipe: "coin purse" });

  assertEquals(first, {
    type: "crafted",
    recipe: "coin purse",
    inventory: { gold: 100 - cost, "coin purse": 1 },
  });
});

Deno.test("an upgrade can only be made once", () => {
  const state = newGame(7);
  state.inventory = { gold: 100 };
  apply(state, { type: "craft", recipe: "coin purse" });
  const before = JSON.parse(JSON.stringify(state));

  const events = apply(state, { type: "craft", recipe: "coin purse" });

  assertEquals(events, [{ type: "alreadyOwned", recipe: "coin purse" }]);
  assertEquals(state, before);
});

Deno.test("an upgrade used as an input is not spent", () => {
  const state = newGame(7);
  state.inventory = { ...RECIPES[CAPSTONE].inputs };
  apply(state, { type: "craft", recipe: CAPSTONE });
  assertEquals(state.inventory["coin purse"], 1);
});
