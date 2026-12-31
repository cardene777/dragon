import { expect, it } from "vitest";
import "./built-globals";
import { parseNotation, printNotation } from "../src/core";
import "../src/kind-use/architecture";
import "../src/kind-use/compare";

it("keeps digit grouping inside an unquoted attribute", () => {
  const read = parseNotation(
    "architecture Batch\nbox api as API [note: 2,000,000件の取引をまとめる, color: blue]\nstep Run\n  say Group the transactions.\n  act api: Batch",
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  expect(read.diagram.blocks?.box?.[0]).toMatchObject({
    sub: "2,000,000件の取引をまとめる",
    color: "blue",
  });
  expect(parseNotation(printNotation(read.diagram))).toEqual(read);
  expect(
    parseNotation(
      "architecture Batch\nbox api [note: 2,0000件]\nstep Run\n  say Group the transactions.\n  act api: Batch",
    ).ok,
  ).toBe(false);
});

it.each([
  ["$4,000, $35,000", ["$4,000", "$35,000"]],
  ["400,350", ["400", "350"]],
  ['"東京, 大阪", "京都"', ["東京, 大阪", "京都"]],
])("reads %s as two cells and preserves their wording", (cells, expected) => {
  const read = parseNotation(
    `compare Cost\ncolumn a as Before\ncolumn b as After\nstep Compare\n  say Compare the initial costs.\n  row Initial: ${cells}`,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  expect(read.diagram.steps[0]?.events[0]).toMatchObject({ cells: expected });
  expect(parseNotation(printNotation(read.diagram))).toEqual(read);
});
