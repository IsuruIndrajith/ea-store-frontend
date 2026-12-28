import { describe, expect, it } from "vitest";
import { guideInputs, isRiskInput, knownFacts, splitSections, tableRows } from "@/lib/mdTable";

describe("tableRows", () => {
  it("drops the header and the marks, keeps escaped pipes", () => {
    expect(tableRows("| A | B |\n|---|---|\n| **x** | `1 \\| 2` |\n| y | |")).toEqual([
      ["x", "1 | 2"],
      ["y", ""],
    ]);
  });
  it("takes record lists and nothing", () => {
    expect(tableRows([{ a: 1, b: null }])).toEqual([["1", ""]]);
    expect(tableRows(undefined)).toEqual([]);
    expect(tableRows("no table here")).toEqual([]);
  });
});

it("knownFacts leaves out values the documents do not give", () => {
  expect(
    knownFacts(
      "| R | D |\n|---|---|\n| Platform | MT5 |\n| Pairs | not specified in available documentation |",
    ),
  ).toEqual([["Platform", "MT5"]]);
});

describe("splitSections", () => {
  it("keeps intro text, ### headings and all bodies, and drops trailing rules", () => {
    expect(splitSections("hello\n\n## One\na\n### Sub\nb\n\n---\n\n## **Two**\nc")).toEqual([
      { title: null, body: "hello" },
      { title: "One", body: "a\n### Sub\nb" },
      { title: "Two", body: "c" },
    ]);
  });
  it("ignores ## inside a code block", () => {
    expect(splitSections("## A\n```\n## not a heading\n```")).toHaveLength(1);
  });
});

it("isRiskInput", () => {
  for (const n of ["mmLotsIfNoMM", "UseMoneyManagement", "StopLoss1", "MaxTradeADay", "Risk level"])
    expect(isRiskInput("Trade", n), n).toBe(true);
  for (const n of ["MagicNumber", "Base Order Comment", "Show clock"])
    expect(isRiskInput("Lot & Money Management", n), n).toBe(false);
  expect(isRiskInput("Risk & Exposure", "Anything")).toBe(true);
});

it("guideInputs lists each input once and keeps the risk mark", () => {
  const head = "| Parameter | Supplied Value | Explanation |\n|---|---|---|\n";
  expect(
    guideInputs([
      { group: "General", table: `${head}| Mode | 1 | first |\n| MagicNumber | 7 | id |` },
      { group: "Risk & Exposure", table: `${head}| Mode | 1 | again |` },
    ]),
  ).toEqual([
    { name: "Mode", value: "1", text: "first", risk: true },
    { name: "MagicNumber", value: "7", text: "id", risk: false },
  ]);
  expect(guideInputs(undefined)).toEqual([]);
});
