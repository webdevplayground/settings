import { Setting } from "./setting.js";
import { ToggleSetting } from "./toggle-setting.js";

export class FullscreenSetting extends ToggleSetting {
  #target;

  /**
   * @param {string} id
   * @param {Record<string, unknown>} configuration
   * @param {HTMLElement} [target]
   */
  constructor(id, configuration, target) {
    if (Object.hasOwn(configuration, "defaultValue")) {
      throw Setting.invalidConfiguration(
        id,
        "defaultValue",
        "comes from the browser",
      );
    }
    super(id, { ...configuration, defaultValue: false });
    this.#target = target;
  }

  get target() {
    return this.#target ?? document.documentElement;
  }

  get persistent() {
    return false;
  }

  get isFullscreen() {
    return document.fullscreenElement === this.target;
  }

  /**
   * @param {boolean} _preference
   */
  effectiveValue(_preference) {
    return this.isFullscreen;
  }

  get unavailableReason() {
    if (
      !this.target.isConnected ||
      !document.fullscreenEnabled ||
      typeof this.target.requestFullscreen !== "function" ||
      typeof document.exitFullscreen !== "function"
    ) {
      return "Full screen is unavailable in this browser or page.";
    }
    if (document.fullscreenElement && !this.isFullscreen) {
      return "Another element is already fullscreen.";
    }
    return "";
  }

  /**
   * @param {(message?: string) => void} onChange
   * @param {AbortSignal} signal
   */
  subscribe(onChange, signal) {
    document.addEventListener("fullscreenchange", () => onChange(), { signal });
  }

  async toggle() {
    const wasFullscreen = this.isFullscreen;
    if (this.unavailableReason) {
      return false;
    }
    try {
      if (wasFullscreen) {
        await document.exitFullscreen();
      } else {
        await this.target.requestFullscreen();
      }
      return this.isFullscreen !== wasFullscreen;
    } catch {
      return false;
    }
  }
}
