import { DarkModeSetting } from "./dark-mode-setting.js";
import { FullscreenSetting } from "./fullscreen-setting.js";
import { ReducedMotionSetting } from "./reduced-motion-setting.js";
import { Setting } from "./setting.js";
import { ToggleSetting } from "./toggle-setting.js";

/** @import {ToggleAppearanceConfiguration, ToggleConfiguration, ToggleFields} from "./toggle-setting.js" */
/** @typedef {Partial<ToggleFields> & ToggleAppearanceConfiguration} BuiltInConfiguration */
/** @typedef {Omit<Partial<ToggleFields>, "defaultValue"> & ToggleAppearanceConfiguration & {defaultValue?: never}} FullscreenConfiguration */
/** @typedef {boolean | BuiltInConfiguration} BuiltInOverride */
/**
 * @typedef {object} BuiltInSettings
 * @property {BuiltInOverride} [sfx]
 * @property {BuiltInOverride} [music]
 * @property {BuiltInOverride} [reducedMotion]
 * @property {BuiltInOverride} [darkMode]
 * @property {boolean | FullscreenConfiguration} [fullscreen]
 */
/**
 * @template {string} Id
 * @typedef {BuiltInSettings & {[Key in Id]: Key extends keyof BuiltInSettings ? BuiltInSettings[Key] : ToggleConfiguration}} SettingMap
 */

/**
 * @type {ReadonlyMap<string, BuiltInConfiguration>}
 */
const builtIns = new Map([
  ["sfx", { type: "toggle", label: "Sound effects", defaultValue: true }],
  ["music", { type: "toggle", label: "Music", defaultValue: true }],
  [
    "reducedMotion",
    { type: "toggle", label: "Reduce motion", defaultValue: false },
  ],
  ["darkMode", { type: "toggle", label: "Dark mode" }],
  ["fullscreen", { type: "toggle", label: "Full screen" }],
]);

/**
 * @param {string} id
 */
export function isBuiltInSetting(id) {
  return builtIns.has(id);
}

/**
 * @param {string} id
 * @param {unknown} entry
 * @param {BuiltInConfiguration | undefined} defaults
 * @param {HTMLElement} [fullscreenTarget]
 */
function createSetting(id, entry, defaults, fullscreenTarget) {
  if (!id.trim()) {
    throw Setting.invalidConfiguration(id, "id", "must be nonempty");
  }
  if (!Setting.isPlainObject(entry)) {
    throw Setting.invalidConfiguration(
      id,
      "type",
      "requires a configuration object",
    );
  }

  /** @type {Record<string, unknown>} */
  const configuration = { ...defaults, ...entry };
  if (configuration.type !== "toggle") {
    throw Setting.invalidConfiguration(id, "type", "is unknown");
  }

  switch (id) {
    case "reducedMotion":
      return new ReducedMotionSetting(id, configuration);
    case "darkMode":
      if (!Object.hasOwn(configuration, "defaultValue")) {
        configuration.defaultValue =
          globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ??
          false;
      }
      return new DarkModeSetting(id, configuration);
    case "fullscreen":
      return new FullscreenSetting(id, configuration, fullscreenTarget);
    default:
      return new ToggleSetting(id, configuration);
  }
}

/**
 * @param {unknown} [configuration]
 * @param {HTMLElement} [fullscreenTarget]
 * @returns {ToggleSetting[]}
 */
export function resolveSettings(configuration = {}, fullscreenTarget) {
  if (!Setting.isPlainObject(configuration)) {
    throw new TypeError("settings must be a plain object.");
  }

  const settings = [];
  for (const [id, defaults] of builtIns) {
    const entry = Object.hasOwn(configuration, id) ? configuration[id] : true;
    if (entry === false) {
      continue;
    }
    settings.push(
      createSetting(
        id,
        entry === true ? defaults : entry,
        defaults,
        fullscreenTarget,
      ),
    );
  }
  for (const [id, entry] of Object.entries(configuration)) {
    if (!builtIns.has(id)) {
      settings.push(createSetting(id, entry, undefined));
    }
  }
  return settings;
}
