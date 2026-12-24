import { Setting } from "./setting.js";

/** @import {IconRegistry} from "./icons.js" */
/** @typedef {string | {enabled: string, disabled: string}} ToggleIcon */
/**
 * @typedef {object} ToggleConfiguration
 * @property {"toggle"} type
 * @property {string} label
 * @property {boolean} defaultValue
 * @property {string} [enabledText]
 * @property {string} [disabledText]
 * @property {ToggleIcon} [icon]
 */

/** @extends {Setting<ToggleConfiguration>} */
export class ToggleSetting extends Setting {
    #configuration;

    /**
     * @param {string} id
     * @param {Record<string, unknown>} configuration
     * @param {IconRegistry} icons
     */
    constructor(id, configuration, icons) {
        super(id);
        this.#configuration = ToggleSetting.#validateConfiguration(id, configuration, icons);
    }

    /** @returns {ToggleConfiguration} */
    get configuration() {
        return this.#configuration;
    }

    /** @param {boolean} value */
    nextValue(value) {
        return !value;
    }

    /**
     * @param {string} id
     * @param {Record<string, unknown>} configuration
     * @param {IconRegistry} icons
     * @returns {ToggleConfiguration}
     */
    static #validateConfiguration(id, configuration, icons) {
        const { label, defaultValue, enabledText, disabledText, icon } = configuration;
        if (typeof label !== "string" || !label.trim()) {
            throw Setting.invalidConfiguration(id, "label", "must be a nonempty string");
        }
        if (typeof defaultValue !== "boolean") {
            throw Setting.invalidConfiguration(id, "defaultValue", "must be a boolean");
        }
        if (enabledText !== undefined && typeof enabledText !== "string") {
            throw Setting.invalidConfiguration(id, "enabledText", "must be a string");
        }
        if (disabledText !== undefined && typeof disabledText !== "string") {
            throw Setting.invalidConfiguration(id, "disabledText", "must be a string");
        }
        if (icon !== undefined && !ToggleSetting.#isToggleIcon(icon, icons)) {
            throw Setting.invalidConfiguration(id, "icon", "must use a supported name or pair of names");
        }

        // Retain the validated icon names if the caller later edits its configuration.
        const settingIcon = typeof icon === "object" ? { ...icon } : icon;
        return { type: "toggle", label, defaultValue, enabledText, disabledText, icon: settingIcon };
    }

    /**
     * @param {unknown} icon
     * @param {IconRegistry} icons
     * @returns {icon is ToggleIcon}
     */
    static #isToggleIcon(icon, icons) {
        return icons.has(icon) || (Setting.isPlainObject(icon) && icons.has(icon.enabled) && icons.has(icon.disabled));
    }
}
