# Settings v1 workplan 2 — Sound, custom toggles, and demo integration

Build the first usable version of `@webdevplayground/settings`. A game can supply a Settings button, use the sound-effects control, add a custom toggle, read initial preferences, and react to changes through events. Prove that workflow in a small browser page inside the unpublished WDP settings demo.

Workplan 1 established the ESM, CSS, and TypeScript entry points, the npm allowlist, and Vitest in CI. Use those entry points for the pilot. Keep the other built-ins, Tailwind styling mode, full demo migration, exporter rewrite, and public release in their later milestones. Keep development instructions in internal docs until the first working version is ready for a public README.

## 1. Define the consumer API

Expose `Settings` as a named export and extend the native `EventTarget`. Construct it after the page markup is available, such as from a normal module script. Read the initial value synchronously so a game can set up audio before any user interaction.

```js
import { Settings } from "@webdevplayground/settings/lite";
import "@webdevplayground/settings/style.css";

const trigger = document.querySelector("#open-settings");
if (!(trigger instanceof HTMLButtonElement)) {
  throw new Error("The Settings button is missing.");
}

const settings = new Settings({
  trigger,
  settings: {
    autoHints: {
      type: "toggle",
      label: "Automatic hints",
      defaultValue: true,
      enabledText: "Hints will appear automatically.",
      disabledText: "Use the Hint button to request a hint.",
      icon: {
        enabled: "lightbulb",
        disabled: "lightbulb-off",
      },
    },
  },
});

audio.setSoundEnabled(settings.getValue("sfx") === true);
game.setAutomaticHints(settings.getValue("autoHints") === true);

settings.addEventListener("change", ({ detail }) => {
  if (detail.key === "sfx") {
    audio.setSoundEnabled(detail.value);
  }
  if (detail.key === "autoHints") {
    game.setAutomaticHints(detail.value);
  }
});
```

`audio` and `game` belong to the consumer. An omitted `sfx` entry includes the default sound-effects setting. Use `settings: { sfx: false }` to omit it, or `persist: false` to keep all changes in memory for the lifetime of the instance.

