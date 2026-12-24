import {IconRegistry} from "./icons.js";
import {PreferencesStore} from "./preferences-store.js";
import {SettingsDialog} from "./settings-dialog.js";
import {resolveSettings} from "./settings.js";

/** @import {IconSource} from "./icons.js" */
/** @import {SettingMap} from "./settings.js" */
/** @import {ToggleSetting} from "./toggle-setting.js" */

/**
 * @typedef {object} SettingsOptions
 * @property {HTMLButtonElement} [trigger]
 * @property {SettingMap} [settings]
 * @property {Record<string, IconSource>} [icons]
 * @property {boolean} [persist]
 * @property {string} [storageKey]
 */
/** @typedef {{key: string, value: boolean, previousValue: boolean}} SettingsChangeDetail */

/** @typedef {CustomEvent<SettingsChangeDetail>} SettingsChangeEvent */
/** @typedef {(this: Settings, event: SettingsChangeEvent) => void} ChangeListener */

export class Settings extends EventTarget {
    /** @type {Map<string, ToggleSetting>} */
    #settings;
    /** @type {Map<string, boolean>} */
    #values;
    /** @type {PreferencesStore | undefined} */
    #store;
    #dialog;

    /** @param {SettingsOptions} [options] */
    constructor(options = {}) {
        super();
        const {trigger, configuration, gameIcons, persist, storageKey} = this.#readOptions(options);
        const icons = new IconRegistry(gameIcons);
        const settings = resolveSettings(configuration, icons);
        if (typeof document === "undefined" || !document.body) {
            throw new Error("Create Settings after the page markup is available.");
        }

        this.#settings = new Map(settings.map((setting) => [setting.id, setting]));
        this.#store = persist ? new PreferencesStore(storageKey) : undefined;
        this.#values = this.#loadPreferences(settings);
        this.#dialog = this.#createDialog(trigger, settings, icons);
    }

    /** @param {SettingsOptions} options */
    #readOptions(options) {
        if (!options || typeof options !== "object" || Array.isArray(options)) {
            throw new TypeError("Settings options must be an object.");
        }
        const {trigger, settings: configuration, icons: gameIcons, persist = true, storageKey = "wdp-settings"} = options;
        if (trigger !== undefined && (typeof HTMLButtonElement === "undefined" ||
            !(trigger instanceof HTMLButtonElement))) {
            throw new TypeError("trigger must be a button element.");
        }
        if (typeof persist !== "boolean") throw new TypeError("persist must be a boolean.");
        if (typeof storageKey !== "string" || !storageKey.trim()) {
            throw new TypeError("storageKey must be a nonempty string.");
        }
        return {trigger, configuration, gameIcons, persist, storageKey};
    }

    /** @param {ToggleSetting[]} settings */
    #loadPreferences(settings) {
        const defaults = new Map(settings.map(({id, defaultValue}) => [id, defaultValue]));
        return this.#store?.load(defaults) ?? defaults;
    }

    /**
     * @param {HTMLButtonElement | undefined} trigger
     * @param {ToggleSetting[]} settings
     * @param {IconRegistry} icons
     */
    #createDialog(trigger, settings, icons) {
        return new SettingsDialog({
            trigger,
            settings,
            icons,
            values: this.#values,
            onToggle: (id) => this.#toggle(id),
            onOpen: () => this.dispatchEvent(new Event("open")),
            onClose: () => this.dispatchEvent(new Event("close")),
        });
    }

    /** @param {string} id */
    getValue(id) {
        return this.#values.get(id);
    }

    open() {
        this.#dialog.open();
    }

    close() {
        this.#dialog.close();
    }

    destroy() {
        this.#dialog.destroy();
    }

    /** @param {string} id */
    #toggle(id) {
        const setting = this.#settings.get(id);
        const previousValue = this.#values.get(id);
        if (!setting || previousValue === undefined) {
            return;
        }

        const value = setting.nextValue(previousValue);
        if (value === previousValue) return;

        this.#values.set(id, value);
        this.#dialog.update(id, value, true);
        this.#store?.save(id, value);
        this.dispatchEvent(new CustomEvent("change", {detail: {key: id, value, previousValue}}));
    }

    /** @overload @param {"change"} type @param {ChangeListener} listener @param {boolean | AddEventListenerOptions} [options] @returns {void} */

    /** @overload @param {string} type @param {EventListenerOrEventListenerObject | null} listener @param {boolean | AddEventListenerOptions} [options] @returns {void} */
    /**
     * @param {string} type
     * @param {EventListenerOrEventListenerObject | ChangeListener | null} listener
     * @param {boolean | AddEventListenerOptions} [options]
     */
    addEventListener(type, listener, options) {
        super.addEventListener(type, /** @type {EventListenerOrEventListenerObject | null} */ (listener), options);
    }

    /** @overload @param {"change"} type @param {ChangeListener} listener @param {boolean | EventListenerOptions} [options] @returns {void} */

    /** @overload @param {string} type @param {EventListenerOrEventListenerObject | null} listener @param {boolean | EventListenerOptions} [options] @returns {void} */
    /**
     * @param {string} type
     * @param {EventListenerOrEventListenerObject | ChangeListener | null} listener
     * @param {boolean | EventListenerOptions} [options]
     */
    removeEventListener(type, listener, options) {
        super.removeEventListener(type, /** @type {EventListenerOrEventListenerObject | null} */ (listener), options);
    }
}
