import { apply, type Command, type Direction } from "../core/mod.ts";
import type { GameState } from "../core/mod.ts";
import type { Presenter } from "./presenter.ts";

const MOVEMENT_KEYS: Record<string, Direction> = {
  ArrowUp: "north",
  ArrowDown: "south",
  ArrowLeft: "west",
  ArrowRight: "east",
  w: "north",
  s: "south",
  a: "west",
  d: "east",
};

// Input in, core in the middle, presenter out. None of those three knows the others,
// which makes this a Mediator: https://refactoring.guru/design-patterns/mediator
// There is no frame loop here: a command runs on a key press or when playback ends.
export class Controller {
  private readonly state: GameState;
  private readonly presenter: Presenter;

  // A tap made during a walk, kept until the presenter is free.
  private pressed: Command | null = null;

  // Track individual keys so multiple keys can control the same direction.
  private held: string[] = [];

  // Runs when nothing is playing and no next command has started, so it is safe
  // to read the core here. During playback, the core is ahead of what the player
  // has seen, and reading it would show the future.
  onSettled: () => void = () => {};
  readonly recorded: Command[] = [];

  constructor(state: GameState, presenter: Presenter) {
    this.state = state;
    this.presenter = presenter;

    presenter.onIdle = () => {
      this.next();

      // next() may have just started another walk.
      if (!presenter.busy) this.onSettled();
    };

    addEventListener("keydown", (event) => this.keyDown(event));
    addEventListener("keyup", (event) => this.keyUp(event));

    addEventListener("blur", () => {
      this.held = [];
      this.pressed = null;
    });
  }

  private keyDown(event: KeyboardEvent) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    const direction = MOVEMENT_KEYS[key];

    if (!direction || event.ctrlKey || event.metaKey || event.altKey) return;

    // Do not intercept movement keys while the player is typing.
    const target = event.target;

    if (
      target instanceof HTMLElement &&
      (
        target.isContentEditable ||
        target.matches("input, textarea, select")
      )
    ) {
      return;
    }

    // Otherwise arrow keys would also scroll the page.
    event.preventDefault();

    if (event.repeat || this.held.includes(key)) return;

    this.held.push(key);
    this.pressed = { type: "move", direction };
    this.next();
  }

  private keyUp(event: KeyboardEvent) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    this.held = this.held.filter((heldKey) => heldKey !== key);
  }

  send(command: Command) {
    this.pressed = command;
    this.next();
  }

  private next() {
    // While the presenter is busy, input waits and the core hears nothing. The
    // busy state lives here in game/: the core never learns about animation.
    if (this.presenter.busy) return;

    const heldKey = this.held.at(-1);
    const held = heldKey ? MOVEMENT_KEYS[heldKey] : undefined;

    const command: Command | null = this.pressed ??
      (held ? { type: "move", direction: held } : null);

    this.pressed = null;
    if (!command) return;

    // Playing nothing would report idle at once, and a held key would land back
    // here until the stack overflowed. No events means there is nothing to wait for.
    const events = apply(this.state, command);
    this.recorded.push(command);

    if (events.length > 0) this.presenter.play(events);
  }
}
