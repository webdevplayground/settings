import { renderIcons } from "./icons.js";

/** @import {LinkItem} from "./link-item.js" */
/** @import {ResolvedGroup, SettingsLayout} from "./settings-layout.js" */
/** @import {ToggleAppearance, ToggleIcon, ToggleSetting} from "./toggle-setting.js" */

let nextDialogId = 0;

const dialogClasses = [
  "wdp-settings-dialog box-border m-auto w-[min(var(--wdp-settings-dialog-width,25rem),calc(100%_-_min(2rem,6vw)))]",
  "max-h-[calc(100%_-_2rem)] overflow-auto [overflow-wrap:anywhere] open:grid gap-3",
  "border border-solid border-[var(--wdp-settings-border-color)] p-[min(1.5rem,4vw)]",
  "bg-[var(--wdp-settings-background)] text-[color:var(--wdp-settings-text-color)]",
  "backdrop:bg-[var(--wdp-settings-backdrop)]",
].join(" ");

const controlClasses = [
  "box-border min-h-11 min-w-0 cursor-pointer border border-solid border-[var(--wdp-settings-border-color)]",
  "bg-[var(--wdp-settings-button-background,var(--wdp-settings-background))] px-[min(.75rem,3vw)] py-2 text-inherit [font:inherit]",
  "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2",
  "focus-visible:outline-[color:var(--wdp-settings-focus-color,var(--wdp-settings-accent-color))] aria-disabled:cursor-not-allowed aria-disabled:opacity-70",
].join(" ");

const stateClasses = [
  "wdp-settings-state ms-auto border border-solid border-current",
  "group-aria-pressed/settings:bg-[var(--wdp-settings-accent-color)]",
  "group-aria-pressed/settings:text-[color:var(--wdp-settings-accent-text-color)]",
].join(" ");

const visuallyHiddenClasses = "wdp-settings-visually-hidden sr-only";

