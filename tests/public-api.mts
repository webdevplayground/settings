import { Settings } from "@webdevplayground/settings/lite";
import { Settings as FullSettings } from "@webdevplayground/settings/full";

new Settings();
new Settings({
  settings: {
    sfx: false,
    music: { defaultValue: false, appearance: "icon-only", icon: "volume-2" },
    reducedMotion: { appearance: "checkmark" },
    fullscreen: { label: "Bigger", appearance: "icon-only", icon: "star" },
    hints: {
      type: "toggle",
      label: "Hints",
      defaultValue: true,
      appearance: "icon-only",
      icon: { enabled: "lightbulb", disabled: "lightbulb-off" },
    },
  },
  layout: [
    {
      id: "mixed",
      label: "Quick settings",
      items: ["hints", "music"],
      direction: "row",
    },
  ] as const,
  links: [{ label: "Help", url: "/help", icon: "star" }] as const,
});

new FullSettings({
  settings: {
    hints: {
      type: "toggle",
      label: "Hints",
      defaultValue: true,
      icon: "grid-2x2-plus",
    },
  },
});

// @ts-expect-error Only a built-in setting can use a boolean entry.
new Settings({ settings: { hints: true } });
// @ts-expect-error A custom setting requires a complete toggle configuration.
new Settings({ settings: { hints: { label: "Hints" } } });
// @ts-expect-error Browsers determine fullscreen state.
new Settings({ settings: { fullscreen: { defaultValue: false } } });
// @ts-expect-error Appearance is limited to the supported toggle appearances.
new Settings({ settings: { sfx: { appearance: "slider" } } });
// @ts-expect-error An icon-only built-in requires an icon.
new Settings({ settings: { music: { appearance: "icon-only" } } });
// @ts-expect-error An icon-only fullscreen setting requires an icon.
new Settings({ settings: { fullscreen: { appearance: "icon-only" } } });
new Settings({
  settings: {
    // @ts-expect-error An icon-only custom setting requires an icon.
    hints: {
      type: "toggle",
      label: "Hints",
      defaultValue: true,
      appearance: "icon-only",
    },
  },
});
// @ts-expect-error Only built-in and configured custom setting IDs can be grouped.
new Settings({ layout: [{ id: "audio", items: ["missing"] }] });
// @ts-expect-error Group labels must be strings.
new Settings({ layout: [{ id: "audio", label: 5, items: ["music"] }] });
// @ts-expect-error A link requires a URL.
new Settings({ links: [{ label: "Help" }] });
