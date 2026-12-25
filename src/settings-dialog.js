import { renderIcons } from "./icons.js";

/** @import {ToggleIcon, ToggleSetting} from "./toggle-setting.js" */

let nextDialogId = 0;

const dialogClasses = [
  "wdp-settings-dialog box-border m-auto w-[min(25rem,calc(100%_-_min(2rem,6vw)))]",
  "max-h-[calc(100%_-_2rem)] overflow-auto [overflow-wrap:anywhere] open:grid gap-3",
  "border border-solid border-[var(--wdp-settings-border-color)] p-[min(1.5rem,4vw)]",
  "bg-[var(--wdp-settings-background)] text-[color:var(--wdp-settings-text-color)]",
  "backdrop:bg-[var(--wdp-settings-backdrop)]",
].join(" ");

const buttonClasses = [
  "box-border min-h-11 min-w-0 cursor-pointer border border-solid border-[var(--wdp-settings-border-color)]",
  "bg-[var(--wdp-settings-button-background,var(--wdp-settings-background))] px-[min(.75rem,3vw)] py-2 text-inherit [font:inherit]",
  "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2",
  "focus-visible:outline-[color:var(--wdp-settings-focus-color,var(--wdp-settings-accent-color))] aria-disabled:cursor-not-allowed aria-disabled:opacity-70",
].join(" ");

const stateClasses = [
  "wdp-settings-state ms-auto border border-solid border-current px-[.45em]",
  "group-aria-pressed/settings:bg-[var(--wdp-settings-accent-color)]",
  "group-aria-pressed/settings:text-[color:var(--wdp-settings-accent-text-color)]",
].join(" ");

