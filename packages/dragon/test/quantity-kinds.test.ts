import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parseNotation, printNotation, renderDiagram, validateDiagram } from "../src/core";
import "../src/kind-use/plan";
import "../src/kind-use/sum";
import "../src/kind-use/scale";
import "../src/kind-use/heat";
import "../src/kind-use/stat";
import "../src/kind-use/parts";
import "../src/kind-use/time";
import "./built-globals";

describe.each(["plan", "sum", "scale", "heat", "stat", "parts"] as const)("%s", (kind) => {
  test.each(["ja", "en"] as const)("round trips the %s sample and renders both designs", (lang) => {
    const file = `../examples/field-${kind}${lang === "en" ? ".en" : ""}.dragon`;
    const result = parseNotation(readFileSync(new URL(file, import.meta.url), "utf8"), { lang });
    if (!result.ok) throw Error(JSON.stringify(result.errors));
    expect(result.diagram.kind).toBe(kind);
    expect(validateDiagram(structuredClone(result.diagram), { lang }).ok).toBe(true);
    expect(parseNotation(printNotation(result.diagram), { lang })).toEqual(result);
    expect(renderDiagram(result.diagram, { design: "classic", lang }).svg).toContain(
      "data-picture-part",
    );
    expect(renderDiagram(result.diagram, { design: "handwritten", lang }).svg).toContain(
      "data-reveal",
    );
  });
});

test("reports a nonexistent calendar date and a reversed task range", () => {
  for (const span of ["2027-02-30 2027-03-01", "2027-03-02 2027-03-01"]) {
    const source = `plan Calendar\nscale 2027-02-01 2027-03-31\ntask a as Test ${span}\nstep Today\n  now -> 2027-03-08`;
    const result = parseNotation(source);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]?.line).toBe(3);
  }
});

test("rejects an unknown heat cell, a band outside the scale, and an out-of-range annotation", () => {
  for (const source of [
    "heat Traffic\ncolumn mon\nrow day\nstep Show\n  set day.tue: 3",
    "scale Inventory\nrange 0 10\nband High: 8 11",
    "parts Reference\ncode ABC\nstep Read\n  part 1-4 as Code: Too long",
  ])
    expect(parseNotation(source).ok).toBe(false);
});

test("keeps relative time notation distinct from a dated plan and a value scale", () => {
  const text =
    "time Calendar\nscale Day 1d 31\ntask a as Test 0-2\nstep Observe\n  say Observe.\n  now -> 5";
  const result = parseNotation(text);
  expect(result.ok).toBe(true);
  if (result.ok) {
    expect(result.diagram.blocks.scale?.calendar).toBeUndefined();
    expect(renderDiagram(result.diagram).svg).toContain("dg-tm");
  }
});
