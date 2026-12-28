# Settings v1 workplan 5 — Links, toggle appearances, and layouts

Add navigation links, three appearances for toggles, and optional layout groups to `@webdevplayground/settings`. The package supplies usable defaults in both styling modes. Games can arrange and style the controls through documented CSS hooks. Implement these additions before the public README and first npm release.

This step builds on the dialog and styling in [workplan 3](workplan-3.md) and the demo integration in [workplan 4](workplan-4.md). When available, use `tmp/settings-layout-basic.png`, `tmp/settings-layout-2.png`, and `tmp/settings-layout-3.png` in the WDP checkout as references for labeled rows, a compact icon row, and mixed columns. Demonstrate the layouts with WDP styling and the settings the package already supports.

## 1. Define the public contract

The default is the existing list of labeled toggle buttons with On/Off indicators. A game can opt into a different appearance for each setting, group selected settings on a row, and provide links independently.

```js
import { Settings } from "@webdevplayground/settings/full";
import "@webdevplayground/settings/style.css";

const settingsButton = document.querySelector("#open-settings");

const settings = new Settings({
  trigger: settingsButton,
  settings: {
    music: { appearance: "icon-only", icon: "music" },
    sfx: {
      appearance: "icon-only",
      icon: { enabled: "volume-2", disabled: "volume-x" },
    },
    reducedMotion: { appearance: "checkmark" },
  },
  layout: [
    { id: "audio", label: "Sound", items: ["music", "sfx"], direction: "row" },
  ],
  links: [
    { label: "How to play", url: "/how-to-play", icon: "star" },
    { label: "Credits", url: "/credits" },
  ],
});
```

Both public entry points accept these options. The example uses `/full` for icons outside the `/lite` catalog. Keep the vanilla JavaScript source and generate declarations through the existing JSDoc and TypeScript build.

| Option                    | Accepted values and defaults                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `settings[id].appearance` | `"text"` by default, `"checkmark"`, or `"icon-only"`. Available for built-in overrides and custom toggles.            |
| `layout`                  | An ordered array of groups. Each has an `id`, an `items` array of setting IDs, and an optional `direction`.           |
| `layout[group].direction` | `"stack"` by default or `"row"` for a wrapping row.                                                                   |
| `layout[group].label`     | Optional nonempty text displayed before the controls and used as the group's accessible name.                         |
| `links`                   | An ordered array of objects with `label`, `url`, and an optional single Lucide `icon`. Below the settings by default. |

Omitted `layout` and `links` values act as empty arrays. Layout references the settings map, so a game can arrange its controls separately from setting defaults and behavior. Setting IDs, `getValue(id)`, the `change` event detail, and the storage schema stay consistent across all appearances.

## 2. Validate and resolve configuration before constructing the dialog

### Toggle appearance

1. Add the appearance union to `ToggleConfiguration` in `src/toggle-setting.js`. Resolve omitted values to `"text"`. Pass the resolved appearance through the existing built-in and custom setting validation and generated public types.
2. Require a supported icon or supported enabled/disabled icon pair for `"icon-only"`. Built-in settings also require an icon override when they have no default icon. Reuse the current Lucide catalog check so `/lite` rejects an icon that only `/full` provides. Report the setting ID and invalid field.

### Links in `LinkItem`

