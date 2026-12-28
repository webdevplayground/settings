import { expect, it } from "vitest";
import { resolveSettings } from "../src/settings.js";

it("includes the built-ins in order and appends custom settings", () => {
  const settings = resolveSettings({
    hints: { type: "toggle", label: "Hints", defaultValue: false },
  });

  expect(settings.map(({ id }) => id)).toEqual([
    "sfx",
    "music",
    "reducedMotion",
    "darkMode",
    "fullscreen",
    "hints",
  ]);
  expect(settings.find(({ id }) => id === "music").defaultValue).toBe(true);
});

it("includes explicitly enabled built-ins with their defaults", () => {
  const settings = resolveSettings({ sfx: true });
  expect(settings.find(({ id }) => id === "sfx").defaultValue).toBe(true);
});

it("omits disabled built-ins and toggles a custom setting from its configured default", () => {
  const settings = resolveSettings({
    sfx: false,
    music: false,
    reducedMotion: false,
    darkMode: false,
    fullscreen: false,
    hints: { type: "toggle", label: "Hints", defaultValue: false },
  });

  expect(settings.map(({ id }) => id)).toEqual(["hints"]);
  const hints = settings.find(({ id }) => id === "hints");
  expect(hints.defaultValue).toBe(false);
  expect(hints.nextValue(hints.defaultValue)).toBe(true);
});

it("applies a built-in override independently of other settings", () => {
  const settings = resolveSettings({ music: { defaultValue: false } });
  expect(settings.find(({ id }) => id === "music").defaultValue).toBe(false);
  expect(settings.find(({ id }) => id === "sfx").defaultValue).toBe(true);
});

it("rejects a fullscreen default because fullscreen comes from the browser", () => {
  expect(() =>
    resolveSettings({ fullscreen: { defaultValue: false } }),
  ).toThrow(/fullscreen.*defaultValue/);
});

const toggle = { type: "toggle", label: "Custom", defaultValue: true };

it("uses text appearance by default and resolves icon-only and checkmark overrides", () => {
  const settings = resolveSettings({
    music: { appearance: "icon-only", icon: "volume-2" },
    reducedMotion: { appearance: "checkmark" },
  });
  const appearances = settings.map(
    ({ configuration }) => configuration.appearance,
  );

  expect(appearances).toEqual([
    "text",
    "icon-only",
    "checkmark",
    "text",
    "text",
  ]);
});

it("accepts a pair of approved icon names", () => {
  const icon = { enabled: "lightbulb", disabled: "lightbulb-off" };
  const settings = resolveSettings({ custom: { ...toggle, icon } });

  expect(settings.find(({ id }) => id === "custom").configuration.icon).toEqual(
    icon,
  );
});

it.each([
  ["an invalid entry", true, /custom.*type/],
  ["an unknown type", { ...toggle, type: "range" }, /custom.*type/],
  ["a blank label", { ...toggle, label: "" }, /custom.*label/],
  [
    "a nonboolean default",
    { ...toggle, defaultValue: "on" },
    /custom.*defaultValue/,
  ],
  ["an unknown icon", { ...toggle, icon: "missing" }, /custom.*icon/],
  [
    "an unknown appearance",
    { ...toggle, appearance: "slider" },
    /custom.*appearance/,
  ],
  [
    "icon-only without an icon",
    { ...toggle, appearance: "icon-only" },
    /custom.*icon/,
  ],
  [
    "a catalog icon outside the approved set",
    { ...toggle, icon: "grid-2x2-plus" },
    /custom.*icon/,
  ],
  [
    "raw SVG data",
    { ...toggle, icon: [["circle", { cx: 12, cy: 12, r: 6 }]] },
    /custom.*icon/,
  ],
])(
  "reports the setting ID and invalid field for %s",
  (_case, custom, problem) => {
    expect(() => resolveSettings({ custom })).toThrow(problem);
  },
);
