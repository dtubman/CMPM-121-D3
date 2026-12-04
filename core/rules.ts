// The rules of the game. There is no clock here: a command updates the state at
// once, and the events it returns are a record of what happened. Whoever called
// apply() decides how, or whether, to show them over time.

import {
  isPassable,
  type Items,
  type Terrain,
  terrainAt,
  YIELDS,
} from "./terrain.ts";

import { type Recipe, type RecipeName, RECIPES } from "./recipes.ts";

export type Cell = { x: number; y: number };

export type Direction = "north" | "south" | "east" | "west";

// Plain data that survives JSON. Terrain is absent because the seed can recompute
// it: besides the seed, only what the player has caused belongs here.
export type GameState = {
  seed: number;
  player: Cell;
  inventory: Items;
  // Only cells the player has emptied, keyed "x,y". A plain object survives
  // JSON; a Map would not.
  gathered: Record<string, true>;
};

// Command: https://gameprogrammingpatterns.com/command.html
export type Command =
  | { type: "move"; direction: Direction }
  | { type: "gather" }
  | { type: "craft"; recipe: RecipeName };

export type GameEvent =
  | { type: "moved"; from: Cell; to: Cell }
  | { type: "blocked"; at: Cell; toward: Cell; terrain: Terrain }
  | { type: "gathered"; at: Cell; items: Items; inventory: Items }
  | { type: "nothing"; at: Cell; terrain: Terrain }
  | { type: "crafted"; recipe: RecipeName; inventory: Items }
  | { type: "cannotCraft"; recipe: RecipeName; missing: Items };

const STEPS: Record<Direction, Cell> = {
  north: { x: 0, y: -1 },
  south: { x: 0, y: 1 },
  east: { x: 1, y: 0 },
  west: { x: -1, y: 0 },
};

// Singleton, avoided on purpose: tests make as many games as they need. https://gameprogrammingpatterns.com/singleton.html
export function newGame(seed: number): GameState {
  return { seed, player: { x: 0, y: 0 }, inventory: {}, gathered: {} };
}

// The single way in. It updates the state it is given and returns the events.
export function apply(state: GameState, command: Command): GameEvent[] {
  switch (command.type) {
    case "move":
      return move(state, command.direction);
    case "gather":
      return gather(state);
    case "craft":
      return craft(state, command.recipe);
  }
}

export function missingFor(state: GameState, name: RecipeName): Items {
  const recipe: Recipe = RECIPES[name];
  const missing: Items = {};
  for (const [item, need] of Object.entries(recipe.inputs)) {
    const short = need - (state.inventory[item] ?? 0);
    if (short > 0) missing[item] = short;
  }
  return missing;
}

function craft(state: GameState, name: RecipeName): GameEvent[] {
  const missing = missingFor(state, name);
  if (Object.keys(missing).length > 0) {
    return [{ type: "cannotCraft", recipe: name, missing }];
  }
  const recipe: Recipe = RECIPES[name];
  for (const [item, amount] of Object.entries(recipe.inputs)) {
    const left = (state.inventory[item] ?? 0) - amount;
    if (left > 0) state.inventory[item] = left;
    else delete state.inventory[item];
  }
  state.inventory[recipe.output] = (state.inventory[recipe.output] ?? 0) + 1;
  return [{ type: "crafted", recipe: name, inventory: { ...state.inventory } }];
}

export function cellKey(cell: Cell): string {
  return `${cell.x},${cell.y}`;
}

// "What is this cell now?": terrain from the seed, combined with the player's
// changes. The yield is always a fresh copy.
export function cellNow(
  state: GameState,
  cell: Cell,
): { terrain: Terrain; items: Items } {
  const terrain = terrainAt(state.seed, cell.x, cell.y);
  const items = state.gathered[cellKey(cell)] ? {} : { ...YIELDS[terrain] };
  return { terrain, items };
}

function move(state: GameState, direction: Direction): GameEvent[] {
  const step = STEPS[direction];

  // Events are retained and played back later, while state keeps changing. So an
  // event gets cells of its own, never an object that state still holds.
  // Aliasing Bug: https://martinfowler.com/bliki/AliasingBug.html
  // Cells in events act as a Value Object: https://martinfowler.com/bliki/ValueObject.html

  const from = { ...state.player };
  const to = { x: from.x + step.x, y: from.y + step.y };
  const terrain = terrainAt(state.seed, to.x, to.y);
  if (!isPassable(terrain)) {
    return [{ type: "blocked", at: from, toward: to, terrain }];
  }
  state.player.x = to.x;
  state.player.y = to.y;
  const events: GameEvent[] = [{ type: "moved", from, to }];
  // Walking onto a cell collects what it holds. An empty cell adds no event.
  const gathered = collect(state);
  if (gathered) events.push(gathered);
  return events;
}

function collect(state: GameState): GameEvent | null {
  const at = { ...state.player };
  const { items } = cellNow(state, at);
  if (Object.keys(items).length === 0) return null;
  for (const [name, amount] of Object.entries(items)) {
    state.inventory[name] = (state.inventory[name] ?? 0) + amount;
  }
  state.gathered[cellKey(at)] = true;
  return {
    type: "gathered",
    at,
    items: { ...items },
    inventory: { ...state.inventory },
  };
}

function gather(state: GameState): GameEvent[] {
  const event = collect(state);
  if (event) return [event];
  const at = { ...state.player };
  const { terrain } = cellNow(state, at);
  return [{ type: "nothing", at, terrain }];
}
