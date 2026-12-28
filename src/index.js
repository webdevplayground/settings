import { FullscreenSetting } from "./fullscreen-setting.js";
import { LinkItem } from "./link-item.js";
import { PreferencesStore } from "./preferences-store.js";
import { SettingsDialog } from "./settings-dialog.js";
import { SettingsLayout } from "./settings-layout.js";
import { resolveSettings } from "./settings.js";

/** @import {LinkConfiguration} from "./link-item.js" */
/** @import {LayoutGroup} from "./settings-layout.js" */
/** @import {SettingMap} from "./settings.js" */
/** @import {ToggleSetting} from "./toggle-setting.js" */

const unsupportedFullscreenTargets = [
  "head",
  "head *",
  "dialog",
  "template",
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
  "audio",
  "button",
  "canvas",
  "iframe",
  "object",
  "picture",
  "script",
  "select",
  "style",
  "textarea",
  "video",
].join(",");

/**
 * @template {string} [Id=never]
 * @typedef {object} SettingsOptions
 * @property {HTMLButtonElement} [trigger]
 * @property {SettingMap<Id>} [settings]
 * @property {readonly LayoutGroup<NoInfer<Id>>[]} [layout]
 * @property {readonly LinkConfiguration[]} [links]
 * @property {boolean} [persist]
 * @property {string} [storageKey]
 * @property {boolean} [tailwind]
 * @property {HTMLElement} [fullscreenTarget]
 */
/** @typedef {{key: string, value: boolean, previousValue: boolean}} SettingsChangeDetail */

/** @typedef {CustomEvent<SettingsChangeDetail>} SettingsChangeEvent */
/** @typedef {(this: Settings, event: SettingsChangeEvent) => void} ChangeListener */

/** @template {string} [Id=never] */
export class Settings extends EventTarget {
  /** @type {Map<string, ToggleSetting>} */
  #settings;
  /** @type {Map<string, boolean>} */
  #values = new Map();
  #preferences;
  /** @type {PreferencesStore | undefined} */
  #store;
  #dialog;
  #fullscreen;
  #fullscreenPending = false;
  #reopenAfterFullscreen = false;
  #events = new AbortController();
  #destroyed = false;

