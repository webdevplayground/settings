# Settings sound pilot

From the WDP checkout root, build the package and its linked consumer.

```sh
npm --prefix packages/settings ci
npm --prefix packages/settings run build
npm --prefix demos/game-settings-dialog/internal/sound-pilot ci
npm --prefix demos/game-settings-dialog/internal/sound-pilot run build
make test-browser DEMO=game-settings-dialog
```

Open `/demos/game-settings-dialog/internal/sound-pilot/` in the WDP source preview. The browser bundle lives with the pilot under `internal/`, where the demo exporter excludes it from reader downloads. Rebuild the pilot whenever its linked package or pilot source changes.

## Toggle options

Pass your configuration in the `settings` option. Omitted built-ins use their defaults. Set `sfx: false` to omit the sound effects control or use an object to override its defaults. Give a custom toggle `type: "toggle"`, a `label`, and a boolean `defaultValue`. Read its current value with `getValue(id)`.

The bundled Lucide names are `lightbulb`, `lightbulb-off`, and `volume-2`. Use one name for both states or supply an object with `enabled` and `disabled` names. `enabledText` and `disabledText` supply optional status announcements after changes. The label stays the same across states.

Register extra names with the `icons` option. Each entry can use an imported Lucide icon or a function that loads the icon as needed. For example, `sparkles.js` below is a game module that re-exports Lucide's `Sparkles` as its default export.

```js
import { Settings } from "@webdevplayground/settings";
import { Star } from "lucide";

const settings = new Settings({
    icons: {
        star: Star,
        sparkles: () => import("./sparkles.js").then(({ default: icon }) => icon),
    },
    settings: {
        bonus: {
            type: "toggle",
            label: "Bonus effects",
            defaultValue: true,
            icon: { enabled: "sparkles", disabled: "star" },
        },
    },
});
```

Settings calls a loader the first time the instance needs that icon and caches the result. A rejected load leaves the toggle available through its label and state. Lucide's license accompanies the bundled icons in `LICENSE.lucide`.

The default `wdp-settings` key shares preferences across same-origin games. A different `storageKey` isolates this instance from those games. Set `persist: false` to keep settings in memory until the page is reloaded.

## Match the game’s theme

Set the CSS custom properties on `:root`, `body`, or `.wdp-settings-dialog`. The dialog is mounted under `body`, so properties set on a game container below `body` can be applied directly to the dialog selector. Change the values with the game's theme selector to update the dialog while it is open.

The dialog and its buttons inherit the game's font family, size, and line height from `body`. The dialog title follows the game's heading styles.

```css
:root {
    --wdp-settings-background: #172b45;
    --wdp-settings-text-color: #f6f8ff;
    --wdp-settings-border-color: #849cbd;
    --wdp-settings-button-background: #213b5b;
    --wdp-settings-accent-color: #285d96;
    --wdp-settings-accent-text-color: #fff;
    --wdp-settings-focus-color: #a9d5ff;
    --wdp-settings-backdrop: rgb(12 23 39 / 70%);
}
```
