import {
  CAPSTONE,
  type Command,
  type GameState,
  missingFor,
  ownsUpgrade,
  type RecipeName,
  RECIPES,
} from "../core/mod.ts";

export class RecipeBook {
  private readonly state: GameState;
  private readonly names = Object.keys(RECIPES) as RecipeName[];
  private readonly buttons: HTMLButtonElement[] = [];

  constructor(
    list: HTMLElement,
    state: GameState,
    craft: (command: Command) => void,
  ) {
    this.state = state;

    for (const name of this.names) {
      const item = document.createElement("li");
      const button = document.createElement("button");

      button.type = "button";

      button.addEventListener("click", (event) => {
        craft({ type: "craft", recipe: name });
        if (event.detail > 0) button.blur();
      });

      item.append(button);
      list.append(item);
      this.buttons.push(button);
    }
  }

  update() {
    this.names.forEach((name, i) => {
      const missing = Object.entries(missingFor(this.state, name));
      const button = this.buttons[i];

      // Display the recipe name separately from its current status.
      const title = document.createElement("span");
      title.className = "recipe-name";
      title.textContent = name;

      const status = document.createElement("span");
      status.className = "recipe-status";

      // Use the core's existing rules to determine availability.
      if (ownsUpgrade(this.state, name)) {
        button.dataset.status = "owned";
        status.textContent = "Already owned";
      } else if (name === CAPSTONE && this.state.won) {
        button.dataset.status = "owned";
        status.textContent = "Already crafted";
      } else if (missing.length === 0) {
        button.dataset.status = "ready";
        status.textContent = "Ready to craft";
      } else {
        button.dataset.status = "missing";
        status.textContent = `Need ${
          missing.map(([item, amount]) => `${amount} more ${item}`).join(", ")
        }`;
      }

      button.replaceChildren(title, status);
    });
  }
}
