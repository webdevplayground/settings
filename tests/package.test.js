import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, open, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { promisify } from "node:util";
import { expect, it } from "vitest";

const run = promisify(execFile);
const packageRoot = fileURLToPath(new URL("../", import.meta.url));

it("resolves the public JavaScript and CSS entry points", async () => {
  const consumer = `
        import { Settings } from "@webdevplayground/settings/lite";
        import { Settings as FullSettings } from "@webdevplayground/settings/full";
        import { strictEqual, throws } from "node:assert";
        import { access } from "node:fs/promises";
        strictEqual(typeof Settings, "function");
        strictEqual(typeof FullSettings, "function");
        throws(() => import.meta.resolve("@webdevplayground/settings"), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });
        await access(new URL(import.meta.resolve("@webdevplayground/settings/style.css")));
        await access(new URL(import.meta.resolve("@webdevplayground/settings/tokens.css")));
        await access(new URL(import.meta.resolve("@webdevplayground/settings/tailwind.css")));
    `;
  // noinspection JSCheckFunctionSignatures
  await run(process.execPath, ["--input-type=module", "--eval", consumer], {
    cwd: packageRoot,
  });
});

it("types custom settings and built-in overrides as the constructor accepts them", async () => {
  // noinspection JSCheckFunctionSignatures
  await run(
    process.execPath,
    [
      fileURLToPath(import.meta.resolve("typescript/bin/tsc")),
      "--ignoreConfig",
      "--strict",
      "--noEmit",
      "--module",
      "NodeNext",
      "tests/public-api.mts",
    ],
    { cwd: packageRoot },
  ).catch((error) => {
    // noinspection JSCheckFunctionSignatures
    throw new Error(error.stdout || error.stderr || error.message, {
      cause: error,
    });
  });
});

async function getPackedPaths() {
  const directory = await mkdtemp(join(tmpdir(), "wdp-settings-pack-"));
  try {
    const reportPath = join(directory, "pack.json");
    // Capture npm's JSON even on runners that restrict child-process stdout pipes.
    await using report = await open(reportPath, "w");
    const npmPath = process.env.npm_execpath;
    const command = npmPath ? process.execPath : "npm";
    const args = ["pack", "--dry-run", "--json"];
    if (npmPath) {
      args.unshift(npmPath);
    }
    const errorPath = join(directory, "pack-error.txt");
    await using errors = await open(errorPath, "w");
    const pack = spawn(command, args, {
      cwd: packageRoot,
      shell: !npmPath && process.platform === "win32",
      stdio: ["ignore", report.fd, errors.fd],
    });
    const [status, signal] = await once(pack, "close");
    if (status !== 0) {
      const details = await readFile(errorPath, "utf8");
      throw new Error(
        `npm pack failed (${signal ?? status}). ${details.trim()}`,
      );
    }

    // noinspection JSCheckFunctionSignatures
    const packages = JSON.parse(await readFile(reportPath, "utf8"));
    const [{ files }] = Object.values(packages);
    return files.map(({ path }) => path);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

it("packs the public files and excludes source and maintainer files", async () => {
  const paths = await getPackedPaths();
  expect(paths).toEqual(
    expect.arrayContaining([
      "LICENSE",
      "LICENSE.lucide",
      "README.md",
      "package.json",
      "dist/lite.js",
      "dist/index.d.ts",
      "dist/full.js",
      "dist/style.css",
      "dist/tokens.css",
      "dist/tailwind.css",
    ]),
  );
  expect(
    paths.filter((path) => /^(?:internal|src|tests|\.github)\//.test(path)),
  ).toEqual([]);
});
