# Settings v1 workplan 1 — Package setup

Set up `@webdevplayground/settings` as an independently buildable npm package in the `packages/settings/` Git submodule. This step is complete when a clean checkout can build, test, and pack the package, and a separate project can install that tarball and resolve the planned public entry points. The sound toggle is the next implementation milestone.

## Starting point

- The WDP checkout already has the `settings` submodule at `packages/settings/`, backed by `webdevplayground/settings` on GitHub. Run package commands from the submodule root.
- The package repository has a short README and an MIT `LICENSE` that names WebDevPlayground. The draft manifest already has the scoped name, version, ESM mode, license, and GitHub metadata. Its `main` points to a `settings.js` file that does not exist yet, and its `test` script is a placeholder.
- The unpublished demo still uses the private Settings package. Keep the demo migration, the exporter rewrite, and npm publication in their later milestones.

## 1. Set up the package repository

1. Review the draft `package.json` and retain its package name, version, ESM mode, license, and repository links. Update the description to explain that the library is a framework-free settings dialog for browser games. Reserve the decision on the first published version for the release milestone.
2. Use vanilla JavaScript modules and JSDoc. Apply the `modern-javascript-patterns` skill when writing or refactoring the package. Favor readable modules, meaningful names, and small functions with clear responsibilities. Generate declarations with TypeScript so JavaScript and TypeScript games can consume the same package entry point. Use esbuild for the browser ESM build, in line with WDP’s existing tooling.
3. Pin the development Node version used in CI and document it in the README. Choose a version compatible with the build tools and Vitest. Add those tools as dev dependencies and generate `package-lock.json` for the repository so a fresh checkout can use `npm ci`.
4. Use `src/` for source, `tests/` for tests, `internal/` for plans and maintainer tooling, and `dist/` for generated distribution files. Ignore `node_modules/` and `dist/` in Git. Keep `internal/`, including this plan, eligible for Git tracking in the package repository.

## 2. Establish and exercise the build

1. Add a small ESM entry at `src/index.js` so the setup can prove the import path before the sound setting is built. Add a minimal package-scoped stylesheet to exercise the CSS export. The settings controls and the Tailwind styling mode follow in their respective milestones.
2. Make `npm run build` produce `dist/index.js`, `dist/index.d.ts`, and `dist/style.css` from source. Start from a clean output directory so artifacts from a previous build cannot slip into a tarball. Ensure the runtime and type entry points resolve entirely from the published files.
3. Replace the old `main` path with explicit package exports. Use these initial manifest fields and keep the `types` condition before the JavaScript fallback.

   ```json
   {
     "type": "module",
     "exports": {
       ".": {
         "types": "./dist/index.d.ts",
         "default": "./dist/index.js"
       },
       "./style.css": "./dist/style.css"
     },
     "files": ["dist/"],
     "publishConfig": {
       "access": "public"
     }
   }
   ```

4. Install Vitest as a dev dependency. Replace the placeholder `npm test` command with `vitest run` so local checks and CI use the same runner. Start with a smoke test that verifies the built entry point can be imported. [Vitest getting started](https://vitest.dev/guide/)

### Testing guidelines

- Aim for test-driven development. For a new behavior or bug fix, write a failing test first, confirm it fails for the expected reason, make the smallest change that passes, then refactor with the tests passing.
- Keep tests that protect an observable contract or catch a meaningful regression. Cover the happy path, relevant edge cases, and failure paths. Each test should have a clear reason to fail.
- Assert results a game or package consumer can observe, such as a control opening a dialog, the values in a change event, or settings remaining usable when storage is blocked. Use stable public semantics, such as roles and state, and avoid coupling tests to exact wording, markup, CSS classes, or private method calls. Exact strings and names are worth checking when they are part of the public API.
- Use Vitest’s `it()` with short names that read as sentences. For example, use `it("creates a dialog object")` once the dialog exists, and `it("imports the settings package from a clean project")` for package setup.
- For this milestone, test public entry point resolution and inspect the actual npm pack file list for `internal/` and required public files. These checks protect how consumers install the package and what the archive ships. They remain useful if the build tools or source layout change.

## 3. Keep `internal/` out of npm publishes

Use the manifest’s `files` allowlist to include `dist/`. npm automatically includes the root manifest, README, and license. Add explicit allowlist entries for any third-party notice or license files that need to ship when such assets are added. [npm package files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files)

- Confirm that Git can track `internal/docs/workplan-1.md`. In the Settings repository, `git check-ignore --no-index internal/docs/workplan-1.md` should exit with status 1, meaning no ignore rule applies.
- After `npm run build`, run `npm pack --dry-run --json` from the package root. Verify that the archive contains the manifest, README, MIT license, and all three files referenced by the exports. Check the reported paths for any `internal/`, `src/`, `tests/`, or `.github/` entries. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/)
- Make the packed-file check a Vitest test that runs in CI. Fail the test if `internal/` appears in the package or an expected public file is missing. This also catches an accidental change to the allowlist before a release.

## 4. Verify a clean checkout and document the workflow

1. Add a GitHub Actions check for pull requests and pushes to the package’s main branch. Run `npm ci`, `npm run build`, and `npm test`, which runs the Vitest smoke and pack contents checks. The workflow only needs build and test access.
2. Pack the real archive into a temporary directory and install it from a separate npm project. Check the JavaScript import, resolve `@webdevplayground/settings/style.css` through the package exports, and run a minimal TypeScript consumer check against the installed declarations. The install should work with the tarball alone and any declared npm dependencies.
3. Update the package README with the maintainer commands. Document the WDP workflow with `git submodule update --init --recursive`, followed by installation and build inside `packages/settings/`. Record `file:../../packages/settings` as the demo dependency path for the next milestone.

## Git handoff

The agent leaves changes unstaged for review in both repositories. The maintainer handles staging, committing, pushing, and updating the WDP submodule pin. Make the Settings commit available on its remote before sharing a WDP commit that points to it.

## Completion criteria

- A fresh Settings checkout builds and runs its Vitest checks using the documented commands.
- The packed archive installs outside WDP and provides the JavaScript, CSS, and TypeScript entry points.
- Git can track this plan and CI confirms `internal/` is absent from the npm archive.
- The setup at `packages/settings/` is ready for maintainer review and the sound-toggle milestone.
