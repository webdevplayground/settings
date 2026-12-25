import { expect, it, vi } from "vitest";
import { PreferencesStore } from "../src/preferences-store.js";

function memoryStorage() {
  const records = new Map();
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  };
}

it("restores saved off values and preserves preferences saved by another instance", () => {
  const storage = memoryStorage();
  const first = new PreferencesStore("wdp-settings", () => storage);
  const second = new PreferencesStore("wdp-settings", () => storage);
  const independent = new PreferencesStore("other-game", () => storage);

  first.save("sfx", false);
  second.save("autoHints", true);

  expect(
    first.load(
      new Map([
        ["sfx", true],
        ["autoHints", false],
      ]),
    ),
  ).toEqual(
    new Map([
      ["sfx", false],
      ["autoHints", true],
    ]),
  );
  expect(independent.load(new Map([["sfx", true]]))).toEqual(
    new Map([["sfx", true]]),
  );
});

it.each([
  "not JSON",
  '{"version":2,"values":{"sfx":false}}',
  '{"version":1,"values":{"sfx":"false"}}',
])("uses defaults when stored data is invalid or incompatible", (record) => {
  const storage = memoryStorage();
  storage.setItem("wdp-settings", record);
  const store = new PreferencesStore("wdp-settings", () => storage);

  expect(store.load(new Map([["sfx", true]]))).toEqual(
    new Map([["sfx", true]]),
  );
});

it("uses defaults and tolerates an unavailable storage object", () => {
  const store = new PreferencesStore("wdp-settings", () => {
    throw new Error("Storage blocked");
  });

  expect(store.load(new Map([["sfx", true]]))).toEqual(
    new Map([["sfx", true]]),
  );
  expect(() => store.save("sfx", false)).not.toThrow();
});

it("keeps the stored record usable after a failed write", () => {
  const storage = memoryStorage();
  const store = new PreferencesStore("wdp-settings", () => storage);
  store.save("sfx", false);
  storage.setItem = vi.fn(() => {
    throw new Error("Storage full");
  });

  expect(() => store.save("sfx", true)).not.toThrow();
  expect(store.load(new Map([["sfx", true]]))).toEqual(
    new Map([["sfx", false]]),
  );
});
