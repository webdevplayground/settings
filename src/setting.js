/**
 * @template {{defaultValue: unknown}} Configuration
 */
export class Setting {
    /** @param {string} id */
    constructor(id) {
        if (new.target === Setting) {
            throw new TypeError("Setting must be extended by a concrete setting type.");
        }
        this.id = id;
    }

    /** @returns {Configuration} */
    get configuration() {
        throw new TypeError(`Setting "${this.id}" must provide a configuration.`);
    }

    /** @returns {Configuration["defaultValue"]} */
    get defaultValue() {
        return this.configuration.defaultValue;
    }

    /**
     * @param {Configuration["defaultValue"]} value
     * @returns {Configuration["defaultValue"]}
     */
    nextValue(value) {
        throw new TypeError(`Setting "${this.id}" must implement nextValue().`);
    }

    /**
     * @param {string} id
     * @param {string} field
     * @param {string} expectation
     */
    static invalidConfiguration(id, field, expectation) {
        return new TypeError(`Invalid setting "${id}": ${field} ${expectation}.`);
    }

    /**
     * @param {unknown} value
     * @returns {value is Record<string, unknown>}
     */
    static isPlainObject(value) {
        if (value === null || typeof value !== "object") return false;
        const prototype = Object.getPrototypeOf(value);
        return prototype === null || prototype === Object.prototype;
    }
}
