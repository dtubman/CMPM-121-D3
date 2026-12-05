import { assertEquals } from "@std/assert";
import { apply, BASE_GOLD_CAP, cellKey, newGame, YIELDS } from "./mod.ts";
import { findCell } from "./test_helpers.ts";

Deno.test("gathering from a mine fills the inventory", () => {
  const state = newGame(7);
  state.player = findCell(7, "mine");
  const events = apply(state, { type: "gather" });
  assertEquals(events[0].type, "gathered");
  assertEquals(state.inventory.gold, YIELDS.mine.gold);
});

Deno.test("gathering twice from one cell gives nothing the second time", () => {
  const state = newGame(7);
  state.player = findCell(7, "mine");
  apply(state, { type: "gather" });
  const second = apply(state, { type: "gather" });
  assertEquals(second[0].type, "nothing");
  assertEquals(state.inventory.gold, YIELDS.mine.gold);
});

Deno.test("a failed gather changes nothing", () => {
  const state = newGame(7);
  state.player = findCell(7, "field");
  const before = JSON.parse(JSON.stringify(state));
  const events = apply(state, { type: "gather" });
  assertEquals(events[0].type, "nothing");
  assertEquals(state, before);
});

Deno.test("saved state holds only the cells that changed", () => {
  const state = newGame(7);
  state.player = findCell(7, "mine");
  apply(state, { type: "gather" });
  assertEquals(Object.keys(state.gathered), [cellKey(state.player)]);
  assertEquals(JSON.parse(JSON.stringify(state)), state);
});

Deno.test("a gathered event keeps its own copy of the inventory", () => {
  const state = newGame(7);
  state.player = findCell(7, "mine");
  const [event] = apply(state, { type: "gather" });
  state.inventory.gold = 999;
  assertEquals(event, {
    type: "gathered",
    at: state.player,
    items: { gold: YIELDS.mine.gold },
    inventory: { gold: YIELDS.mine.gold },
  });
});

Deno.test("walking onto a mine collects it", () => {
  const state = newGame(7);
  const mine = findCell(7, "mine");
  state.player = { x: mine.x - 1, y: mine.y };
  const events = apply(state, { type: "move", direction: "east" });
  assertEquals(events.map((e) => e.type), ["moved", "gathered"]);
  assertEquals(state.inventory.gold, YIELDS.mine.gold);
});

Deno.test("walking back over an emptied mine gives nothing", () => {
  const state = newGame(7);
  const mine = findCell(7, "mine");
  state.player = { x: mine.x - 1, y: mine.y };
  apply(state, { type: "move", direction: "east" });
  apply(state, { type: "move", direction: "west" });
  const goldBefore = state.inventory.gold;
  const events = apply(state, { type: "move", direction: "east" });
  assertEquals(events.map((e) => e.type), ["moved"]);
  assertEquals(state.inventory.gold, goldBefore);
});

Deno.test("a gathered event keeps its inventory after a later gather", () => {
  const state = newGame(7);
  state.player = findCell(7, "mine");
  const firstCell = { ...state.player };
  const [first] = apply(state, { type: "gather" });

  state.player = findCell(7, "mine", 1);
  apply(state, { type: "gather" });

  assertEquals(first, {
    type: "gathered",
    at: firstCell,
    items: { gold: YIELDS.mine.gold },
    inventory: { gold: YIELDS.mine.gold },
  });
});

Deno.test("a full pouch leaves the mine untouched", () => {
  const state = newGame(7);
  state.player = findCell(7, "mine");
  state.inventory = { gold: BASE_GOLD_CAP };
  const before = JSON.parse(JSON.stringify(state));

  const events = apply(state, { type: "gather" });

  assertEquals(events[0].type, "full");
  assertEquals(state, before);
});

Deno.test("the purse raises the limit", () => {
  const state = newGame(7);
  state.player = findCell(7, "mine");
  state.inventory = { gold: BASE_GOLD_CAP, "coin purse": 1 };

  assertEquals(apply(state, { type: "gather" })[0].type, "gathered");
  assertEquals(state.inventory.gold, BASE_GOLD_CAP + YIELDS.mine.gold);
});

Deno.test("a mine left behind while full can be gathered later", () => {
  const state = newGame(7);
  const mine = findCell(7, "mine");
  state.player = { x: mine.x - 1, y: mine.y };
  state.inventory = { gold: BASE_GOLD_CAP };

  const events = apply(state, { type: "move", direction: "east" });
  assertEquals(events.map((e) => e.type), ["moved", "full"]);

  state.inventory = {};
  assertEquals(apply(state, { type: "gather" })[0].type, "gathered");
});
