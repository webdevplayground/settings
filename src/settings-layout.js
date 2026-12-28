import { Setting } from "./setting.js";
import { isBuiltInSetting } from "./settings.js";

/** @import {BuiltInSettings} from "./settings.js" */
/** @import {ToggleSetting} from "./toggle-setting.js" */

/** @typedef {"row" | "stack"} LayoutDirection */
/**
 * @template {string} Id
 * @typedef {object} LayoutGroup
 * @property {string} id
 * @property {readonly (keyof BuiltInSettings | Id)[]} items
 * @property {LayoutDirection} [direction]
 * @property {string} [label]
 */
/**
 * @typedef {object} ResolvedGroup
 * @property {string} id
 * @property {LayoutDirection} direction
 * @property {ToggleSetting[]} settings
 * @property {string} [label]
 */

export class SettingsLayout {
  /**
   * @param {unknown} layout
   * @param {ToggleSetting[]} settings
   */
  constructor(layout, settings) {
    if (!Array.isArray(layout)) {
      throw new TypeError("layout must be an array.");
    }

    const settingsById = new Map(
      settings.map((setting) => [setting.id, setting]),
    );
    const assignedIds = new Set();
    this.groups = SettingsLayout.#resolveGroups(
      layout,
      settingsById,
      assignedIds,
    );
    this.ungrouped = settings.filter(({ id }) => !assignedIds.has(id));
  }

  /**
   * @param {unknown[]} layout
   * @param {Map<string, ToggleSetting>} settingsById
   * @param {Set<string>} assignedIds
   * @returns {ResolvedGroup[]}
   */
  static #resolveGroups(layout, settingsById, assignedIds) {
    const groups = [];
    const groupIds = new Set();

    for (const [index, entry] of layout.entries()) {
      const { id, items, direction, label } = SettingsLayout.#validateGroup(
        entry,
        index,
      );
      if (groupIds.has(id)) {
        throw new TypeError(`Layout group "${id}" has a duplicate id.`);
      }
      groupIds.add(id);

      const groupSettings = SettingsLayout.#resolveMembers(
        id,
        items,
        settingsById,
        assignedIds,
      );
      if (groupSettings.length) {
        groups.push({ id, direction, label, settings: groupSettings });
      }
    }
    return groups;
  }

  /**
   * @param {string} groupId
   * @param {unknown[]} items
   * @param {Map<string, ToggleSetting>} settingsById
   * @param {Set<string>} assignedIds
   */
  static #resolveMembers(groupId, items, settingsById, assignedIds) {
    const members = [];
    for (const settingId of items) {
      if (typeof settingId !== "string" || !settingId.trim()) {
        throw new TypeError(
          `Layout group "${groupId}" items must be nonempty setting IDs.`,
        );
      }
      if (assignedIds.has(settingId)) {
        throw new TypeError(
          `Layout group "${groupId}" repeats setting "${settingId}".`,
        );
      }
      assignedIds.add(settingId);

      const setting = settingsById.get(settingId);
      if (setting) {
        members.push(setting);
      } else if (!isBuiltInSetting(settingId)) {
        throw new TypeError(
          `Layout group "${groupId}" refers to unknown setting "${settingId}".`,
        );
      }
    }
    return members;
  }

  /**
   * @param {unknown} entry
   * @param {number} index
   * @returns {{id: string, items: unknown[], direction: LayoutDirection, label?: string}}
   */
  static #validateGroup(entry, index) {
    if (!Setting.isPlainObject(entry)) {
      throw new TypeError(`layout[${index}] must be a plain object.`);
    }
    const { id, items, direction = "stack", label } = entry;
    if (typeof id !== "string" || !id.trim()) {
      throw new TypeError(`layout[${index}].id must be a nonempty string.`);
    }
    if (label !== undefined && (typeof label !== "string" || !label.trim())) {
      throw new TypeError(
        `Layout group "${id}" label must be a nonempty string.`,
      );
    }
    if (!Array.isArray(items) || !items.length) {
      throw new TypeError(
        `Layout group "${id}" items must be a nonempty array.`,
      );
    }
    if (direction !== "stack" && direction !== "row") {
      throw new TypeError(
        `Layout group "${id}" direction must be "stack" or "row".`,
      );
    }
    return { id, items, direction, label };
  }
}
