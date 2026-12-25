# Settings v1 workplan 3 — Built-in settings and Tailwind styling

Add Music, Reduce motion, Dark mode, and Full screen to `@webdevplayground/settings`. The finished dialog has five built-ins, including the existing Sound effects setting, and continues to support custom toggles. A game can use its Tailwind v4 build to style the dialog or load the package’s scoped CSS. Both modes inherit the game’s typography and share the same palette variables.

Build on [workplan 2](workplan-2.md) and use the internal WDP pilot to exercise the new controls. Keep full demo migration, reader-export changes, and public release in their later milestones. Record setup and integration instructions under `internal/docs/`.

## 1. Extend the settings API

Keep `Settings`, `getValue(id)`, and the `change` payload `{ key, value, previousValue }`. Keep the `settings` map, shared `wdp-settings` key, `persist: false`, custom toggle configuration, and bundled Lucide icon names. Omitted built-ins and explicit `true` include the control. `false` excludes it and makes `getValue(id)` return `undefined`. Configuration objects can override a built-in’s display options while preserving its behavior.

| ID              | Initial value                                                                                                     | Saved value        |
| --------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------ |
| `sfx`           | Existing preference or default `true`                                                                             | Player choice      |
| `music`         | Existing preference or default `true`                                                                             | Player choice      |
| `reducedMotion` | The browser’s motion preference or the player’s choice to reduce motion. A fresh install defaults to the browser. | Player choice only |
| `darkMode`      | Saved choice, configured `defaultValue`, or the system color preference at construction, in that order            | Player choice      |
| `fullscreen`    | Whether the configured target is currently fullscreen                                                             | Browser state only |

Keep the built-in order in the table and append custom settings in map order. IDs and values stay the same in both styling modes. Accept `tailwind: true` to opt into the game’s Tailwind stylesheet. Omission or `false` uses the scoped CSS stylesheet. Accept an optional `fullscreenTarget` element for fullscreen. Validate options before attaching listeners, changing the DOM, or accessing storage.

### State and lifecycle

1. Keep the built-in registry in `settings.js`. Reuse `ToggleSetting` for ordinary boolean preferences, including Music. Give appearance, motion, and fullscreen distinct responsibilities in their own implementations. Add lifecycle hooks only where those settings need browser listeners or cleanup. Keep setting classes internal and update the generated declarations for the public options.
2. Validate each change, then apply the new effective value to the UI and any owned page state before dispatching the existing `change` event. A game can react immediately in its listener. Keep the stored player choice separate from the effective value wherever the browser can override it. Save only player choices for persistable settings. System updates and confirmed browser fullscreen changes can emit `change` without writing storage. Emit once per effective change and keep initialization and restoration quiet.
3. Preserve the existing storage schema and merge behavior for same-origin games. Load and save only supported values for the appropriate settings. Ignore any stored fullscreen value. With `persist: false`, leave storage untouched and retain choices in memory until the instance is destroyed.
4. Keep `SettingsDialog` responsible for rendering control state, availability, status, and the modal lifecycle. Applying an ordinary setting leaves the modal open. The Full screen toggle closes and reopens the dialog around the browser transition. A game can call `close()`, and the player can use Close or native Escape. Remove setting listeners and release their owned DOM changes on `destroy()`. An excluded built-in has no listener or page effect. Keep native initial focus and focus restoration for ordinary opens and closes.

## 2. Implement the remaining built-ins

### Music

- Add `music` as a boolean toggle independent of `sfx`. Apply its stored preference on construction, or use the configured default when there is no saved value.
- Use the existing instance event so the game can stop current music on mute and gate future playback. Keep audio creation, playback, and user-gesture handling in the game. Enabling the setting gives the game permission to play according to its own controls.
- Verify that muting music leaves sound effects usable, that the sound and music values restore independently, and that a game can omit either control.

### Dark mode

