import { IconRegistry } from "./icons.js";
import { Setting } from "./setting.js";
import { ToggleSetting } from "./toggle-setting.js";

/** @import {ToggleConfiguration} from "./toggle-setting.js" */
/** @typedef {{sfx?: boolean | Partial<ToggleConfiguration>} & Record<string, boolean | Partial<ToggleConfiguration>>} SettingMap */

/**
 * @type {ReadonlyMap<string, ToggleConfiguration>}
 */
const builtIns = new Map([
    ["sfx", { type: "toggle", label: "Sound effects", defaultValue: true }],
]);

/**
 * @param {string} id
 * @param {unknown} entry
 * @param {ToggleConfiguration | undefined} defaults
 * @param {IconRegistry} icons
 */
function createSetting(id, entry, defaults, icons) {
    if (!id.trim()) throw Setting.invalidConfiguration(id, "id", "must be nonempty");
    if (!Setting.isPlainObject(entry)) {
        throw Setting.invalidConfiguration(id, "type", "requires a configuration object");
    }

    const configuration = { ...defaults, ...entry };
    switch (configuration.type) {
        case "toggle":
            return new ToggleSetting(id, configuration, icons);
        default:
            throw Setting.invalidConfiguration(id, "type", "is unknown");
    }
}

/**
 * @param {unknown} [configuration]
 * @param {IconRegistry} [icons]
 */
export function resolveSettings(configuration = {}, icons = new IconRegistry()) {
    if (!Setting.isPlainObject(configuration)) throw new TypeError("settings must be a plain object.");

    const settings = [];
    for (const [id, defaults] of builtIns) {
        const entry = Object.hasOwn(configuration, id) ? configuration[id] : true;
        if (entry === false) continue;
        settings.push(createSetting(id, entry === true ? defaults : entry, defaults, icons));
    }
    for (const [id, entry] of Object.entries(configuration)) {
        if (!builtIns.has(id)) settings.push(createSetting(id, entry, undefined, icons));
    }
    return settings;
}
