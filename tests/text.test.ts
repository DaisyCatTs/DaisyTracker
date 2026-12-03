import { describe, expect, test } from "bun:test";
import { conventionalTitle, escapeMarkdown, summaryParagraph, testEvidence } from "../src/text";

describe("conventionalTitle", () => {
  test.each([
    ["feat(deploy): station tune", "Feature · deploy", "Station tune"],
    ["fix: segue timing", "Fix", "Segue timing"],
    ["refactor(core)!: split engine", "Refactor · core · Breaking", "Split engine"],
    ["chore(deps): bump x", "Chore · deps", "Bump x"],
    ["Update README", undefined, "Update README"],
    ["wip: unknown type", undefined, "Wip: unknown type"],
  ])("%s", (input, label, subject) => {
    const parsed = conventionalTitle(input);
    expect(parsed.label).toBe(label);
    expect(parsed.subject).toBe(subject);
  });

  test("BREAKING CHANGE footers mark the label", () => {
    expect(conventionalTitle("feat: x\n\nBREAKING CHANGE: y").label).toBe("Feature · Breaking");
  });
});

describe("summaryParagraph", () => {
  test("skips templates, headings, checklists and tables", () => {
    const body = [
      "<!-- Describe your change -->",
      "## Summary",
      "",
      "- [x] tests",
      "",
      "| a | b |",
      "|---|---|",
      "",
      "Station-tune now sets the [buffer](https://x) for **one** station. @everyone",
      "",
      "Second paragraph.",
    ].join("\n");
    expect(summaryParagraph(body)).toBe(
      "Station-tune now sets the buffer for **one** station. @​everyone",
    );
  });

  test("trims long text and handles empty bodies", () => {
    expect(summaryParagraph("x".repeat(500), 50)).toHaveLength(50);
    expect(summaryParagraph(null)).toBeUndefined();
    expect(summaryParagraph("## Only a heading")).toBeUndefined();
  });
});

describe("testEvidence", () => {
  test.each([
    ["gate:fast 186/0", { failed: 0, passed: 186 }],
    ["gate:fast green: 1,204 / 2", { failed: 2, passed: 1204 }],
    ["186 passed, 0 failed", { failed: 0, passed: 186 }],
    ["Tests: 52 pass", { failed: undefined, passed: 52 }],
    ["✓ 143 tests", { passed: 143 }],
  ])("%s", (body, expected) => {
    expect(testEvidence(body)).toEqual(expected as never);
  });

  test("nothing when the body has no numbers", () => {
    expect(testEvidence("All good")).toBeUndefined();
    expect(testEvidence(undefined)).toBeUndefined();
  });
});

describe("escapeMarkdown", () => {
  test("neutralises headings and lists at the start", () => {
    expect(escapeMarkdown("# title")).toBe("\\# title");
    expect(escapeMarkdown("-# small")).toBe("\\-# small");
    expect(escapeMarkdown("> quote")).toBe("\\> quote");
    expect(escapeMarkdown("plain words")).toBe("plain words");
  });
});
