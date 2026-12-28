# Settings pilots

From the WDP checkout root, build the package and its linked consumer.

```sh
npm --prefix packages/settings ci
npm --prefix packages/settings run build
npm --prefix demos/game-settings-dialog/internal/sound-pilot ci
npm --prefix demos/game-settings-dialog/internal/sound-pilot run build
make test-browser DEMO=game-settings-dialog
```

Open a pilot in the WDP source preview. Rebuild the browser assets whenever its linked package or pilot source changes.

- [Sound effects and automatic hints](/demos/game-settings-dialog/internal/sound-pilot/)
- [Full settings with scoped CSS](/demos/game-settings-dialog/internal/sound-pilot/full.html)
- [Full settings with Tailwind](/demos/game-settings-dialog/internal/sound-pilot/full.html?tailwind)
- [Mixed layout with scoped CSS](/demos/game-settings-dialog/internal/sound-pilot/full.html?mixed)
- [Mixed layout with Tailwind](/demos/game-settings-dialog/internal/sound-pilot/full.html?mixed&tailwind)

The default full views show the five built-ins followed by the custom automatic hints toggle. The mixed views put hints and sound effects in an icon row with additional settings and links alongside it on wide screens. The Sound effects button uses the existing sound sample. The Music preview uses simulated playback controlled by the game so you can try muting a playing preview and see the two preferences persist independently.

## Toggle options

Pass your configuration in the `settings` option. Omitted built-ins use their defaults. Set `sfx: false` to omit the sound effects control or use an object to override its defaults. Give a custom toggle `type: "toggle"`, a `label`, and a boolean `defaultValue`. Read its current value with `getValue(id)`.

| ID              | Behavior                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `sfx`           | Allows game sound effects, on by default.                                                                                           |
| `music`         | Allows game music, on by default.                                                                                                   |
| `reducedMotion` | Reduces motion if the player chooses it or the device requests it. The choice remains available when the device preference changes. |
| `darkMode`      | Applies the `dark` class to the root element. Uses the browser color scheme at launch when there is no saved or configured choice.  |
| `fullscreen`    | Reflects native fullscreen for the configured target. Fullscreen is browser state and has no configurable default.                  |

Set `enabledText` and `disabledText` for game-specific announcements after a toggle changes. Listen for `change` on the Settings instance to react as soon as it applies the new value. An event includes `key`, `value`, and `previousValue` in `detail`. Use `getValue(id)` when initializing the game, then use the event to stop currently playing audio or gate future playback on the matching channel. The game starts any playback with its own controls.

Choose `/lite` or `/full` when importing Settings. The lite entry point bundles five approved Lucide icons for a smaller download. It accepts `lightbulb`, `lightbulb-off`, `sparkles`, `star`, and `volume-2`.

