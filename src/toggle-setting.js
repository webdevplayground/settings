import { isIconName } from "./icons.js";
import { Setting } from "./setting.js";

/** @typedef {string | {enabled: string, disabled: string}} ToggleIcon */
/** @typedef {"text" | "checkmark" | "icon-only"} ToggleAppearance */
/**
 * @typedef {object} ToggleFields
 * @property {"toggle"} type
 * @property {string} label
 * @property {boolean} defaultValue
 * @property {string} [enabledText]
 * @property {string} [disabledText]
 */

/** @typedef {{appearance?: Exclude<ToggleAppearance, "icon-only">, icon?: ToggleIcon} | {appearance: "icon-only", icon: ToggleIcon}} ToggleAppearanceConfiguration */
/** @typedef {ToggleFields & ToggleAppearanceConfiguration} ToggleConfiguration */
/** @typedef {ToggleFields & {appearance: ToggleAppearance, icon?: ToggleIcon}} ResolvedToggleConfiguration */

/** @extends {Setting<ResolvedToggleConfiguration>} */
export class ToggleSetting extends Setting {
  #configuration;

  /**
   * @param {string} id
   * @param {Record<string, unknown>} configuration
   */
  constructor(id, configuration) {
    super(id);
    this.#configuration = ToggleSetting.#validateConfiguration(
      id,
      configuration,
    );
  }

  /**
   * @returns {ResolvedToggleConfiguration}
   */
  get configuration() {
    return this.#configuration;
  }

  /**
   * @param {boolean} value
   */
  nextValue(value) {
    return !value;
  }

  get persistent() {
    return true;
  }

  get unavailableReason() {
    return "";
  }

  /**
   * @param {boolean} preference
   */
  effectiveValue(preference) {
    return preference;
  }

  /**
   * @param {boolean} _value
   */
  apply(_value) {}

  /**
   * @param {(message?: string) => void} _onChange
   * @param {AbortSignal} _signal
   */
  subscribe(_onChange, _signal) {}

  restore() {}

  /**
   * @param {string} id
   * @param {Record<string, unknown>} configuration
   * @returns {ResolvedToggleConfiguration}
   */
  static #validateConfiguration(id, configuration) {
    const {
      label,
      defaultValue,
      enabledText,
      disabledText,
      icon,
      appearance = "text",
    } = configuration;
    if (typeof label !== "string" || !label.trim()) {
      throw Setting.invalidConfiguration(
        id,
        "label",
        "must be a nonempty string",
      );
    }
    if (typeof defaultValue !== "boolean") {
      throw Setting.invalidConfiguration(
        id,
        "defaultValue",
        "must be a boolean",
      );
    }
    if (enabledText !== undefined && typeof enabledText !== "string") {
      throw Setting.invalidConfiguration(id, "enabledText", "must be a string");
    }
    if (disabledText !== undefined && typeof disabledText !== "string") {
      throw Setting.invalidConfiguration(
        id,
        "disabledText",
        "must be a string",
      );
    }
    if (
      appearance !== "text" &&
      appearance !== "checkmark" &&
      appearance !== "icon-only"
    ) {
      throw Setting.invalidConfiguration(
        id,
        "appearance",
        'must be "text", "checkmark", or "icon-only"',
      );
    }
    const settingIcon = ToggleSetting.#validateIcon(id, icon);
    if (appearance === "icon-only" && settingIcon === undefined) {
      throw Setting.invalidConfiguration(
        id,
        "icon",
        'is required for "icon-only" appearance',
      );
    }
    return {
      type: "toggle",
      label,
      defaultValue,
      enabledText,
      disabledText,
      icon: settingIcon,
      appearance,
    };
  }

  /**
   * @param {string} id
   * @param {unknown} icon
   * @returns {ToggleIcon | undefined}
   */
  static #validateIcon(id, icon) {
    if (icon === undefined || isIconName(icon)) {
      return icon;
    }

    if (Setting.isPlainObject(icon)) {
      const { enabled, disabled } = icon;
      if (isIconName(enabled) && isIconName(disabled)) {
        return { enabled, disabled };
      }
    }
    throw Setting.invalidConfiguration(
      id,
      "icon",
      "must use a supported Lucide name or pair of names",
    );
  }
}
