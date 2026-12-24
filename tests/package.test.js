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
        import { Settings } from "@webdevplayground/settings";
        import { access } from "node:fs/promises";
        await access(new URL(import.meta.resolve("@webdevplayground/settings/style.css")));
    `;
    // noinspection JSCheckFunctionSignatures
    await run(process.execPath, ["--input-type=module", "--eval", consumer], {
        cwd: packageRoot,
    });
});

async function getPackedPaths() {
    const directory = await mkdtemp(join(tmpdir(), "wdp-settings-pack-"));
    try {
        const reportPath = join(directory, "pack.json");
        // Capture npm's JSON even on runners that restrict child-process stdout pipes.
        await using report = await open(reportPath, "w");
        const pack = spawn(
            process.execPath,
            [process.env.npm_execpath, "pack", "--dry-run", "--json"],
            { cwd: packageRoot, stdio: ["ignore", report.fd, "inherit"] },
        );
        const [status] = await once(pack, "close");
        expect(status).toBe(0);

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
            "dist/index.js",
            "dist/index.d.ts",
            "dist/style.css",
        ]),
    );
    expect(
        paths.filter((path) => /^(?:internal|src|tests|\.github)\//.test(path)),
    ).toEqual([]);
});
