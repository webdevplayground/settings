import { RootState } from "./root-state.js";
import { ToggleSetting } from "./toggle-setting.js";

const motionAttribute = "data-wdp-reduced-motion";

export class ReducedMotionSetting extends ToggleSetting {
  #media = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  /** @type {RootState | undefined} */
  #rootState;

  get unavailableReason() {
    return this.#media?.matches ? "Your device is set to reduce motion." : "";
  }

  /**
   * @param {boolean} preference
   */
  effectiveValue(preference) {
    return preference || this.#media?.matches === true;
  }

  /**
   * @param {boolean} value
   */
  apply(value) {
    const root = document.documentElement;
    this.#rootState ??= new RootState(
      () => root.getAttribute(motionAttribute),
      (attribute) => {
        if (typeof attribute === "string") {
          root.setAttribute(motionAttribute, attribute);
        } else {
          root.removeAttribute(motionAttribute);
        }
      },
    );
    this.#rootState.apply(value ? "" : null);
  }

  /**
   * @param {(message?: string) => void} onChange
   * @param {AbortSignal} signal
   */
  subscribe(onChange, signal) {
    this.#media?.addEventListener(
      "change",
      ({ matches }) => {
        onChange(
          matches
            ? "Your device changed its settings and now requests reduced motion."
            : "Your device changed its settings and no longer requests reduced motion.",
        );
      },
      { signal },
    );
  }

  restore() {
    this.#rootState?.restore();
  }
}
