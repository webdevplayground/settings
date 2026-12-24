import {createElement, Lightbulb, LightbulbOff, Volume2} from "lucide";

/** @typedef {[tag: string, attributes: Record<string, string | number | undefined>][]} LucideIcon */
/** @typedef {LucideIcon | (() => LucideIcon | Promise<LucideIcon>)} IconSource */

/**
 * @param {unknown} value
 * @returns {value is LucideIcon}
 */
function isIconData(value) {
    return Array.isArray(value) && value.every((node) =>
        Array.isArray(node) && typeof node[0] === "string" && node[1] && typeof node[1] === "object",
    );
}

export class IconRegistry {
    /** @type {Map<string, IconSource | Promise<LucideIcon | undefined>>} */
    #sources = new Map([
        ["lightbulb", Lightbulb],
        ["lightbulb-off", LightbulbOff],
        ["volume-2", Volume2],
    ]);

    /** @param {Record<string, IconSource>} [icons] */
    constructor(icons = {}) {
        if (!icons || typeof icons !== "object" || Array.isArray(icons)) {
            throw new TypeError("icons must be a map of names to Lucide icons or loaders.");
        }
        for (const [name, source] of Object.entries(icons)) {
            if (!name.trim() || (typeof source !== "function" && !isIconData(source))) {
                throw new TypeError(`Invalid icon "${name}": expected Lucide icon data or a loader.`);
            }
            this.#sources.set(name, source);
        }
    }

    /**
     * @param {unknown} name
     * @returns {name is string}
     */
    has(name) {
        return typeof name === "string" && this.#sources.has(name);
    }

    /** @param {string} name */
    get(name) {
        const source = this.#sources.get(name);
        if (typeof source !== "function") return source;

        const result = Promise.resolve().then(source).then(
            (icon) => isIconData(icon) ? icon : undefined,
            () => undefined,
        );
        this.#sources.set(name, result);
        return result;
    }
}

/** @param {LucideIcon} icon */
export function createIcon(icon) {
    return createElement(icon, {"aria-hidden": "true", focusable: "false"});
}
