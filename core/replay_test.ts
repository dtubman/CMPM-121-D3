import { assertEquals } from "@std/assert";
import {
  apply,
  type Command,
  type GameEvent,
  type GameState,
  newGame,
} from "./mod.ts";
import run from "./run.json" with { type: "json" };

const commands = run.commands as Command[];

function play(): { state: GameState; events: GameEvent[] } {
  const state = newGame(run.seed);
  const events: GameEvent[] = [];
  for (const command of commands) events.push(...apply(state, command));
  return { state, events };
}

Deno.test("the recorded run finishes the game", () => {
  const { state, events } = play();
  assertEquals(state.won, true);
  assertEquals(events.at(-1)?.type, "ended");
});

Deno.test("replaying the run twice gives the same state and events", () => {
  const first = play();
  const start = Date.now();
  while (Date.now() === start);
  const second = play();
  assertEquals(second.state, first.state);
  assertEquals(second.events, first.events);
});
