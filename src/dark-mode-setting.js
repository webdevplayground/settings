import { RootState } from "./root-state.js";
import { ToggleSetting } from "./toggle-setting.js";

const darkClass = "dark";

export class DarkModeSetting extends ToggleSetting {
  /** @type {RootState | undefined} */
  #rootState;

  /**
   * @param {boolean} value
   */
  apply(value) {
    const classes = document.documentElement.classList;
    this.#rootState ??= new RootState(
      () => classes.contains(darkClass),
      (present) => {
        classes.toggle(darkClass, present === true);
      },
    );
    this.#rootState.apply(value);
  }

  restore() {
    this.#rootState?.restore();
  }
}
