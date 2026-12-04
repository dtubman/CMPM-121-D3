import { assertEquals } from "@std/assert";
import { apply, newGame, YIELDS } from "./mod.ts";
import { findCell } from "./test_helpers.ts";

function besideFortification() {
  const state = newGame(7);
  const fort = findCell(7, "fortification");
  state.player = { x: fort.x - 1, y: fort.y };
  return { state, fort };
}

Deno.test("a fortification is shut without a scroll", () => {
  const { state } = besideFortification();
  const before = JSON.parse(JSON.stringify(state));

  const events = apply(state, { type: "move", direction: "east" });

  assertEquals(events[0].type, "blocked");
  assertEquals(state, before);
});

Deno.test("a fortification opens once you hold a scroll", () => {
  const { state, fort } = besideFortification();
  state.inventory["fireball scroll"] = 1;

  const events = apply(state, { type: "move", direction: "east" });

  assertEquals(state.player, fort);
  assertEquals(events.map((e) => e.type), ["moved", "gathered"]);
});

Deno.test("gathering works inside a fortification", () => {
  const { state } = besideFortification();
  state.inventory["fireball scroll"] = 1;
  apply(state, { type: "move", direction: "east" });
  assertEquals(
    state.inventory["royal gold"],
    YIELDS.fortification["royal gold"],
  );
});
