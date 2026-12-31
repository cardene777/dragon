import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseNotation, renderDiagram } from "../src/core";
import "../src/kind-use/time";
import "../src/kind-use/stock";
import "../src/kind-use/try";
import "./built-globals";
import { checkLayoutText } from "../src/render/layout-check";
import { svgTexts } from "../src/export/page";

const fixture = (name: string) =>
  readFileSync(new URL("../examples/" + name + ".dragon", import.meta.url), "utf8");

function draw(name: string) {
  const lang = name.endsWith(".en") ? "en" : "ja";
  const parsed = parseNotation(fixture(name), { lang });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return renderDiagram(parsed.diagram, {
    figure: true,
    still: true,
    reader: true,
    theme: "light",
    lang,
  });
}

for (const name of ["finality", "utxo-chain", "reply-ways", "canton-checks", "canton-network"]) {
  it(name + " keeps text and artwork in the page in both languages", () => {
    expect(checkLayoutText(fixture(name), { lang: "ja" })).toEqual([]);
    expect(checkLayoutText(fixture(name + ".en"), { lang: "en" })).toEqual([]);
  });
}

it("makes a slot and its elapsed time separate captions", () => {
  const drawn = draw("finality");
  const texts = svgTexts(drawn.svg);
  expect(texts).toContain("slot 3200");
  expect(texts).toContain("0秒");
  expect(texts).not.toContain("slot 3200 · 0秒");
  const zoomRoute = drawn.layout.edges.find((edge) => edge.points.length > 3);
  expect(zoomRoute?.points.length).toBeGreaterThan(3);
  expect(
    zoomRoute?.points.slice(1).every(([x, y], i) => {
      const [a, b] = zoomRoute.points[i]!;
      return x === a || y === b;
    }),
  ).toBe(true);
});

it("links unspent outputs into the available pool and marks spent outputs", () => {
  const { layout } = draw("utxo-chain");
  const parts = layout.presentation?.picture ?? [];
  expect(parts.filter((part) => part.box && part.dashed)).toHaveLength(3);
  expect(parts.filter((part) => part.wire?.dashed)).toHaveLength(2);
  expect(parts.filter((part) => part.id.startsWith("utxo/"))).toHaveLength(2);
});

it("separates requests and returns and shows the selected scene with its answer", () => {
  const { svg } = draw("reply-ways");
  expect(svg.match(/data-scene-return=""/gu)?.length).toBeGreaterThan(0);
  expect(svg).toContain("data-scene-answer-figure");
});

it("shows the first default check result with its failure and the unchecked steps", () => {
  const { layout, svg } = draw("canton-checks");
  expect(layout.presentation?.picture?.filter((part) => part.mark?.type === "pass")).toHaveLength(
    2,
  );
  expect(layout.presentation?.picture?.filter((part) => part.mark?.type === "fail")).toHaveLength(
    1,
  );
  expect(layout.presentation?.picture?.filter((part) => part.box && part.dashed)).toHaveLength(2);
  expect(svg).toContain("入力のコントラクトが消費済み");
});

it("shows authored ledger entries in the first configuration", () => {
  const { layout } = draw("canton-network");
  const pieces = layout.presentation?.picture ?? [];
  expect(pieces.filter((part) => part.id.startsWith("group/"))).toHaveLength(2);
  expect(pieces.filter((part) => part.wire?.arrow)).toHaveLength(5);
  expect(pieces.filter((part) => part.id.endsWith("/status")).length).toBeGreaterThan(1);
  expect(pieces.flatMap((part) => part.words?.map((word) => word.text) ?? []).join(" ")).toContain(
    "100ドル",
  );
});