/**
 * @typedef {object} DialogOptions
 * @property {HTMLButtonElement} [trigger]
 * @property {SettingsLayout} layout
 * @property {LinkItem[]} links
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
  /** @type {Map<string, {setting: ToggleSetting, button: HTMLButtonElement, state: HTMLSpanElement | undefined, icon: HTMLSpanElement, iconNodes: Map<string, Element>, reason: HTMLParagraphElement}>} */
  #controls = new Map();
  #status;

  /**
   * @param {DialogOptions} options
   */
  constructor({
    trigger,
    layout,
    links,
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
    this.#addContent(layout, links, onToggle);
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
    close.className = `wdp-settings-close justify-self-end ${controlClasses}`;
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
   * @param {SettingsLayout} layout
   * @param {LinkItem[]} links
   * @param {(id: string) => void} onToggle
   */
  #addContent(layout, links, onToggle) {
    const content = document.createElement("div");
    content.className = "wdp-settings-content grid min-w-0 gap-3";

    if (layout.groups.length || layout.ungrouped.length) {
      content.append(this.#createControls(layout, onToggle));
    }
    if (links.length) {
      content.append(this.#createLinks(links));
    }
    if (content.childElementCount) {
      this.#dialog.append(content);
    }
  }

  /**
   * @param {SettingsLayout} layout
   * @param {(id: string) => void} onToggle
   */
  #createControls(layout, onToggle) {
    const controls = document.createElement("div");
    controls.className =
      "wdp-settings-controls grid min-w-0 content-start gap-3";
    for (const [index, group] of layout.groups.entries()) {
      controls.append(this.#createGroup(group, index, onToggle));
    }
    for (const setting of layout.ungrouped) {
      this.#addToggle(controls, setting, onToggle);
    }
    return controls;
  }

  /**
   * @param {ResolvedGroup} group
   * @param {number} index
   * @param {(id: string) => void} onToggle
   */
  #createGroup({ id, direction, settings, label }, index, onToggle) {
    const group = document.createElement("div");
    const flowClasses =
      direction === "row" ? "flex flex-wrap items-start" : "grid";
    group.className = `wdp-settings-group min-w-0 gap-3 ${flowClasses}`;
    group.dataset.wdpSettingsGroup = id;
    group.dataset.wdpSettingsDirection = direction;
    let items = group;
    if (label !== undefined) {
      this.#addGroupLabel(group, label, index);
      items = document.createElement("div");
      items.className = `wdp-settings-group-items min-w-0 gap-3 ${flowClasses}`;
      group.append(items);
    }
    for (const setting of settings) {
      this.#addToggle(items, setting, onToggle);
    }
    return group;
  }

  /**
   * @param {HTMLElement} group
   * @param {string} label
   * @param {number} index
   */
  #addGroupLabel(group, label, index) {
    const text = document.createElement("span");
    text.className = "wdp-settings-group-label max-w-full self-center";
    text.id = `${this.#dialog.id}-group-label-${index + 1}`;
    text.textContent = label;
    group.setAttribute("role", "group");
    group.setAttribute("aria-labelledby", text.id);
    group.append(text);
  }

  /**
   * @param {LinkItem[]} links
   */
  #createLinks(links) {
    const container = document.createElement("div");
    container.className = "wdp-settings-links grid min-w-0 content-start gap-3";

    const description = document.createElement("span");
    description.className = visuallyHiddenClasses;
    description.id = `${this.#dialog.id}-new-tab`;
    description.textContent = "Opens in a new tab.";
    container.append(description);

    for (const { label, href, icon } of links) {
      const anchor = document.createElement("a");
      anchor.className = `wdp-settings-link flex flex-wrap items-center gap-x-[.6em] gap-y-[.4em] underline ${controlClasses}`;
      anchor.href = href;
      anchor.target = "_blank";
      anchor.rel = "noopener";
      anchor.setAttribute("aria-describedby", description.id);
      const text = document.createElement("span");
      text.className = "wdp-settings-label";
      text.textContent = label;
      anchor.append(this.#createIconContainer(icon), text);
      container.append(anchor);
    }
    return container;
  }

  /**
   * @param {HTMLElement} container
   * @param {ToggleSetting} setting
   * @param {(id: string) => void} onToggle
   */
  #addToggle(container, setting, onToggle) {
    const { item, ...control } = this.#createToggle(setting);
    control.button.addEventListener("click", () => onToggle(setting.id), {
      signal: this.#events.signal,
    });
    this.#controls.set(setting.id, {
      setting,
      ...control,
      iconNodes: new Map(),
    });
    container.append(item);
  }

  /**
   * @param {ToggleSetting} setting
   */
  #createToggle(setting) {
    const {
      appearance,
      label: labelText,
      icon: iconConfiguration,
    } = setting.configuration;
    const item = document.createElement("div");
    item.className = "wdp-settings-item grid min-w-0 max-w-full";
    item.dataset.wdpSetting = setting.id;
    item.dataset.wdpSettingsAppearance = appearance;

    const button = document.createElement("button");
    button.type = "button";
    button.className = `wdp-settings-toggle group/settings flex flex-wrap items-center gap-x-[.6em] gap-y-[.4em] text-start ${controlClasses}`;

    const label = document.createElement("span");
    label.className =
      appearance === "icon-only"
        ? `wdp-settings-label ${visuallyHiddenClasses}`
        : "wdp-settings-label";
    label.textContent = labelText;
    const state = this.#createToggleState(appearance);
    const icon = this.#createIconContainer(iconConfiguration);

    const reason = document.createElement("p");
    reason.className = "wdp-settings-reason m-0 mt-1";
    reason.id = `${this.#dialog.id}-reason-${this.#controls.size + 1}`;
    reason.hidden = true;
    button.append(icon, label);
    if (state) {
      button.append(state);
    }
    item.append(button, reason);
    return { item, button, state, icon, reason };
  }

  /**
   * @param {ToggleAppearance} appearance
   */
  #createToggleState(appearance) {
    if (appearance === "icon-only") {
      return undefined;
    }

    const state = document.createElement("span");
    state.className =
      appearance === "text"
        ? `${stateClasses} px-[.45em]`
        : `${stateClasses} inline-grid min-h-[1.3em] min-w-[1.3em] place-items-center leading-none`;
    state.setAttribute("aria-hidden", "true");
    return state;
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
    if (state && configuration.appearance === "text") {
      state.textContent = value ? "On" : "Off";
    } else if (state) {
      state.textContent = value ? "✓" : "";
    }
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