```js
import { Settings } from "@webdevplayground/settings/lite";

const settings = new Settings({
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

For any icon in the bundled version of the [Lucide catalog](https://lucide.dev/icons/), import the full build instead.

```js
import { Settings } from "@webdevplayground/settings/full";
```

Both imports use the same options and stylesheets. Set one icon name for both states or supply an object with `enabled` and `disabled` names. The dialog prepares both icons when it is created and reuses them when the setting changes. The accessible label stays the same across states.

Lucide's license accompanies the bundled icons in `LICENSE.lucide`.

The default `wdp-settings` key shares player preferences across same-origin games. A different `storageKey` isolates this instance from those games. Set `persist: false` to keep player choices in memory until the instance is destroyed.

## Arrange settings and links

Use the `appearance` option on any toggle. The default `"text"` shows a label and an On/Off badge. Use `"checkmark"` for a visible label with a check indicator or `"icon-only"` to show just the icon. An icon-only toggle requires a supported icon or an enabled/disabled icon pair. The configured label and `aria-pressed` expose the toggle's name and state to assistive technology. Use distinct icons or style a single icon with `[aria-pressed]` to show state visually.

```js
const settings = new Settings({
  trigger,
  settings: {
    autoHints: {
      type: "toggle",
      label: "Automatic hints",
      defaultValue: true,
      appearance: "icon-only",
      icon: { enabled: "lightbulb", disabled: "lightbulb-off" },
    },
    sfx: { appearance: "icon-only", icon: "volume-2" },
    reducedMotion: { appearance: "checkmark" },
  },
  layout: [
    {
      id: "quick",
      label: "Quick controls",
      items: ["autoHints", "sfx"],
      direction: "row",
    },
  ],
  links: [
    { label: "How to play", url: "./guide.html", icon: "star" },
    { label: "Credits", url: "./guide.html#credits" },
  ],
});
```

Groups and the settings inside them follow the order you supply. Use a unique ID for each group and assign a setting once. Groups stack by default. A row wraps when the controls run out of room. Disabled built-ins are skipped, groups with no remaining controls disappear, and unlisted settings follow the groups in their default order.

An optional nonempty `label` names the group for assistive technology and displays text before its controls. On a row, the label sits beside the controls when space allows. The controls can wrap below it. In a stack, the label sits above the controls.

Links accept HTTP and HTTPS destinations, including relative URLs resolved against the document's base URL. The package validates the URL and optional Lucide name, and renders the label as text. The accessible description announces that each link opens in a new tab. The native link opens without access to the game through `window.opener`, and the dialog stays open in the game tab. Only toggles have saved values and emit Settings change events.

### Style the layout

Use the same CSS hooks with plain CSS or Tailwind.

- `.wdp-settings-dialog` scopes overrides to the dialog. Set `--wdp-settings-dialog-width` to change its preferred width from the default `25rem`.
- `.wdp-settings-content` contains `.wdp-settings-controls` and, when provided, `.wdp-settings-links`. Use the content wrapper to arrange the two containers.
- `.wdp-settings-group` exposes its configured ID through `data-wdp-settings-group` and its row or stack mode through `data-wdp-settings-direction`.
- Labeled groups expose `.wdp-settings-group-label` for the label and `.wdp-settings-group-items` for the controls container.
- `.wdp-settings-item` exposes the setting's ID through `data-wdp-setting` and its resolved appearance through `data-wdp-settings-appearance`. It contains the toggle and any availability reason.
- `.wdp-settings-toggle`, `.wdp-settings-link`, `.wdp-settings-label`, `.wdp-settings-icon`, `.wdp-settings-state`, and `.wdp-settings-reason` target the controls and their parts. Use `aria-pressed` and `aria-disabled` on toggles for state styling.

The mixed pilot adds a class to its game container, which contains the dialog through the `fullscreenTarget` option. Its overrides are loaded after the package styling. The settings and links appear in that order in the DOM and stack on small screens.

```css
.mixed-settings .wdp-settings-dialog {
  --wdp-settings-dialog-width: 42rem;
}

@media (min-width: 44rem) {
  .mixed-settings .wdp-settings-dialog[open] .wdp-settings-content {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
}
```

## Match the game’s theme

For a plain CSS game, import `@webdevplayground/settings/style.css` and use `new Settings({ trigger })`.

For a Tailwind v4 game, set `tailwind: true` on `Settings` and import the package's Tailwind stylesheet.

```css
@import "tailwindcss";
@import "@webdevplayground/settings/tailwind.css";
@custom-variant dark (&:where(.dark, .dark *));
```

Tailwind scans your game files automatically. The Settings import includes the shared tokens and tells Tailwind where to find the package's classes. Keep the `@custom-variant` if the game uses `dark:` utilities with the root class. Games using SVG recoloring can start their own watcher for the class change.

The dialog and buttons inherit typography, and the dialog title follows the game's heading styles. The package sets palette defaults on `:root`. Put your own `:root` declarations after the package stylesheet, or set the same variables on `body`, the dialog, or the game container when it is your `fullscreenTarget`. A game theme selector can update the variables while the dialog is open.

Buttons use the dialog background by default, and focus outlines use the accent color. Set `--wdp-settings-button-background` or `--wdp-settings-focus-color` to override either fallback.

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

## Apply page-wide settings

Use one Settings instance as the owner of dark mode and reduced motion on a page. Call `destroy()` to remove its listeners and release the root class and attribute it owns. Set `darkMode: false` if the page manages the root `dark` class elsewhere.

If the device changes its motion preference while the dialog is open, Settings announces the change. The control stays focusable while the device requires reduced motion.

Use `:root[data-wdp-reduced-motion]` to adjust styles across the game UI and play area. Initialize JavaScript motion from the effective setting, and listen for ongoing changes from either the player or their device. For example, `setGameMotion(enabled)` can start or cancel the game's animation frame loop.

```js
setGameMotion(!settings.getValue("reducedMotion"));
settings.addEventListener("change", ({ detail }) => {
  if (detail.key === "reducedMotion") setGameMotion(!detail.value);
});
```

## Use fullscreen

The target defaults to the root element. For a custom `fullscreenTarget`, provide a connected container and put the Settings opener inside it so players can reach the opener in fullscreen. The dialog mounts inside that container.

Use the Full screen toggle in Settings to enter and exit. The dialog briefly closes while the browser switches modes, then reopens with focus on Full screen. If the browser denies the request, the reopened dialog reports the failure. The toggle stays focusable and explains when fullscreen is unavailable. Browser-initiated changes also update the toggle and emit the Settings `change` event.
