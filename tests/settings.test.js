import { expect, it, vi } from "vitest";
import { IconRegistry } from "../src/icons.js";
import { resolveSettings } from "../src/settings.js";

it("includes the sound toggle by default and with an explicit true", () => {
    for (const configuration of [undefined, {}, { sfx: true }]) {
        const [sound] = resolveSettings(configuration);
        expect(sound.id).toBe("sfx");
        expect(sound.defaultValue).toBe(true);
        expect(sound.nextValue(sound.defaultValue)).toBe(false);
    }
});

it("omits disabled built-ins and keeps custom toggle values", () => {
    const settings = resolveSettings({
        sfx: false,
        hints: { type: "toggle", label: "Hints", defaultValue: false },
    });

    expect(settings.map(({ id }) => id)).toEqual(["hints"]);
    expect(settings[0].nextValue(settings[0].defaultValue)).toBe(true);
});

it("applies a built-in override while preserving its toggle behavior", () => {
    const [sound] = resolveSettings({ sfx: { defaultValue: false } });

    expect(sound.defaultValue).toBe(false);
    expect(sound.nextValue(false)).toBe(true);
});

it("accepts Lucide names registered by the game for custom toggles", () => {
    const icons = new IconRegistry({ star: () => [["path", { d: "M0 0h1" }]] });
    const [setting] = resolveSettings({
        sfx: false,
        bonus: { type: "toggle", label: "Bonus", defaultValue: true, icon: "star" },
    }, icons);

    expect(setting.configuration.icon).toBe("star");
});

it("falls back to no icon when a game-provided loader rejects", async () => {
    const load = vi.fn().mockRejectedValue(new Error("Icon unavailable"));
    const icons = new IconRegistry({ star: load });

    await expect(icons.get("star")).resolves.toBeUndefined();
    await expect(icons.get("star")).resolves.toBeUndefined();
    expect(load).toHaveBeenCalledTimes(1);
});

it.each([
    [true, /custom.*type/],
    [{ type: "range", label: "Custom", defaultValue: 0 }, /custom.*type/],
    [{ type: "toggle", label: "", defaultValue: true }, /custom.*label/],
    [{ type: "toggle", label: "Custom", defaultValue: "on" }, /custom.*defaultValue/],
    [{ type: "toggle", label: "Custom", defaultValue: true, icon: "missing" }, /custom.*icon/],
])("reports the setting ID and invalid field", (custom, problem) => {
    expect(() => resolveSettings({ custom })).toThrow(problem);
});