- Use the current `prefers-color-scheme` result when there is no saved or configured default. Resolve it at construction for this binary toggle. A saved `false` is an explicit light choice. Changing the control updates the `dark` class on `document.documentElement` and publishes the effective state before notifying listeners. [Media Queries color scheme](https://www.w3.org/TR/mediaqueries-5/#prefers-color-scheme)
- Keep the palette in the game through `--wdp-settings-*` variables and the game’s own theme styles. Keep SVG recoloring game-owned. A game that needs it can start its existing watcher and let the root class change drive recoloring.
- Document one Settings instance as the owner of each page-wide appearance setting. A game with its own theme controller can exclude `darkMode`. On teardown, release changes owned by the package and restore the prior class state when the package still owns it.
- Verify the light and dark system defaults, precedence of a saved value, explicit configuration defaults, reload, notification timing, and cleanup. Verify that excluding the setting leaves the game’s theme alone.

### Reduce motion

- Read `matchMedia("(prefers-reduced-motion: reduce)")` at construction. Let the player opt into reduced motion when the browser has no such preference. The effective value is the browser preference or the player’s choice. When the device requires reduced motion, show the switch as on and unavailable with a short accessible explanation. Keep the control focusable and announce live changes to the device preference. Keep the player’s saved choice so it can take effect again if the device preference changes. [Media Queries reduced motion](https://www.w3.org/TR/mediaqueries-5/#prefers-reduced-motion)
- Subscribe to the `MediaQueryList`’s `change` event. Recompute `getValue("reducedMotion")`, the pressed and available states, and `data-wdp-reduced-motion` on the root element. If the effective value changes, dispatch the Settings `change` event with `key: "reducedMotion"` after updating all three. Keep browser-driven updates out of storage and release the listener and owned root attribute on teardown.
- Treat reduced motion as page-wide. Use `:root[data-wdp-reduced-motion]` for CSS across the dialog, the demo UI, and the game area. Initialize JavaScript-driven motion from `getValue("reducedMotion")` and update it through `change`. The pilot must demonstrate reduced motion in both the UI and the game, including for motion already running when the preference changes.
- Verify both browser defaults, opting in while the browser is off, and live changes in both directions. Verify that a browser override preserves a saved `false`, an already-enabled player choice avoids a redundant event, and cleanup releases the package’s page effect.

### Full screen

- Read fullscreen state from `document.fullscreenElement` for the configured target. Keep it out of `PreferencesStore`, including initialization. Support label, icon, and status overrides. Report a configuration error for a fullscreen `defaultValue`, since its initial state comes from the browser.
- Default the target to `document.documentElement`. If a game supplies a target, verify it is a connected container in the same document that can contain the dialog. Mount inside that target, or `body` when the target is the document element or when fullscreen is excluded. Document that an opener for a custom target belongs inside the game container so it remains reachable in fullscreen.
- Enable the Full screen toggle when the target supports `requestFullscreen()`, the document supports `exitFullscreen()`, and `document.fullscreenEnabled` is true. Show an accessible reason when fullscreen is unavailable or another element owns fullscreen.
- Keep the control in Settings. Close the dialog synchronously from the toggle activation, make the native fullscreen request, and reopen after it settles. This places the reopened modal above the fullscreen target in the browser’s top layer. Restore focus to Full screen so players can continue from the same control. [Fullscreen Standard](https://fullscreen.spec.whatwg.org/) · [Open issue on fullscreen and modal stacking](https://github.com/whatwg/fullscreen/issues/227)
- Guard against overlapping requests. Publish `change` once the browser confirms an actual state change, including exit through browser controls.
- Reopen Settings and announce a denied request without a successful change event. If the game explicitly calls `close()` or `destroy()` while the request is pending, leave the dialog closed. External fullscreen changes update the toggle without opening or closing the dialog.

## 3. Add Tailwind styling

1. Keep one dialog markup and use complete, literal utility class names. With `tailwind: true`, let the game’s existing Tailwind compiler generate those utilities. With the default `tailwind: false`, ship the dialog’s utility subset as scoped rules in `@webdevplayground/settings/style.css`. Use the mode flag to scope fallback rules to the default-mode dialog, including the backdrop. Leave CSS loading to the game and use the flag to select the mode explicitly.
2. Ship `@webdevplayground/settings/tokens.css` with the shared `:root` palette defaults. Include it in both the default CSS build and the Tailwind stylesheet. Both styling modes use the same inherited `--wdp-settings-*` variables. Resolve button background and focus color fallbacks where they are used so overrides on the dialog or its container also apply. Continue inheriting typography from the game.
3. Use the game’s Tailwind dependency and build. Keep Tailwind out of the Settings package manifest and runtime. Verify the utilities against Tailwind v4 Preflight so native modal centering, sizing, borders, inherited fonts, and focus styling work. Preserve scrolling at enlarged text sizes, pressed and disabled states, and the browser’s hidden state for a closed dialog. [Tailwind Preflight](https://tailwindcss.com/docs/preflight)
4. Export `@webdevplayground/settings/tailwind.css` with a package-relative `@source` entry for the built bundle. Show how to activate the game’s `dark:` utilities from the root class. Verify the example with an installed npm tarball. [Tailwind source detection](https://tailwindcss.com/docs/detecting-classes-in-source-files) · [Tailwind dark mode](https://tailwindcss.com/docs/dark-mode)

```css
@import "tailwindcss";
@import "@webdevplayground/settings/tailwind.css";
@custom-variant dark (&:where(.dark, .dark *));
```

Use `new Settings({ trigger, tailwind: true })` in that app. For a plain CSS game, import `@webdevplayground/settings/style.css` and use `new Settings({ trigger })`.

## 4. Add an internal integration fixture

- Extend the internal pilot with a full-settings view and CSS and Tailwind previews. Reuse the existing pilot source and game-owned controls where practical. Keep the linked manifest and browser-ready assets inside the existing demo’s `internal/` directory. Use the WDP Tailwind version for the fixture and keep its build dependency in the fixture.
- Demonstrate per-channel audio preferences with a game-owned playback adapter, a palette change driven by `.dark`, reduced motion across the UI and game, and a fullscreen game container with its own Settings opener. Keep the custom toggle visible in the full-settings view.
- Update sound-only fixtures that rely on control counts, opening focus, or an otherwise empty dialog. Explicitly omit the added built-ins in those fixtures so they keep testing the original cases. Register the full-settings checks in the existing `game-settings-dialog` browser scope.
- Record the build commands, supported built-in IDs, styling imports, and page-level hooks in the package’s internal docs. Rebuild the pilot assets from the linked checkout, then verify the installed tarball in separate plain CSS and Tailwind consumers.

## 5. Verification and handoff

Follow the TDD guidelines in [workplan 1](workplan-1.md) and use the `modern-javascript-patterns`, `wdp-browser-testing`, and `wcag-audit-patterns` skills during implementation. Keep Vitest `it()` cases focused on observable settings behavior, and use Playwright for native dialog behavior and integration. Assert levels of availability, effective values, and event payloads. Keep exact styling values for tests that supply their own theme overrides.

| Area                         | Checks to complete                                                                                                                                                                                                                                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registry and events          | Default order, explicit exclusions, overrides, custom toggle compatibility, accurate `getValue()`, event ordering, and no initial or duplicate events. Assert ordinary changes leave Settings open and emit a validated `change` while the player can keep interacting.                                                       |
| Preferences and page effects | Stable storage key and schema, failed storage, opt-out, saved `false`, distinct audio values, class and attribute application, system motion changes, fullscreen absent from storage, and teardown.                                                                                                                           |
| Fullscreen                   | Exercise entry and exit from the dialog toggle in Chromium, Firefox, and WebKit where supported. Check that the modal reopens and returns focus to Full screen after each transition. Use controlled browser behavior for unavailable, denied, and duplicate requests. Record any platform-specific skips.                    |
| Styling and accessibility    | Compile Tailwind from an installed tarball and check both modes with the shared tokens stylesheet. Verify dialog visibility, keyboard focus, Escape, pointer operation, accessible state and status, game palette and fonts, and narrow layouts with enlarged text. Do a screen-reader spot check when a reader is available. |
| Build and distribution       | Run the package build and `npm test`, rebuild the pilot, and run `make test-browser DEMO=game-settings-dialog`. Install the actual tarball and verify JS, CSS, and TypeScript exports. Confirm the package excludes `internal/` and the existing reader ZIP excludes the pilot.                                               |

The milestone is complete once all five built-ins and a custom toggle work through the same API in both styling modes. The full-settings preview demonstrates the effects, and the existing pilot and reader-download checks pass. Leave changes unstaged. The maintainer handles staging, commits, pushes, and the WDP submodule pin.
