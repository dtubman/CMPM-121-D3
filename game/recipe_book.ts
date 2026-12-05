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
      this.buttons[i].textContent = ownsUpgrade(this.state, name)
        ? `${name} (owned)`
        : name === CAPSTONE && this.state.won
        ? `${name} (made)`
        : missing.length === 0
        ? `Make ${name}`
        : `${name} (need ${
          missing.map(([item, amount]) => `${amount} more ${item}`).join(", ")
        })`;
    });
  }
}