| API                 | Behavior for this milestone                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trigger`           | Optional button element. When supplied, Settings binds its click and maintains its relationship to the dialog. With no trigger, the game uses `open()` and `close()`.                                                                                                                                                                                                                                                                          |
| `settings`          | Optional map of setting IDs to booleans or plain configuration objects. Omitted built-ins and explicit `true` use the default configuration. `false` excludes a built-in. An object at a built-in ID overrides its configuration while keeping its behavior. An object at a new ID declares a custom setting. Render built-ins in their default order and append custom entries in map order. An empty map uses the same defaults as omission. |
| `persist`           | Optional boolean, defaulting to `true`. An explicit `false` bypasses storage entirely.                                                                                                                                                                                                                                                                                                                                                         |
| `storageKey`        | Optional nonempty string. Default to `wdp-settings` so WDP games on the same origin can share preferences. Supply a game-specific key for isolation.                                                                                                                                                                                                                                                                                           |
| `getValue(id)`      | Returns the current value, a boolean for a toggle in this milestone, or `undefined` for an excluded or unknown setting.                                                                                                                                                                                                                                                                                                                        |
| `open()`, `close()` | Open and close the native modal. Repeating either call in the same state leaves it there and produces no duplicate lifecycle event.                                                                                                                                                                                                                                                                                                            |
| `destroy()`         | Close and remove the dialog, detach owned listeners, and release the trigger relationship. Repeating it is safe. Saved preferences remain available on the next construction.                                                                                                                                                                                                                                                                  |

For this milestone, `sfx` is the only built-in and `toggle` is the only custom type. Register the other built-ins and add new control types when their milestones arrive. A new ID needs a `type: "toggle"` configuration, a nonempty `label`, and a boolean `defaultValue`. Optional `enabledText` and `disabledText` supply live status messages. Optional `icon` is a name or an `{ enabled, disabled }` pair of names. Document the supported icon names in internal docs and include `lightbulb` and `lightbulb-off` for the pilot. Built-in toggle overrides can omit `type`, `label`, and `defaultValue` to inherit them. Validate the map and entries before touching storage or the DOM. Report the setting ID and invalid field for unsupported types, unknown IDs with boolean values, and invalid configurations.

Dispatch `change` once per effective toggle change with `{ key, value, previousValue }`. Use the setting ID as `key`. Apply the new value to the instance and the toggle before dispatch, and attempt any enabled persistence first. A storage failure still yields the event with the new in-memory value. Emit no `change` during construction or restoration. Dispatch `open` and `close` once for the actual modal transitions, including a browser-initiated Escape dismissal. Use JSDoc types that let a TypeScript consumer use the same example through the generated declarations.

## 2. Build the toggle settings and their storage

1. Use the `modern-javascript-patterns` skill. Export `Settings` from `src/index.js` and keep `Setting`, `ToggleSetting`, and the registry internal. The setting contract includes an ID, configuration, and next-value behavior. Report a missing required implementation with the setting ID. Add lifecycle hooks when a future built-in needs them.
2. Let `Settings` resolve the settings map, own the effective values, and coordinate rendering, persistence, and events. Model `sfx` as a built-in toggle with a `true` default. Use the same toggle behavior for custom entries. Apply configuration defaults when there is no valid saved value. Keep browser storage and DOM operations in their respective classes.
3. Add `PreferencesStore` for enabled, persistable preferences. Store the schema version inside the stable `wdp-settings` record, for example `{ "version": 1, "values": { "sfx": false } }`. Accept only booleans when loading the toggles this instance exposes. Use defaults for absent data, invalid JSON, an unsupported schema, or a wrong value type. When saving, merge only the changed value into the latest valid record so different instances using the same key preserve one another’s other values. Custom IDs share that namespace. Use game-specific IDs or a custom `storageKey` when those preferences should be independent.
4. Access `localStorage` only when persistence is enabled. Handle errors from obtaining the storage object, reading it, or writing it. Keep the current choice and dispatch events even when storage is unavailable. With `persist: false`, bypass both reads and writes, including reading the `localStorage` property itself. A new instance in that mode starts at its defaults.
5. Validate options before touching storage or the DOM. Keep UI changes immediate and save only effective preference changes. Avoid writing defaults during construction.

## 3. Implement the accessible native dialog

1. Give `SettingsDialog` responsibility for DOM construction, rendering, opener binding, and modal lifecycle. Mount one `<dialog>` per instance under the document body. Use `showModal()` and native close handling. Give the dialog a visible heading referenced by `aria-labelledby`, and use unique IDs for its heading and the trigger’s `aria-controls` relationship.
2. Use a native toggle button with a stable accessible name from `label` and expose the current boolean through `aria-pressed`. Use `enabledText` or `disabledText` only as an optional follow-up in a polite `role="status"` region when the player changes the setting. Leave it quiet on initialization and restoration. Render icons as decorative, including when the icon changes with the state. Keep icon selection limited to the known names and retain any required third-party licensing notices with the package.
3. Place initial focus on the first setting or the Close button if the dialog has no settings. Keep a visible Close button with native keyboard activation. Let `showModal()` handle Escape and use the dialog’s native `close` event to reconcile native and programmatic dismissal. Restore focus to the opener or previously focused element if available. Keep repeated opens and closes harmless. On `destroy()`, detach listeners, return focus if open, and release the trigger attributes owned by the instance.
4. Extend the existing prebuilt stylesheet with scoped styles for the panel, backdrop, controls, and visible focus indicators. Verify narrow layouts and enlarged text. Use the `wcag-audit-patterns` skill for keyboard, focus, accessible name, and toggle-state checks. [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [WAI toggle button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) · [WAI status role](https://www.w3.org/TR/wai-aria-1.2/#status)

## 4. Prove the integration in WDP

1. Create a private npm consumer under `demos/game-settings-dialog/internal/sound-pilot/`. Its manifest uses `"@webdevplayground/settings": "file:../../../../packages/settings"`. Build Settings first, then link the pilot and bundle its JavaScript and CSS using the same esbuild approach as the existing demo. Include the pilot’s manifest, lockfile, and small browser-ready bundle in the WDP changes so the scoped browser suite works from a fresh checkout.
2. Give the pilot a Settings button, a sound sample the player starts on click, and one custom toggle with a visible effect on the pilot. Use `getValue("sfx")` for initial audio behavior. Confirm that a persisted mute suppresses new playback on reload and that muting stops an active sample. If audio initialization is asynchronous, check the preference again before starting playback. Keep the audio adapter in the pilot so Settings stays independent of browser audio APIs. Exercise both icon forms and the custom toggle’s optional status messages in the pilot or its focused tests.
3. Load the pilot from the WDP source preview under `/demos/game-settings-dialog/internal/sound-pilot/`. Keep using the existing demo root and its manifest for current reader downloads. The exporter already removes the demo’s `internal/` directory, which keeps the pilot and its local package link out of the ZIP.
4. Test the linked checkout for the editing workflow. Repeat the package import and type smoke test by installing an actual tarball in a separate consumer, using the same named JavaScript import and CSS subpath. This catches broken exports and declarations that a linked workspace could mask.

## 5. Test and verify the milestone

Follow the TDD guidelines from [workplan 1](workplan-1.md). Write failing tests around the public contract, confirm the failures, then implement and refactor. Use Vitest test names like `it("restores a saved mute preference")`. Keep deterministic setting and storage checks in Vitest and use WDP’s existing Playwright suite for browser-only behavior. Cover distinct happy paths, edge cases, and failures. Assert events, states, and observable behavior. Keep labels and layout details flexible where they can change without affecting the contract.

| Area                      | Verification                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Settings map and defaults | Check that `sfx` is included by default and with `true`, can be configured, and is omitted with `false`. Exercise a valid custom toggle and invalid configurations. Confirm initial values are readable before the dialog opens.                                                                                                                                                                                                                 |
| Changes and event timing  | Toggle the built-in and custom settings and check that pressed state, `getValue()`, and the event payload agree when each listener runs. Verify one event per toggle and no initial event. Confirm the game’s audio response in the pilot.                                                                                                                                                                                                       |
| Persistence               | Exercise saved `false`, malformed data, blocked reads, and failed writes. Verify persistence on reload, preserving shared values across instances with different settings maps, isolation with another key, and zero storage access with `persist: false`.                                                                                                                                                                                       |
| Native browser behavior   | Use the `wdp-browser-testing` skill and the existing WDP Playwright scope for focused pilot coverage. Verify keyboard opening, focus placement, background isolation, Close and native Escape, focus restoration, and cleanup. Check a stable accessible name, pressed state, optional live status updates, and decorative icons. Check narrow and enlarged layouts and use `screen-reader-testing` for a spot check when a reader is available. |
| Published shape           | Build, run the pack check, then install the actual tarball in a clean consumer. Confirm JavaScript, CSS, and TypeScript resolution and that npm continues to exclude `internal/`.                                                                                                                                                                                                                                                                |

Run the package and pilot checks from the WDP root after implementation.

```sh
npm --prefix packages/settings ci
npm --prefix packages/settings run build
npm --prefix packages/settings test
npm --prefix demos/game-settings-dialog/internal/sound-pilot ci
npm --prefix demos/game-settings-dialog/internal/sound-pilot run build
make test-browser DEMO=game-settings-dialog
```

## Completion and Git handoff

- The linked pilot can open Settings, change the sound and custom toggles, and reflect their values in the game. Storage honors the shared key, isolated keys, and opt-out.
- The package build and Vitest checks pass, the WDP browser scope covers the native dialog behavior, and the tarball installs and resolves in a clean consumer.
- The existing demo and its reader export still use their current workflow. The pilot stays in the source preview.
- Leave all changes unstaged. The maintainer handles staging, commits, pushes, and the WDP submodule pin.
