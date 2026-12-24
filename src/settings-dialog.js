import { createIcon } from "./icons.js";

/** @import {IconRegistry} from "./icons.js" */
/** @import {ToggleSetting} from "./toggle-setting.js" */

let nextDialogId = 0;

/**
 * @typedef {object} DialogOptions
 * @property {HTMLButtonElement} [trigger]
 * @property {ToggleSetting[]} settings
 * @property {IconRegistry} icons
 * @property {Map<string, boolean>} values
 * @property {(id: string) => void} onToggle
 * @property {() => void} onOpen
 * @property {() => void} onClose
 */

export class SettingsDialog {
    #dialog;
    #trigger;
    #triggerAttributes = new Map();
    #onOpen;
    #onClose;
    #icons;
    #events = new AbortController();
    #open = false;
    #destroyed = false;
    /** @type {Map<string, {setting: ToggleSetting, button: HTMLButtonElement, state: HTMLSpanElement, icon: HTMLSpanElement, iconName?: string}>} */
    #controls = new Map();
    #status;

    /**
     * @param {DialogOptions} options
     */
    constructor({ trigger, settings, icons, values, onToggle, onOpen, onClose }) {
        this.#trigger = trigger;
        this.#onOpen = onOpen;
        this.#onClose = onClose;
        this.#icons = icons;

        this.#dialog = this.#createDialog();
        this.#status = this.#createStatus();
        this.#initializeToggles(settings, values, onToggle);
        this.#dialog.append(this.#status);
        this.#addCloseButton();
        document.body.append(this.#dialog);
        this.#bindTrigger();
    }

    #createDialog() {
        const dialog = document.createElement("dialog");
        dialog.id = `wdp-settings-${++nextDialogId}`;
        dialog.className = "wdp-settings-dialog";

        const title = document.createElement("h2");
        title.id = `${dialog.id}-title`;
        title.className = "wdp-settings-title";
        title.textContent = "Settings";
        dialog.setAttribute("aria-labelledby", title.id);
        dialog.append(title);
        dialog.addEventListener("close", () => this.#finishClose(), { signal: this.#events.signal });
        return dialog;
    }

    /**
     * @param {ToggleSetting[]} settings
     * @param {Map<string, boolean>} values
     * @param {(id: string) => void} onToggle
     */
    #initializeToggles(settings, values, onToggle) {
        for (const setting of settings) {
            this.#addToggle(setting, onToggle);
        }
        for (const [id, value] of values) {
            this.update(id, value, false);
        }
    }

    #createStatus() {
        const status = document.createElement("p");
        status.setAttribute("role", "status");
        status.className = "wdp-settings-status";
        return status;
    }

    #addCloseButton() {
        const close = document.createElement("button");
        close.className = "wdp-settings-close";
        close.type = "button";
        close.textContent = "Close";
        close.addEventListener("click", () => this.close(), { signal: this.#events.signal });
        this.#dialog.append(close);
    }

    #bindTrigger() {
        const trigger = this.#trigger;
        if (!trigger) return;

        this.#setTriggerAttribute(trigger, "aria-controls", this.#dialog.id);
        this.#setTriggerAttribute(trigger, "aria-haspopup", "dialog");
        trigger.addEventListener("click", () => this.open(), { signal: this.#events.signal });
    }

    /**
     * @param {HTMLButtonElement} trigger
     * @param {string} name
     * @param {string} value
     */
    #setTriggerAttribute(trigger, name, value) {
        this.#triggerAttributes.set(name, { previous: trigger.getAttribute(name), value });
        trigger.setAttribute(name, value);
    }

    /**
     * @param {ToggleSetting} setting
     * @param {(id: string) => void} onToggle
     */
    #addToggle(setting, onToggle) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "wdp-settings-toggle";

        const label = document.createElement("span");
        label.textContent = setting.configuration.label;
        const state = document.createElement("span");
        state.className = "wdp-settings-state";
        state.setAttribute("aria-hidden", "true");
        const icon = document.createElement("span");
        icon.className = "wdp-settings-icon";
        icon.setAttribute("aria-hidden", "true");

        button.append(icon, label, state);
        button.addEventListener("click", () => onToggle(setting.id), { signal: this.#events.signal });
        this.#controls.set(setting.id, { setting, button, state, icon });
        this.#dialog.append(button);
    }

    /**
     * @param {string} id
     * @param {boolean} value
     * @param {boolean} announce
     */
    update(id, value, announce) {
        const control = this.#controls.get(id);
        if (!control) return;

        const { setting, button, state, icon } = control;
        const configuration = setting.configuration;
        button.setAttribute("aria-pressed", String(value));
        state.textContent = value ? "On" : "Off";
        const iconName = typeof configuration.icon === "string" ? configuration.icon :
            configuration.icon?.[value ? "enabled" : "disabled"];
        if (iconName && control.iconName !== iconName) {
            control.iconName = iconName;
            const data = this.#icons.get(iconName);
            if (data instanceof Promise) {
                icon.replaceChildren();
                void data.then((loaded) => {
                    if (loaded && !this.#destroyed && control.iconName === iconName) {
                        icon.replaceChildren(createIcon(loaded));
                    }
                });
            } else if (data) {
                icon.replaceChildren(createIcon(data));
            }
        }

        if (announce) {
            const message = value ? configuration.enabledText : configuration.disabledText;
            this.#status.textContent = message ?? "";
        }
    }

    open() {
        if (this.#destroyed || this.#dialog.open) return;

        // A native close changes `open` before the browser delivers the event.
        this.#finishClose();
        if (this.#destroyed || this.#dialog.open) return;

        this.#status.textContent = "";
        this.#dialog.showModal();
        if (this.#dialog.open) {
            this.#open = true;
            this.#onOpen();
        }
    }

    close() {
        if (this.#dialog.open) this.#dialog.close();
        this.#finishClose();
    }

    #finishClose() {
        if (!this.#open || this.#dialog.open) return;

        this.#open = false;
        this.#onClose();
    }

    destroy() {
        if (this.#destroyed) return;

        this.#destroyed = true;
        this.close();
        this.#events.abort();
        const trigger = this.#trigger;
        if (trigger) {
            for (const [name, { previous, value }] of this.#triggerAttributes) {
                if (trigger.getAttribute(name) !== value) continue;
                if (previous === null) trigger.removeAttribute(name);
                else trigger.setAttribute(name, previous);
            }
        }
        this.#dialog.remove();
    }
}
