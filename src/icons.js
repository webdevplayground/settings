import { icons } from "#settings-icon-catalog";
import { createIcons } from "lucide";

/**
 * @param {unknown} name
 * @returns {name is string}
 */
export function isIconName(name) {
  if (typeof name !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    return false;
  }

  const exportName = name.replace(/(?:^|-)([a-z0-9])/g, (_match, letter) =>
    letter.toUpperCase(),
  );
  return Object.hasOwn(icons, exportName);
}

/**
 * @param {HTMLElement} root
 */
export function renderIcons(root) {
  if (!root.querySelector("[data-lucide]")) {
    return;
  }

  createIcons({
    icons,
    root,
    attrs: { "aria-hidden": "true", focusable: "false" },
  });
}