1. Add an internal `LinkItem` class for a validated link. A static factory on the class validates the `links` array and constructs each entry. Each instance validates its own configuration. Require a plain object with nonempty text for `label` and `url`, and validate any optional icon with the selected Lucide catalog. Identify failures by link index and field.
2. Resolve URLs with the standard URL parser and an explicit base URL passed by `Settings`. Accept destinations that resolve to HTTP or HTTPS, including relative paths on the game site. Reject malformed or unsupported URLs, including `javascript:` and `data:`. Expose the validated label, resolved URL, and optional icon to the dialog. [HTML links](https://html.spec.whatwg.org/multipage/links.html)
3. Keep `LinkItem` independent of the DOM and the setting registry. Test it in Vitest by passing a test base URL.

### Groups in `SettingsLayout`

1. Add an internal `SettingsLayout` class that validates `layout` and resolves the groups and ungrouped settings for rendering. Validate the array and its plain-object entries in the class. Each group needs a unique nonempty ID and a nonempty `items` array. Validate setting IDs and direction, and reject duplicate item references within or across groups. Report the group ID or index and the failing field or setting ID.
2. Resolve against the registered built-in IDs and the valid custom settings. Reject unknown IDs. When a listed built-in is disabled with `false`, omit it from the group. Skip groups with no rendered controls.
3. Provide groups in the order supplied and their items in the listed order. Provide unlisted settings in their existing built-in and custom order. Test validation and the resolved order in Vitest using the registered IDs and resolved settings as inputs.

Add the options to `SettingsOptions` in `src/index.js`. Give the public declarations types for link entries and layout groups. Use the existing Settings generic for custom setting IDs and the existing built-in registry for built-in IDs. After the document availability check, have `Settings` resolve the toggles, create the `LinkItem` instances with `document.baseURI`, and create the `SettingsLayout`. Complete validation before constructing the preference store, mounting the dialog, or subscribing to browser changes. Give `SettingsDialog` the validated objects to render. Retain the existing setting ID map for state updates and fullscreen focus restoration.

## 3. Render the three appearances and expose CSS hooks

### Shared dialog structure

In `src/settings-dialog.js`, add a content wrapper with a settings container and an optional links container. Each setting item wraps its toggle button and availability description. Groups wrap the assigned items. Keep the title, live status, and Close button at the dialog level so a multi-column content layout leaves them in their usual positions.

1. Keep one native toggle button per setting. All appearances use its stable accessible name and `aria-pressed` state. When a setting becomes unavailable, keep the existing focusable `aria-disabled` behavior and connect the explanation through `aria-describedby`. Leave the live status and native Escape and focus handling in place. [WAI toggle button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/)
2. In text appearance, show the visible label and On/Off badge, with the optional icon. In checkmark appearance, show the visible label and an outlined state indicator with a clear check for the enabled state. In icon-only appearance, show only the configured icon and visually hide the label while retaining the accessible name. Games can configure different icons for each state or style a single icon with `[aria-pressed]`. The check indicator is package-owned and does not consume a catalog icon.
3. Reuse the existing icon renderer and pre-rendering for toggle state icons. Render static link icons with the same helper and keep them in their anchor containers. Update each toggle in place when its value or availability changes. This preserves focus and prevents a device-driven change from replacing or reordering controls.
4. Render the resolved groups, then ungrouped settings, then links. Use the resolved order as DOM order so keyboard navigation matches visual grouping. Treat `direction: "row"` as a wrapping arrangement of independently focusable buttons.
5. Render each link as a native anchor with `target="_blank"` and `rel="noopener"`. Set the developer's label as text and give the link an accessible description that explains it opens in a new tab. A configured icon is decorative. Following a link leaves the dialog open in the game tab. Settings values, storage, and `change` events apply to toggles.
6. With every setting excluded, links and Close remain reachable. If there are also no links, Close is the first available control.

### CSS API

Keep existing public appearance tokens and the existing dialog, toggle, icon, state, status, and close classes. Document the following structural and state hooks for both styling modes. Game CSS can use these hooks without knowing the generated HTML IDs, child indexes, or Tailwind utility names.

| Hook                                                                                       | Use                                                                                |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `.wdp-settings-dialog`                                                                     | Scope game CSS and palette or width overrides.                                     |
| `.wdp-settings-content`                                                                    | Arrange the settings and links together, including columns.                        |
| `.wdp-settings-controls`, `.wdp-settings-links`                                            | Style the settings and links containers.                                           |
| `.wdp-settings-group[data-wdp-settings-group]`                                             | Target a group by ID. Use `data-wdp-settings-direction` for its row or stack mode. |
| `.wdp-settings-group-label`, `.wdp-settings-group-items`                                   | Style the text and controls container of a labeled group.                          |
| `.wdp-settings-item[data-wdp-setting]`                                                     | Target a setting by ID and style its button and reason together.                   |
| `[data-wdp-settings-appearance]`                                                           | Read the item's resolved appearance.                                               |
| `.wdp-settings-toggle`, `.wdp-settings-link`                                               | Style the interactive controls.                                                    |
| `.wdp-settings-label`, `.wdp-settings-icon`, `.wdp-settings-state`, `.wdp-settings-reason` | Style the control's parts and availability message.                                |
| `[aria-pressed]`, `[aria-disabled]`                                                        | Style a toggle's actual pressed and unavailable states.                            |

1. In `src/style.css`, extend the scoped plain CSS rules for the new wrappers, layout variants, links, focus, and state indicators. In the Tailwind mode, use literal utility classes and variants in the shared renderer. Compile through the existing `@webdevplayground/settings/tailwind.css` entry point. Both modes share the HTML, hook names, and token defaults.
2. Add `--wdp-settings-dialog-width` to `src/tokens.css`, defaulting to the existing `25rem` width. Apply it within the existing viewport bound in both modes. Use the existing tokens for colors and focus. Let controls and links inherit the game's typography.
3. Use a one-column grid for the content wrapper and let compact rows wrap. Use shrinkable items, adequate touch targets, and visible keyboard focus. Preserve the dialog's ability to stay within the viewport and scroll at narrow widths or enlarged text.
4. Document a game-owned CSS example for a wider, two-column dialog. Put the settings and links containers next to each other at a suitable viewport width and stack them below it. Keep the source order consistent with keyboard order and scope the custom rules to that game.

```css
.game-settings .wdp-settings-dialog {
  --wdp-settings-dialog-width: 42rem;
}

@media (min-width: 44rem) {
  .game-settings .wdp-settings-dialog[open] .wdp-settings-content {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
}
```

Here `.game-settings` is a game-owned class on a container that contains the mounted dialog, such as the game's configured fullscreen target. Load the game overrides after the package's styles.

## 4. Update the internal pilot and examples

- Extend the linked pilot under `demos/game-settings-dialog/internal/sound-pilot/` with a mixed view. Demonstrate an icon row, a labeled checkmark, an ordinary On/Off row, and links with and without icons. Use the pilot's existing styling selectors and a local link destination for tests. Keep the existing default pilot views available as regression coverage.
- Use the mixed view to demonstrate the CSS hooks in both scoped CSS and Tailwind. Show the settings and links as columns at wider sizes and stacked content on smaller screens. Use original WDP visuals and styles. Keep these experiments inside `internal/`, using the existing linked package build.
- Record the option shapes, defaults, security and accessibility behavior of links, CSS hooks, and one mixed layout example in [the pilot documentation](sound-pilot.md). Carry the verified examples into the public README during release preparation.

## 5. Verify behavior and distribution

Use the WDP package maintenance, modern JavaScript, and browser testing skills during implementation. Aim for TDD. Write Vitest descriptions in the `it("rejects links with unsupported URL schemes")` style. Keep cases that protect observable behavior, edge cases, and failures. Reuse existing checks for behavior common to every appearance.

| Check                      | What to verify                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Configuration and types    | Cover default options, unsupported appearances, and icon-only without an icon. Check link text, relative and absolute URLs, rejected schemes, and unsupported icons. Check unknown or repeated group items, disabled built-ins, omitted groups, and the order of grouped and unlisted controls. Update `tests/public-api.mts` with valid built-in overrides, custom IDs in groups, link options, and representative invalid shapes. |
| Links                      | Use a controlled local page in Playwright. Activate a link with the keyboard and check its new browsing context and destination. Check the game dialog stays open and state and change events remain unaffected. Use the same public anchor behavior for links with and without icons.                                                                                                                                              |
| Appearances and live state | Check the default visible label and On/Off badge, the checkmark's visible state change, and an icon-only toggle with an accessible name and distinguishable states. Exercise one state-dependent icon pair. Check that a device-imposed unavailable setting remains focusable with a description. Reuse existing persistence, fullscreen, and event coverage.                                                                       |
| Layout and CSS             | Verify group order, wrapping, tab order, and the game's CSS override moving the links alongside the settings at wide widths. Check narrow layouts at enlarged text, reachable Close, and inherited colors and typography in both styling modes. Confirm links and toggles have visible focus. Do a screen-reader spot check when available.                                                                                         |
| Packed consumer            | Install an actual npm tarball in a clean directory. Check both JavaScript entry points, the CSS entry, TypeScript declarations, and Tailwind compilation from the public stylesheet path. Confirm that the allowed package contents include the built assets and exclude `internal/`.                                                                                                                                               |

Run the package and integration checks from the WDP repository root.

```bash
npm --prefix packages/settings ci
npm --prefix packages/settings run lint
npm --prefix packages/settings run format:check
npm --prefix packages/settings run build
npm --prefix packages/settings test
(cd packages/settings && npm pack --dry-run --json)
npm --prefix demos/game-settings-dialog/internal/sound-pilot ci
npm --prefix demos/game-settings-dialog/internal/sound-pilot run build
make test-browser DEMO=game-settings-dialog
```

The milestone is complete when the default dialog and the mixed pilot both work in scoped CSS and Tailwind, the group and link options work through the packaged API, and existing settings behavior still passes. Record the checks run and any browser or assistive-technology coverage that remains pending. Leave changes unstaged for maintainer review.
