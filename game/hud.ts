import {
  cellKey,
  type GameEvent,
  type GameState,
  type Items,
  OPENED_BY,
  terrainAt,
} from "../core/mod.ts";

function element(id: string): HTMLElement {
  return document.getElementById(id)!;
}

function describe(event: GameEvent): string {
  switch (event.type) {
    case "moved":
      return `moved to ${event.to.x}, ${event.to.y}`;
    case "blocked": {
      const opener = OPENED_BY[event.terrain];
      return `blocked by ${event.terrain} at ${event.toward.x}, ${event.toward.y}${
        opener ? ` (needs ${opener})` : ""
      }`;
    }
    case "gathered":
      return `Gathered ${
        Object.entries(event.items).map(([name, amount]) => `${amount} ${name}`)
          .join(", ")
      }`;
    case "crafted":
      return `Made ${event.recipe}`;
    case "cannotCraft":
      return `Can't make ${event.recipe}: need ${
        Object.entries(event.missing).map(([name, amount]) =>
          `${amount} more ${name}`
        ).join(", ")
      }`;
    case "full":
      return `Your ${event.item} is full (limit ${event.cap})`;
    case "alreadyOwned":
      return `You already have the ${event.recipe}`;
    case "ended":
      return "The dragon can finally sleep. You win!";
    case "nothing":
      return "Nothing to gather here";
  }
}

// The readout, as ordinary page elements that CSS can style and that assistive
// tools can read. It changes only as events play.
export class Hud {
  private readonly seed: number;
  private readonly gathered: Set<string>;

  constructor(state: GameState) {
    this.seed = state.seed;
    this.gathered = new Set(Object.keys(state.gathered));
    this.showPosition(state.player.x, state.player.y);
    this.showInventory(state.inventory);
  }

  show(event: GameEvent) {
    element("live").textContent = describe(event);
    if (event.type === "moved") this.showPosition(event.to.x, event.to.y);
    if (event.type === "gathered") {
      this.gathered.add(cellKey(event.at));
      this.showPosition(event.at.x, event.at.y);
      this.showInventory(event.inventory);
    }
    if (event.type === "crafted") this.showInventory(event.inventory);
    if (event.type === "ended") element("ending").hidden = false;
  }

  private showPosition(x: number, y: number) {
    element("position").textContent = `${x}, ${y}`;
    const emptied = this.gathered.has(cellKey({ x, y }));
    element("terrain").textContent = `${terrainAt(this.seed, x, y)}${
      emptied ? " (emptied)" : ""
    }`;
  }

  private showInventory(inventory: Items) {
    // Display only items the player currently owns.
    const entries = Object.entries(inventory)
      .filter(([, amount]) => amount > 0)
      .sort(([a], [b]) => a.localeCompare(b));

    const inventoryList = element("inventory");

    // Provide feedback when the inventory is empty.
    if (entries.length === 0) {
      const emptyMessage = document.createElement("li");
      emptyMessage.textContent = "Inventory is empty";
      inventoryList.replaceChildren(emptyMessage);
      return;
    }

    // Display items in alphabetical order.
    inventoryList.replaceChildren(
      ...entries.map(([name, amount]) => {
        const item = document.createElement("li");
        item.textContent = `${name}: ${amount}`;
        return item;
      }),
    );
  }
}
