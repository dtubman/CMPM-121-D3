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
      return `Moved to ${event.to.x}, ${event.to.y}.`;

    case "blocked": {
      const opener = OPENED_BY[event.terrain];
      return `Cannot enter ${event.terrain} at ${event.toward.x}, ${event.toward.y}${
        opener ? `. Requires ${opener}.` : "."
      }`;
    }

    case "gathered":
      return `Successfully gathered ${
        Object.entries(event.items).map(([name, amount]) => `${amount} ${name}`)
          .join(", ")
      }.`;

    case "crafted":
      return `Successfully crafted ${event.recipe}.`;

    case "cannotCraft":
      return `Cannot craft ${event.recipe}: need ${
        Object.entries(event.missing).map(([name, amount]) =>
          `${amount} more ${name}`
        ).join(", ")
      }.`;

    case "full":
      return `Your ${event.item} inventory is full (limit ${event.cap}).`;

    case "alreadyOwned":
      return `You already own the ${event.recipe}.`;

    case "ended":
      return "Victory! The dragon can finally sleep.";

    case "nothing":
      return "There are no resources left to gather here.";
  }
}

// Classify events for visual feedback without changing game rules.
function eventCategory(event: GameEvent): string {
  switch (event.type) {
    case "gathered":
    case "crafted":
      return "success";

    case "blocked":
    case "cannotCraft":
      return "error";

    case "full":
    case "alreadyOwned":
    case "nothing":
      return "warning";

    case "ended":
      return "victory";

    case "moved":
      return "neutral";
  }
}

// The readout, as ordinary page elements that CSS can style and that assistive
// tools can read. It changes only as events play.
export class Hud {
  private readonly seed: number;
  private readonly gathered: Set<string>;

  // Remember completed presentation milestones.
  private readonly completedQuests = new Set<string>();

  constructor(state: GameState) {
    this.seed = state.seed;
    this.gathered = new Set(Object.keys(state.gathered));

    this.showPosition(state.player.x, state.player.y);
    this.showInventory(state.inventory);
    this.updateQuestProgress(state.inventory, state.won);
  }

  show(event: GameEvent) {
    // Update the activity message and its visual category.
    const live = element("live");
    live.textContent = describe(event);
    live.dataset.status = eventCategory(event);

    if (event.type === "moved") {
      this.showPosition(event.to.x, event.to.y);
    }

    if (event.type === "gathered") {
      this.gathered.add(cellKey(event.at));
      this.showPosition(event.at.x, event.at.y);
      this.showInventory(event.inventory);
      this.updateQuestProgress(event.inventory);
    }

    if (event.type === "crafted") {
      this.showInventory(event.inventory);

      if (event.recipe === "coin purse") {
        this.completedQuests.add("quest-purse");
      }

      if (event.recipe === "fireball scroll") {
        this.completedQuests.add("quest-scroll");
      }

      this.updateQuestProgress(event.inventory);
    }

    if (event.type === "ended") {
      element("ending").hidden = false;
      this.completeQuest();
    }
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

  // Update quest milestones using the inventory from played events.
  private updateQuestProgress(inventory: Items, won = false) {
    if ((inventory["coin purse"] ?? 0) > 0) {
      this.completedQuests.add("quest-purse");
    }

    if ((inventory["fireball scroll"] ?? 0) > 0) {
      this.completedQuests.add("quest-scroll");
    }

    if ((inventory["royal gold"] ?? 0) >= 3) {
      this.completedQuests.add("quest-gold");
    }

    if (won) {
      this.completeQuest();
      return;
    }

    this.renderQuestProgress();
  }

  // The ending event confirms that the final objective was reached.
  private completeQuest() {
    this.completedQuests.add("quest-purse");
    this.completedQuests.add("quest-scroll");
    this.completedQuests.add("quest-gold");
    this.completedQuests.add("quest-blanket");

    this.renderQuestProgress();
  }

  private renderQuestProgress() {
    const objectives = [
      "quest-purse",
      "quest-scroll",
      "quest-gold",
      "quest-blanket",
    ];

    for (const id of objectives) {
      const item = element(id);
      const completed = this.completedQuests.has(id);

      item.classList.toggle("completed", completed);
      item.dataset.completed = String(completed);
    }

    const count = this.completedQuests.size;

    element("quest-count").textContent = `${count}/4`;

    const progress = element("quest-progress") as HTMLProgressElement;
    progress.value = count;
  }
}
