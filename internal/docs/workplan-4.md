# Settings v1 workplan 4 — Demo migration and reader exports

This workplan records the initial migration. The current demo pins registry versions directly, with a persistent Verdaccio service for prereleases and a separate disposable release rehearsal. Follow the [WDP demo packaging guide](../../../../docs/demos.md#package-development-and-demo-pins) for current commands.

Migrate `demos/game-settings-dialog/` from the private `@wdp/settings` library to `@webdevplayground/settings`. The WDP checkout will build from the local Settings submodule. The reader download will build against the corresponding public npm release and keep the existing one-command installation. The demo will ship a local `recoloring.js` alongside its browser-ready assets. Using `@webdevplayground/svg-recoloring` as an npm package is reserved for the next game demo.

This step builds on [workplan 3](workplan-3.md). The internal pilot remains available for package integration tests, including Tailwind and the full icon catalog. Rehearse the package release and reader install privately in Verdaccio. Public npm publication remains a separate release step.

## 1. Migrate the Settings demo

### Development dependency and build

1. In `demos/game-settings-dialog/package.json`, replace `@wdp/settings` with `"@webdevplayground/settings": "file:../../packages/settings"`. Keep the demo’s Lucide dependency if it still supplies the opener icon.
2. Build the submodule before the demo so its public exports exist. Regenerate the demo’s development lockfile with npm after changing its manifest. Verify a clean `npm ci` in the demo with the local package built.
3. Import `Settings` from `@webdevplayground/settings/lite` and import `@webdevplayground/settings/style.css`. The lite catalog covers the built-ins, and the demo already has its own CSS. Keep the existing esbuild workflow and browser asset paths. Rebuild `assets/demo.js` and `assets/demo.css` from source.
4. Refresh the demo’s third-party notices for the MIT-licensed Settings code, Lucide code and icons, and the standalone SVG recoloring script. Include the applicable license texts with the browser-ready demo. Keep the demo’s own license and artwork attribution.

Use the following build sequence from the repository root.

```bash
npm ci --prefix packages/settings
npm run build --prefix packages/settings
npm ci --prefix demos/game-settings-dialog
npm run build --prefix demos/game-settings-dialog
```

### Local SVG recoloring script

1. Add `game-settings-dialog` to the targets in `demos/packages/svg-recoloring/internal/build.mjs`. Generate `demos/game-settings-dialog/recoloring.js` from the shared implementation, using the same standalone script as the existing recoloring and Mahjong demos. Track the generated file so it ships in the demo ZIP and is ready to serve from a checkout.
2. Load `./recoloring.js` from `index.html` as a deferred classic script. Keep the owl image template and Settings instance in `demo.js` and the palette tokens in the demo’s CSS. The script observes root class and style changes, so it picks up the owl image and the initial or changed theme from Settings. Verify the face and feathers both recolor from the demo’s own tokens.
3. Document how maintainers regenerate the script with `npm run build --prefix demos/packages/svg-recoloring` after installing the generator’s dependencies. The demo’s normal npm build uses the included script as a separate asset.

### Demo integration

1. Initialize `Settings` from the module after the markup is ready. Pass the existing opener as `trigger` and the connected `#playground` container as `fullscreenTarget`. Let Settings handle the opener, dialog markup, and accessibility attributes. Remove the legacy click handler and the code that reads the public `settings.dialog` property to wire the opener.
2. Use `getValue(id)` to render the initial readout and check the current values. Replace the legacy properties with `sfx`, `music`, `reducedMotion`, `darkMode`, and `fullscreen`. Subscribe to the instance’s `change` event and use its `key` and `value` to update the relevant demo behavior. Ordinary changes take effect while the dialog remains open.
3. Keep the audio behavior in `demo.js`. Gate each sample on its own setting, check the current value again after an asynchronous audio start, and stop an active sample when its setting is turned off. Render the readout from Settings even when audio is unsupported or blocked. Keep the existing sample controls and status messages.
4. Use the shared `wdp-settings` key through the package default. The demo is unpublished, so drop the old demo-specific key from the integration and skip migration of old local preview values. Keep the existing Settings behavior for blocked storage. Fullscreen follows the browser’s actual state and is never persisted.
5. Replace the legacy theme selector with `:root.dark`. Set the `--wdp-settings-*` overrides on `#playground` and map them to the demo’s light and dark palette. The dialog inherits the palette and typography from its container. Apply `:root[data-wdp-reduced-motion]` to the owl animation and any other demo motion. Verify that a player choice stops the owl and that a live device preference change updates both the owl and the readout.
6. Use the built-in fullscreen toggle. Verify the package closes and reopens the dialog around native entry and exit, that the readout follows an external browser exit, and that rejection returns the player to a usable dialog. Unsupported browsers should follow the package’s capability check.

## 2. Translate local public dependencies for the reader download

### Export configuration

Add an opt-in source file at `demos/game-settings-dialog/internal/export-dependencies.json`. Use a `registryVersions` object keyed by the package names being exported. For this demo, the sole key is `@webdevplayground/settings` and the value is the exact npm release version. Keep this configuration out of the reader download and the deployed site with the rest of `internal/`. Use synthetic versions in fixtures until the real release is known.

An explicit pin lets local development follow the submodule while the reader gets a known release. Keep the pin and the package version aligned at cutover. Check the release against a clean registry install before deploying the demo.

### Staging and validation

1. Extend `utils/demo-packages.php` to read the source configuration and calculate replacements for the demo’s manifest. Check `dependencies`, `devDependencies`, `optionalDependencies`, and `peerDependencies` so the same local reference cannot survive in another section. Preserve already-registry dependencies, unrelated fields, and the existing private package graph.
2. Validate that each mapping names an actual local `@webdevplayground/` dependency and specifies an exact release version. Resolve the dependency relative to its source manifest and verify it points to a package directory under the top-level `packages/` directory. Read that package’s manifest to confirm its name and version. Fail with the demo, dependency, and reason for malformed configuration, unmapped local public references, missing directories, paths outside the package root, tarball paths, or metadata mismatches. If a bundled private package has a local public dependency, fail with a diagnostic until the exporter supports rewriting that package’s manifest too.
3. Pass the top-level package root from `utils/build-demo.sh` and expose it to the PHP service via a read-only bind mount in `compose.yaml`. Keep demos without public dependency mappings exportable without initializing the Settings submodule. Keep PHP and Bash responsible for export. Registry installation and npm builds belong to the reader or release verification.
4. Write the translated manifest to the staged demo directory before creating the reader ZIP and the two deployment ZIPs. Use a staged file replacement that cannot follow a manifest symlink back into the checkout. Remove the staged `package-lock.json` when its manifest is rewritten because the development lock describes the local link. Preserve source manifests and lockfiles byte-for-byte. Preserve staged lockfiles for unchanged manifests, including those of bundled private packages. The reader’s first `npm install` resolves dependencies for the exported layout and generates its lockfile.
5. Keep collecting and copying private `@wdp/` packages using the existing graph and workspace behavior. The migrated Settings demo uses the single-directory layout because it has no bundled private npm dependencies. Include its local `recoloring.js` as an ordinary demo file.
6. Finish validation before replacing output archives or the installed test demo. Preserve the current separation between the reader ZIP and the live/test Matomo and resource bar injection. Both deployment ZIPs must embed the same reader ZIP.

### Reader workflow

The extracted ZIP will contain `game-settings-dialog/` with the demo manifest, README, source, built assets, local recoloring script, and license notices. The demo manifest will reference an exact registry version of `@webdevplayground/settings`.

Run these commands from the extracted `game-settings-dialog/` directory.

```bash
npm install
npm run build
```

Serve `game-settings-dialog/` through a local HTTP server to use the rebuilt demo. The included assets also let the reader open the demo through that server before installing dependencies.

## 3. Rehearse the package release and reader install in Verdaccio

The rehearsal verifies that the package can be published and that the exported demo can resolve, install, and build against the version in its manifest. The existing demo-testing service remains responsible for previewing the deployed page, resource bar, and Matomo integration.

### Registry and package publish

1. Add a pinned Verdaccio service under an opt-in Compose profile. Keep it on the Docker network and give each rehearsal fresh registry storage so the same package version can be tested again. Wait for the registry to be ready before publishing.
2. Configure Verdaccio to serve `@webdevplayground/*` from its own storage without a public npm fallback. Use temporary npm configuration to route that scope to Verdaccio. Other dependencies can resolve from public npm. Keep rehearsal credentials and registry configuration outside both the package tarball and reader ZIP.
3. Add a reusable package staging script that builds the package with its normal npm commands, runs `npm pack`, and publishes the resulting tarball to the explicit Verdaccio endpoint using test credentials. Use the version already in the package manifest and verify that it matches the demo's export pin. Keep source manifests, lockfiles, Git history, and tags intact. Fresh registry storage allows repeat runs without a version bump.
4. Expose the full rehearsal as `make test-demo-registry DEMO=game-settings-dialog`. The target starts the registry, stages and publishes the package, runs the normal demo exporter, and checks its reader ZIP. Clean up the rehearsal's temporary storage, npm config, and test files when it exits. Ordinary `make demo` and `make test-demo-export` continue to work without a registry.

### Check the exported ZIP

1. Read the package manifests from the extracted reader ZIP, including bundled workspace packages where applicable. Check every declared `@webdevplayground/*` dependency in `dependencies`, `devDependencies`, `optionalDependencies`, and `peerDependencies`. Use `npm view` against Verdaccio to look up each requested version or version range and report the manifest, package, and specifier when no match is available. This checks the dependencies the reader actually receives, including registry entries that did not need rewriting.
2. Use a clean extract directory outside WDP and a fresh npm cache. Run the documented `npm install` and `npm run build` from the reader's install directory. Check that the installed Settings version equals the exported pin and the install lockfile resolves it from Verdaccio. Confirm that the rebuilt demo still loads its local `recoloring.js`.
3. Exercise a failure where Verdaccio contains Settings at a different version from the export pin. The check should report the missing version before running the reader install. Verify that a fresh rehearsal can publish and test the same version again and that its registry URL does not appear in either deployment ZIP or the embedded reader ZIP.

## 4. Update documentation and fixtures

- Update the demo’s reader README and internal notes with the appropriate commands for each environment. Explain the trigger, instance events, built-in IDs, palette tokens, and the local recoloring script. Keep WDP checkout paths, script regeneration, and export configuration details in the internal notes.
- Update `docs/demos.md` to describe the new public package, local development link, registry version mapping, and lockfile handling. Keep the instructions for private packages and the existing workspace layout for mixed downloads.
- Document the private rehearsal command and the public npm smoke test in the maintainer notes. Keep the reader instructions focused on the standard npm installation.
- Review `internal/early-settings*` and `internal/settings-contract.html` with their browser tests. Remove those fixtures if the only remaining assertions describe the legacy API. Move any still-useful integration coverage to the real demo or an existing pilot fixture. Keep existing demos and blog assets that depend on the legacy private packages.

## 5. Test the migration and export

Write failing regression tests first for new exporter behavior. Assert the installation layout, generated manifests, and observable browser behavior. Keep assertions on internal markup, exact status wording, or private methods only where they protect a specific contract.

| Check                      | What to verify                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Exporter fixtures          | Extend `tests/exports/demo-export.sh` with local fixture manifests. Verify a rewritten public dependency in a single-directory download with an included local script, a mixed public/private download that still uses a workspace, and a normal registry dependency with its original manifest and lockfile preserved. Check a local public dependency outside the main `dependencies` section. Assert identical reader ZIPs in live and test archives and byte-for-byte source manifest and lockfile preservation. Keep the existing offline install/build test for the private workspace. |
| Exporter failure paths     | Cover an unmapped local reference, a version or name mismatch, an invalid mapping, and a path escape. Assert that a rejected export preserves the last good archives and installed test demo. Use fixture data so the tests run without the network or the real submodule.                                                                                                                                                                                                                                                                                                                   |
| Demo behavior              | Update `tests/browser/specs/game-settings-dialog.spec.cjs` to verify opening from the trigger, native Escape and focus restoration, independent audio gates, preference reload, owl recoloring, effective reduced motion including a live device change, and fullscreen entry, exit, and rejection. Use roles, pressed state, and observable effects. Retire assertions about legacy instance properties, user-agent blocks, autofocus markup, and automatic recoloring inside Settings. Keep package-only contract tests in the package or pilot.                                           |
| Accessibility and layout   | Check keyboard operation, visible focus, accessible toggle names and states, and usable close behavior. Check both palettes and a narrow screen with enlarged text. Check the device-imposed reduced-motion state and announcement with a screen reader when available.                                                                                                                                                                                                                                                                                                                      |
| Private registry rehearsal | Run the opt-in Make target before public release. Confirm that the packed artifact can be published, the exported scope dependencies resolve at their configured versions, and a fresh reader install and build succeed. Check the missing-version failure and repeat the rehearsal at the same version.                                                                                                                                                                                                                                                                                     |
| Public npm smoke test      | After public publication, extract the reader ZIP outside WDP. Use a fresh npm cache and run `npm install` followed by `npm run build` inside `game-settings-dialog/`. Confirm npm resolves the exact Settings version from the public registry. Serve the rebuilt demo and exercise opening Settings, dark mode with owl recoloring, and one audio control. Confirm the deployed test preview also works from its existing browser assets.                                                                                                                                                   |

Run these checks from the repository root after the migration.

```bash
npm run lint --prefix packages/settings
npm run format:check --prefix packages/settings
npm run build --prefix packages/settings
npm test --prefix packages/settings
(cd packages/settings && npm pack --dry-run --json)
make test-demo-export
make demo game-settings-dialog
make test-browser DEMO=game-settings-dialog
make test-demo-registry DEMO=game-settings-dialog
```

Recreate the PHP service after adding the mount so the Make targets test the real export path. Use the source preview and offline exporter fixtures during development. Set the demo's export pin to the package version before running the browser scope or private rehearsal. Record the public npm smoke test as pending until the version is available.

## 6. Cutover and handoff

1. Prepare the demo migration, exporter changes, and offline checks together. Use the local package build to verify the source preview and the packaged exports to check that `internal/` stays out of npm. Run the full Verdaccio rehearsal before public publication.
2. When the maintainer makes the first release available, confirm the export pin, rebuild the demo assets from the matching package source, and run the archive and browser checks. Confirm that the shared reader ZIP installs from public npm and rebuilds through its documented commands. Deploy the migrated demo only after this smoke test passes.
3. Deliver the code, docs, and verification results for maintainer review. Record any remaining release checks separately from test failures. Leave changes unstaged. The maintainer handles commits, pushes, publication, and the WDP submodule pin.
