import { Settings } from "@webdevplayground/settings/lite";
import { Settings as FullSettings } from "@webdevplayground/settings/full";

new Settings();
new Settings({
  settings: {
    sfx: false,
    music: { defaultValue: false },
    fullscreen: { label: "Bigger" },
    hints: { type: "toggle", label: "Hints", defaultValue: true, icon: "star" },
  },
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