/**
 * @typedef {object} DialogOptions
 * @property {HTMLButtonElement} [trigger]
 * @property {ToggleSetting[]} settings
 * @property {HTMLElement} mount
 * @property {boolean} tailwind
 * @property {() => boolean} canOpen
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
  #canOpen;
  #events = new AbortController();
  #open = false;
  #destroyed = false;
  /** @type {Map<string, {setting: ToggleSetting, button: HTMLButtonElement, state: HTMLSpanElement, icon: HTMLSpanElement, iconNodes: Map<string, Element>, reason: HTMLParagraphElement}>} */
  #controls = new Map();
  #status;

  /**
   * @param {DialogOptions} options
   */
  constructor({
    trigger,
    settings,
    mount,
    tailwind,
    canOpen,
    onToggle,
    onOpen,
    onClose,
  }) {
    this.#trigger = trigger;
    this.#onOpen = onOpen;
    this.#onClose = onClose;
    this.#canOpen = canOpen;

    this.#dialog = this.#createDialog(tailwind);
    this.#status = this.#createStatus();
    for (const setting of settings) {
      this.#addToggle(setting, onToggle);
    }
    this.#prepareIcons();
    this.#dialog.append(this.#status);
    this.#addCloseButton();
    mount.append(this.#dialog);
    this.#bindTrigger();
  }

  /**
   * @param {boolean} tailwind
   */
  #createDialog(tailwind) {
    const dialog = document.createElement("dialog");
    dialog.id = `wdp-settings-${++nextDialogId}`;
    dialog.className = dialogClasses;
    dialog.dataset.wdpSettingsStyle = tailwind ? "tailwind" : "css";

    const title = document.createElement("h2");
    title.id = `${dialog.id}-title`;
    title.className = "wdp-settings-title m-0";
    title.textContent = "Settings";
    dialog.setAttribute("aria-labelledby", title.id);
    dialog.append(title);
    dialog.addEventListener("close", () => this.#finishClose(), {
      signal: this.#events.signal,
    });
    return dialog;
  }

  #createStatus() {
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.className = "wdp-settings-status m-0 empty:absolute";
    return status;
  }

  #addCloseButton() {
    const close = document.createElement("button");
    close.className = `wdp-settings-close justify-self-end ${buttonClasses}`;
    close.type = "button";
    close.textContent = "Close";
    close.addEventListener("click", () => this.close(), {
      signal: this.#events.signal,
    });
    this.#dialog.append(close);
  }

  #bindTrigger() {
    const trigger = this.#trigger;
    if (!trigger) {
      return;
    }

    this.#setTriggerAttribute(trigger, "aria-controls", this.#dialog.id);
    this.#setTriggerAttribute(trigger, "aria-haspopup", "dialog");
    trigger.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        this.open();
      },
      { signal: this.#events.signal },
    );
  }

  /**
   * @param {HTMLButtonElement} trigger
   * @param {string} name
   * @param {string} value
   */
  #setTriggerAttribute(trigger, name, value) {
    this.#triggerAttributes.set(name, {
      previous: trigger.getAttribute(name),
      value,
    });
    trigger.setAttribute(name, value);
  }

  /**
   * @param {ToggleSetting} setting
   * @param {(id: string) => void} onToggle
   */
  #addToggle(setting, onToggle) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `wdp-settings-toggle group/settings flex flex-wrap items-center gap-x-[.6em] gap-y-[.4em] text-start ${buttonClasses}`;

    const label = document.createElement("span");
    label.textContent = setting.configuration.label;
    const state = document.createElement("span");
    state.className = stateClasses;
    state.setAttribute("aria-hidden", "true");
    const icon = this.#createIconContainer(setting.configuration.icon);

    const reason = document.createElement("p");
    reason.className = "wdp-settings-reason m-0";
    reason.id = `${this.#dialog.id}-reason-${this.#controls.size + 1}`;
    reason.hidden = true;
    button.append(icon, label, state);
    button.addEventListener("click", () => onToggle(setting.id), {
      signal: this.#events.signal,
    });
    this.#controls.set(setting.id, {
      setting,
      button,
      state,
      icon,
      iconNodes: new Map(),
      reason,
    });
    this.#dialog.append(button, reason);
  }

  /**
   * @param {ToggleIcon | undefined} configuration
   */
  #createIconContainer(configuration) {
    const icon = document.createElement("span");
    icon.className =
      "wdp-settings-icon empty:hidden [&_svg]:block [&_svg]:size-[1.2em]";
    icon.setAttribute("aria-hidden", "true");

    const names =
      typeof configuration === "string"
        ? [configuration]
        : [configuration?.enabled, configuration?.disabled];
    for (const name of new Set(names)) {
      if (!name) {
        continue;
      }
      const placeholder = document.createElement("i");
      placeholder.dataset.lucide = name;
      icon.append(placeholder);
    }
    return icon;
  }

  #prepareIcons() {
    renderIcons(this.#dialog);
    for (const { icon, iconNodes } of this.#controls.values()) {
      for (const node of icon.querySelectorAll("svg[data-lucide]")) {
        const name = node.getAttribute("data-lucide");
        if (!name) {
          continue;
        }
        node.removeAttribute("data-lucide");
        iconNodes.set(name, node);
      }
      icon.replaceChildren();
    }
  }

  /**
   * @param {string} id
   * @param {boolean} value
   * @param {string} unavailableReason
   */
  update(id, value, unavailableReason) {
    const control = this.#controls.get(id);
    if (!control) {
      return;
    }

    const { setting, button, state, icon, iconNodes, reason } = control;
    const configuration = setting.configuration;
    button.setAttribute("aria-pressed", String(value));
    if (unavailableReason) {
      button.setAttribute("aria-disabled", "true");
      button.setAttribute("aria-describedby", reason.id);
    } else {
      button.removeAttribute("aria-disabled");
      button.removeAttribute("aria-describedby");
    }
    reason.textContent = unavailableReason;
    reason.hidden = !unavailableReason;
    state.textContent = value ? "On" : "Off";
    const iconName =
      typeof configuration.icon === "string"
        ? configuration.icon
        : configuration.icon?.[value ? "enabled" : "disabled"];
    const nextIcon = iconName ? iconNodes.get(iconName) : undefined;
    if (nextIcon && icon.firstChild !== nextIcon) {
      icon.replaceChildren(nextIcon);
    }
  }

  /**
   * @param {string} id
   * @param {boolean} value
   */
  announceSetting(id, value) {
    const configuration = this.#controls.get(id)?.setting.configuration;
    this.announce(
      (value ? configuration?.enabledText : configuration?.disabledText) ?? "",
    );
  }

  get isOpen() {
    return this.#dialog.open;
  }

  /**
   * @param {string} message
   */
  announce(message) {
    if (this.#dialog.open) {
      this.#status.textContent = message;
    }
  }

  /**
   * @param {string} [focusSetting]
   */
  open(focusSetting) {
    if (
      this.#destroyed ||
      this.#dialog.open ||
      !this.#dialog.isConnected ||
      !this.#canOpen()
    ) {
      return;
    }

    // A native close changes `open` before the browser delivers the event.
    this.#finishClose();
    if (
      this.#destroyed ||
      this.#dialog.open ||
      !this.#dialog.isConnected ||
      !this.#canOpen()
    ) {
      return;
    }

    this.#status.textContent = "";
    this.#dialog.showModal();
    if (this.#dialog.open) {
      this.#open = true;
      if (focusSetting) {
        this.#controls.get(focusSetting)?.button.focus();
      }
      this.#onOpen();
    }
  }

  close() {
    if (this.#dialog.open) {
      this.#dialog.close();
    }
    this.#finishClose();
  }

  #finishClose() {
    if (!this.#open || this.#dialog.open) {
      return;
    }

    this.#open = false;
    this.#onClose();
  }

  destroy() {
    if (this.#destroyed) {
      return;
    }

    this.#destroyed = true;
    this.close();
    this.#events.abort();
    const trigger = this.#trigger;
    if (trigger) {
      for (const [name, { previous, value }] of this.#triggerAttributes) {
        if (trigger.getAttribute(name) !== value) {
          continue;
        }
        if (previous === null) {
          trigger.removeAttribute(name);
        } else {
          trigger.setAttribute(name, previous);
        }
      }
    }
    this.#dialog.remove();
  }
}
