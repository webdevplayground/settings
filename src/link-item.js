import { isIconName } from "./icons.js";
import { Setting } from "./setting.js";

/**
 * @typedef {object} LinkConfiguration
 * @property {string} label
 * @property {string} url
 * @property {string} [icon]
 */

export class LinkItem {
  /**
   * @param {unknown} configuration
   * @param {string} baseUrl
   * @param {number} index
   */
  constructor(configuration, baseUrl, index) {
    if (!Setting.isPlainObject(configuration)) {
      throw new TypeError(`links[${index}] must be a plain object.`);
    }

    const { label, url, icon } = configuration;
    if (typeof label !== "string" || !label.trim()) {
      throw new TypeError(`links[${index}].label must be a nonempty string.`);
    }
    if (icon !== undefined && !isIconName(icon)) {
      throw new TypeError(
        `links[${index}].icon must be a supported Lucide name.`,
      );
    }

    this.label = label;
    this.href = LinkItem.#resolveUrl(url, baseUrl, index);
    this.icon = icon;
  }

  /**
   * @param {unknown} links
   * @param {string} baseUrl
   */
  static fromConfiguration(links, baseUrl) {
    if (!Array.isArray(links)) {
      throw new TypeError("links must be an array.");
    }
    return Array.from(
      links,
      (link, index) => new LinkItem(link, baseUrl, index),
    );
  }

  /**
   * @param {unknown} url
   * @param {string} baseUrl
   * @param {number} index
   */
  static #resolveUrl(url, baseUrl, index) {
    if (typeof url !== "string" || !url.trim()) {
      throw new TypeError(`links[${index}].url must be a nonempty string.`);
    }

    let destination;
    try {
      destination = new URL(url, baseUrl);
    } catch {
      throw new TypeError(`links[${index}].url must be a valid URL.`);
    }
    if (destination.protocol !== "https:" && destination.protocol !== "http:") {
      throw new TypeError(`links[${index}].url must resolve to HTTP or HTTPS.`);
    }
    return destination.href;
  }
}
