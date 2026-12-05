import { assertEquals } from "@std/assert";
import { canReach } from "./can_reach.ts";
import {
  BASE_GOLD_CAP,
  CAPSTONE,
  GOLD_CAP_WITH,
  OPENED_BY,
  type Recipe,
  RECIPES,
} from "./mod.ts";

Deno.test("your real table can make everything, including royal gold", () => {
  const { reached, unmade } = canReach(RECIPES);
  assertEquals(unmade, []);
  assertEquals(reached.has("royal gold"), true);
});

Deno.test("a recipe that needs its own output is unreachable", () => {
  const broken: Record<string, Recipe> = {
    ...RECIPES,
    crown: { inputs: { crown: 1, gold: 1 }, output: "crown" },
  };
  assertEquals(canReach(broken).unmade, ["crown"]);
});

Deno.test("an opener that needs the loot behind its own barrier is a deadlock", () => {
  const deadlock: Record<string, Recipe> = {
    "fireball scroll": {
      inputs: { "royal gold": 1 },
      output: "fireball scroll",
    },
  };
  const { reached, unmade } = canReach(deadlock);
  assertEquals(unmade, ["fireball scroll"]);
  assertEquals(reached.has("royal gold"), false);
});

Deno.test("no recipe spends an opener", () => {
  const openers = new Set<string | undefined>(Object.values(OPENED_BY));
  const spent: string[] = [];
  for (const [name, recipe] of Object.entries(RECIPES)) {
    for (const item of Object.keys(recipe.inputs)) {
      if (openers.has(item)) spent.push(`${name} spends ${item}`);
    }
  }
  assertEquals(spent, []);
});

Deno.test("the capstone can be reached", () => {
  assertEquals(canReach(RECIPES).reached.has(RECIPES[CAPSTONE].output), true);
});

Deno.test("every recipe's gold cost fits under some gold limit", () => {
  const biggest = Math.max(BASE_GOLD_CAP, ...Object.values(GOLD_CAP_WITH));
  const tooBig = (Object.entries(RECIPES) as [string, Recipe][])
    .filter(([, recipe]) => (recipe.inputs.gold ?? 0) > biggest)
    .map(([name]) => name);
  assertEquals(tooBig, []);
});

Deno.test("every opener is a permanent upgrade", () => {
  const permanent = new Set(
    (Object.values(RECIPES) as Recipe[])
      .filter((recipe) => recipe.permanent)
      .map((recipe) => recipe.output),
  );
  const loose = Object.values(OPENED_BY).filter((item) =>
    item && !permanent.has(item)
  );
  assertEquals(loose, []);
});
