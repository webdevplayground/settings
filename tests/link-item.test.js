import { expect, it } from "vitest";
import { LinkItem } from "../src/link-item.js";

const baseUrl = "https://example.com/game/play/";

it("resolves links in their supplied order and keeps an approved optional icon", () => {
  const links = LinkItem.fromConfiguration(
    [
      { label: "How to play", url: "../help", icon: "star" },
      { label: "Credits", url: "https://example.org/credits" },
    ],
    baseUrl,
  );

  expect(links.map(({ label, href, icon }) => ({ label, href, icon }))).toEqual(
    [
      {
        label: "How to play",
        href: "https://example.com/game/help",
        icon: "star",
      },
      {
        label: "Credits",
        href: "https://example.org/credits",
        icon: undefined,
      },
    ],
  );
});

// noinspection HttpUrlsUsage
it.each([
  ["a malformed URL", { url: "http://[" }, /links\[1\].*url/],
  ["a script URL", { url: "javascript:alert(1)" }, /links\[1\].*url/],
  ["a data URL", { url: "data:text/plain,help" }, /links\[1\].*url/],
  ["a blank URL", { url: " " }, /links\[1\].*url/],
  ["a blank label", { label: " " }, /links\[1\].*label/],
  ["an unsupported icon", { icon: "volume-x" }, /links\[1\].*icon/],
])("identifies the link and field for %s", (_name, invalid, problem) => {
  const valid = { label: "Help", url: "/help" };
  expect(() =>
    LinkItem.fromConfiguration([valid, { ...valid, ...invalid }], baseUrl),
  ).toThrow(problem);
});

it("requires links to be an array of plain objects", () => {
  expect(() => LinkItem.fromConfiguration(null, baseUrl)).toThrow(TypeError);
  expect(() =>
    LinkItem.fromConfiguration([["Help", "/help"]], baseUrl),
  ).toThrow(/links\[0\]/);
});