  /**
   * @param {SettingsOptions<Id>} [options]
   */
  constructor(options = {}) {
    super();
    const {
      trigger,
      configuration,
      layout,
      links,
      persist,
      storageKey,
      tailwind,
      fullscreenTarget,
    } = this.#readOptions(options);
    if (typeof document === "undefined" || !document.body) {
      throw new Error("Create Settings after the page markup is available.");
    }
    const resolvedSettings = resolveSettings(configuration, fullscreenTarget);
    const resolvedLayout = new SettingsLayout(layout, resolvedSettings);
    const resolvedLinks = LinkItem.fromConfiguration(links, document.baseURI);

    this.#settings = new Map(
      resolvedSettings.map((setting) => [setting.id, setting]),
    );
    const fullscreen = this.#settings.get("fullscreen");
    this.#fullscreen =
      fullscreen instanceof FullscreenSetting ? fullscreen : undefined;
    this.#store = persist ? new PreferencesStore(storageKey) : undefined;
    this.#preferences = this.#loadPreferences(resolvedSettings);
    this.#dialog = this.#createDialog(
      trigger,
      resolvedLayout,
      resolvedLinks,
      tailwind,
    );
    for (const setting of resolvedSettings) {
      this.#refresh(setting);
      setting.subscribe(
        (message) => this.#refresh(setting, { notify: true, message }),
        this.#events.signal,
      );
    }
  }

  /**
   * @param {SettingsOptions<Id>} options
   */
  #readOptions(options) {
    if (!options || typeof options !== "object" || Array.isArray(options)) {
      throw new TypeError("Settings options must be an object.");
    }
    const {
      trigger,
      settings: configuration,
      layout = [],
      links = [],
      persist = true,
      storageKey = "wdp-settings",
      tailwind = false,
      fullscreenTarget,
    } = options;
    if (
      trigger !== undefined &&
      (typeof HTMLButtonElement === "undefined" ||
        !(trigger instanceof HTMLButtonElement))
    ) {
      throw new TypeError("trigger must be a button element.");
    }
    if (typeof persist !== "boolean") {
      throw new TypeError("persist must be a boolean.");
    }
    if (typeof storageKey !== "string" || !storageKey.trim()) {
      throw new TypeError("storageKey must be a nonempty string.");
    }
    if (typeof tailwind !== "boolean") {
      throw new TypeError("tailwind must be a boolean.");
    }
    if (
      fullscreenTarget !== undefined &&
      (typeof HTMLElement === "undefined" ||
        !(fullscreenTarget instanceof HTMLElement) ||
        !fullscreenTarget.isConnected ||
        fullscreenTarget.ownerDocument !== document ||
        fullscreenTarget.matches(unsupportedFullscreenTargets))
    ) {
      throw new TypeError(
        "fullscreenTarget must be a connected container in this document.",
      );
    }
    return {
      trigger,
      configuration,
      layout,
      links,
      persist,
      storageKey,
      tailwind,
      fullscreenTarget,
    };
  }

  /**
   * @param {ToggleSetting[]} settings
   */
  #loadPreferences(settings) {
    const defaults = new Map(
      settings
        .filter(({ persistent }) => persistent)
        .map(({ id, defaultValue }) => [id, defaultValue]),
    );
    return this.#store?.load(defaults) ?? defaults;
  }

  /**
   * @param {HTMLButtonElement | undefined} trigger
   * @param {SettingsLayout} layout
   * @param {LinkItem[]} links
   * @param {boolean} tailwind
   */
  #createDialog(trigger, layout, links, tailwind) {
    const target = this.#fullscreen?.target;
    return new SettingsDialog({
      trigger,
      layout,
      links,
      tailwind,
      mount:
        target && target !== document.documentElement ? target : document.body,
      canOpen: () => !this.#fullscreenPending,
      onToggle: (id) => this.#toggle(id),
      onOpen: () => this.dispatchEvent(new Event("open")),
      onClose: () => this.dispatchEvent(new Event("close")),
    });
  }

  /**
   * @param {string} id
   */
  getValue(id) {
    return this.#values.get(id);
  }

  open() {
    this.#dialog.open();
  }

  close() {
    this.#reopenAfterFullscreen = false;
    this.#dialog.close();
  }

  destroy() {
    if (this.#destroyed) {
      return;
    }
    this.#destroyed = true;
    this.#events.abort();
    for (const setting of this.#settings.values()) {
      setting.restore();
    }
    this.#dialog.destroy();
  }

  /**
   * @param {FullscreenSetting} setting
   */
  async #toggleFullscreen(setting) {
    if (this.#destroyed || this.#fullscreenPending) {
      return;
    }

    this.#fullscreenPending = true;
    this.#reopenAfterFullscreen = this.#dialog.isOpen;
    // Close synchronously so the native request can still use the click or key activation.
    this.#dialog.close();
    const success = !this.#destroyed && (await setting.toggle());
    this.#refresh(setting, { notify: true });
    this.#fullscreenPending = false;

    if (this.#reopenAfterFullscreen && !this.#destroyed) {
      this.#reopenAfterFullscreen = false;
      this.#dialog.open(setting.id);
      if (success) {
        this.#dialog.announceSetting(setting.id, setting.isFullscreen);
      } else {
        this.#dialog.announce("The browser could not change full screen.");
      }
    }
  }

  /**
   * @param {string} id
   */
  #toggle(id) {
    const setting = this.#settings.get(id);
    if (!setting || setting.unavailableReason) {
      return;
    }
    if (setting instanceof FullscreenSetting) {
      void this.#toggleFullscreen(setting);
      return;
    }
    const previousValue = this.#values.get(id);
    if (previousValue === undefined) {
      return;
    }

    const value = setting.nextValue(previousValue);
    if (value === previousValue) {
      return;
    }

    this.#preferences.set(id, value);
    this.#store?.save(id, value);
    this.#refresh(setting, { notify: true });
  }

  /**
   * @param {ToggleSetting} setting
   * @param {{notify?: boolean, message?: string}} [options]
   */
  #refresh(setting, { notify = false, message } = {}) {
    if (this.#destroyed) {
      return;
    }

    const { id } = setting;
    const value = setting.effectiveValue(
      this.#preferences.get(id) ?? setting.defaultValue,
    );
    const previousValue = this.#values.get(id);
    const changed = value !== previousValue;
    this.#values.set(id, value);
    if (changed) {
      setting.apply(value);
    }
    this.#dialog.update(id, value, setting.unavailableReason);
    if (message) {
      this.#dialog.announce(message);
    } else if (changed && notify) {
      this.#dialog.announceSetting(id, value);
    }

    if (changed && notify && previousValue !== undefined) {
      this.dispatchEvent(
        new CustomEvent("change", {
          detail: { key: id, value, previousValue },
        }),
      );
    }
  }

  /**
   * @overload
   * @param {"change"} type
   * @param {ChangeListener} listener
   * @param {boolean | AddEventListenerOptions} [options]
   * @returns {void}
   */

  /**
   * @overload
   * @param {string} type
   * @param {EventListenerOrEventListenerObject | null} listener
   * @param {boolean | AddEventListenerOptions} [options]
   * @returns {void}
   */
  /**
   * @param {string} type
   * @param {EventListenerOrEventListenerObject | ChangeListener | null} listener
   * @param {boolean | AddEventListenerOptions} [options]
   */
  addEventListener(type, listener, options) {
    super.addEventListener(
      type,
      /** @type {EventListenerOrEventListenerObject | null} */ (listener),
      options,
    );
  }

  /**
   * @overload
   * @param {"change"} type
   * @param {ChangeListener} listener
   * @param {boolean | EventListenerOptions} [options]
   * @returns {void}
   */

  /**
   * @overload
   * @param {string} type
   * @param {EventListenerOrEventListenerObject | null} listener
   * @param {boolean | EventListenerOptions} [options]
   * @returns {void}
   */
  /**
   * @param {string} type
   * @param {EventListenerOrEventListenerObject | ChangeListener | null} listener
   * @param {boolean | EventListenerOptions} [options]
   */
  removeEventListener(type, listener, options) {
    super.removeEventListener(
      type,
      /** @type {EventListenerOrEventListenerObject | null} */ (listener),
      options,
    );
  }
}
