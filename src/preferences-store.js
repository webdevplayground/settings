const schemaVersion = 1;

export class PreferencesStore {
    #key;
    #getStorage;

    /**
     * @param {string} key
     * @param {() => Pick<Storage, "getItem" | "setItem">} [getStorage]
     */
    constructor(key, getStorage = () => window.localStorage) {
        this.#key = key;
        this.#getStorage = getStorage;
    }

    /** @param {Pick<Storage, "getItem">} storage @returns {Record<string, unknown>} */
    #readValues(storage) {
        const record = storage.getItem(this.#key);
        if (record === null) return {};

        let data;
        try {
            data = JSON.parse(record);
        } catch {
            return {};
        }
        const values = data?.values;
        if (data?.version !== schemaVersion || !values || typeof values !== "object" || Array.isArray(values)) {
            return {};
        }
        return values;
    }

    /** @param {Map<string, boolean>} defaults */
    load(defaults) {
        const preferences = new Map(defaults);
        try {
            const values = this.#readValues(this.#getStorage());
            for (const id of defaults.keys()) {
                const value = Object.hasOwn(values, id) ? values[id] : undefined;
                if (typeof value === "boolean") preferences.set(id, value);
            }
        } catch {
            // Storage may be blocked by the browser or by a page's origin.
        }
        return preferences;
    }

    /**
     * @param {string} id
     * @param {boolean} value
     */
    save(id, value) {
        try {
            const storage = this.#getStorage();
            const values = { ...this.#readValues(storage), [id]: value };
            storage.setItem(this.#key, JSON.stringify({ version: schemaVersion, values }));
        } catch {
            // The active choice stays usable in memory if storage fails.
        }
    }
}
