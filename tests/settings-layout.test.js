import { expect, it } from "vitest";
import { SettingsLayout } from "../src/settings-layout.js";
import { resolveSettings } from "../src/settings.js";

const settings = resolveSettings({
  music: false,
  hints: { type: "toggle", label: "Hints", defaultValue: true },
});

it("groups controls in the configured order and leaves the remaining controls in their original order", () => {
  const layout = new SettingsLayout(
    [
      {
        id: "audio",
        label: "Sound",
        items: ["music", "sfx"],
        direction: "row",
      },
      { id: "extras", items: ["hints", "darkMode"] },
    ],
    settings,
  );

  expect(
    layout.groups.map(({ id, label, direction, settings }) => ({
      id,
      label,
      direction,
      items: settings.map(({ id }) => id),
    })),
  ).toEqual([
    { id: "audio", label: "Sound", direction: "row", items: ["sfx"] },
    { id: "extras", direction: "stack", items: ["hints", "darkMode"] },
  ]);
  expect(layout.ungrouped.map(({ id }) => id)).toEqual([
    "reducedMotion",
    "fullscreen",
  ]);
});

it("omits a group containing only disabled settings", () => {
  const layout = new SettingsLayout(
    [{ id: "muted", label: "Music", items: ["music"] }],
    settings,
  );

  expect(layout.groups).toEqual([]);
  expect(layout.ungrouped).toEqual(settings);
});

it.each([
  ["a non-array layout", null, /layout.*array/],
  ["a blank ID", [{ id: " ", items: ["sfx"] }], /id/],
  [
    "a blank label",
    [{ id: "audio", label: " ", items: ["sfx"] }],
    /audio.*label/,
  ],
  [
    "a non-text label",
    [{ id: "audio", label: 5, items: ["sfx"] }],
    /audio.*label/,
  ],
  ["an empty group", [{ id: "audio", items: [] }], /audio.*items/],
  [
    "an unknown direction",
    [{ id: "audio", items: ["sfx"], direction: "column" }],
    /audio.*direction/,
  ],
  [
    "an unknown setting",
    [{ id: "audio", items: ["missing"] }],
    /audio.*missing/,
  ],
  [
    "a duplicate setting within a group",
    [{ id: "audio", items: ["sfx", "sfx"] }],
    /audio.*sfx/,
  ],
  [
    "a duplicate setting across groups",
    [
      { id: "audio", items: ["sfx"] },
      { id: "extras", items: ["sfx"] },
    ],
    /extras.*sfx/,
  ],
  [
    "a duplicate group ID",
    [
      { id: "audio", items: ["sfx"] },
      { id: "audio", items: ["darkMode"] },
    ],
    /audio.*id/i,
  ],
])("identifies the layout input for %s", (_name, groups, problem) => {
  expect(() => new SettingsLayout(groups, settings)).toThrow(problem);
});
