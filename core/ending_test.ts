import { assertEquals } from "@std/assert";
import {
  apply,
  CAPSTONE,
  type Command,
  newGame,
  type RecipeName,
  RECIPES,
} from "./mod.ts";
import { findCell } from "./test_helpers.ts";

Deno.test("making the capstone ends the game", () => {
  const state = newGame(7);
  state.inventory = { ...RECIPES[CAPSTONE].inputs };

  const events = apply(state, { type: "craft", recipe: CAPSTONE });

  assertEquals(events.map((e) => e.type), ["crafted", "ended"]);
  assertEquals(state.won, true);
});

Deno.test("after the ending, every command does nothing", () => {
  const state = newGame(7);
  state.inventory = { ...RECIPES[CAPSTONE].inputs };
  apply(state, { type: "craft", recipe: CAPSTONE });
  state.player = findCell(7, "mine");
  state.inventory = { gold: 1000 };

  const commands: Command[] = [
    { type: "move", direction: "north" },
    { type: "move", direction: "south" },
    { type: "move", direction: "east" },
    { type: "move", direction: "west" },
    { type: "gather" },
    ...(Object.keys(RECIPES) as RecipeName[]).map((recipe): Command => ({
      type: "craft",
      recipe,
    })),
  ];
  for (const command of commands) {
    const snapshot = JSON.parse(JSON.stringify(state));
    assertEquals(apply(state, command), []);
    assertEquals(state, snapshot);
  }
});
